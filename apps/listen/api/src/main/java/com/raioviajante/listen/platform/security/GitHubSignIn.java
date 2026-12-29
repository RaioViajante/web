package com.raioviajante.listen.platform.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.http.HttpClient;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.http.converter.FormHttpMessageConverter;
import org.springframework.security.config.ObjectPostProcessor;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.oauth2.client.OAuth2LoginConfigurer;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.endpoint.RestClientAuthorizationCodeTokenResponseClient;
import org.springframework.security.oauth2.client.http.OAuth2ErrorResponseErrorHandler;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.client.web.OAuth2LoginAuthenticationFilter;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2ErrorCodes;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.security.oauth2.core.http.converter.OAuth2AccessTokenResponseHttpMessageConverter;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.stereotype.Component;
import org.springframework.transaction.TransactionException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Signs the owner in with GitHub, and turns everyone else away without keeping anything
 * (docs/decisions/0001). GitHub is asked for no scope: it tells who the person is, as anyone could
 * read on their profile, and nothing more. Its token is used once, here, and dropped.
 */
@Component
@ConditionalOnWebApplication
class GitHubSignIn {

  static final RequestMatcher START = Endpoints.on(HttpMethod.GET, "/api/auth/github");

  private static final String CALLBACK_PATH = "/api/auth/callback/github";
  static final RequestMatcher CALLBACK = Endpoints.on(HttpMethod.GET, CALLBACK_PATH);

  /** Where the browser goes next. A fragment stays in the browser, unlike a query. */
  static final String SIGNED_IN = "/";

  static final String NOT_OWNER = "/not-owner";
  static final String FAILED = "/#sign-in-failed";

  private static final Logger log = LoggerFactory.getLogger(GitHubSignIn.class);

  /** The callback opened by someone who did not come from the sign-in, or came too late. */
  private static final Set<String> NOT_STARTED =
      Set.of(OAuth2ErrorCodes.INVALID_REQUEST, "authorization_request_not_found");

  private static final String GITHUB = "github";

  private final SignInProperties properties;
  private final CookieSigner signer;
  private final StoredSessions<?> sessions;

  GitHubSignIn(
      SignInProperties properties, CookieSigner signer, StoredSessions<?> sessions) {
    this.properties = properties;
    this.signer = signer;
    this.sessions = sessions;
  }

  /** What GitHub says of the account that signed in; the rest of its answer is not read. */
  private record Account(Long id, String login, String name) {}

  /** Someone signed in, and it was not the owner. */
  private static final class NotOwnerException extends OAuth2AuthenticationException {
    private NotOwnerException() {
      super(new OAuth2Error("not_owner"));
    }
  }

  void configure(OAuth2LoginConfigurer<HttpSecurity> login) {
    var github = registration();
    var registrations = new InMemoryClientRegistrationRepository(github);
    var timeout = properties.github().timeout();
    var http =
        new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(timeout).build());
    http.setReadTimeout(timeout);

    login
        .clientRegistrationRepository(registrations)
        .authorizedClientRepository(new NoTokens())
        .authorizationEndpoint(
            start ->
                start
                    .authorizationRequestResolver(start(registrations))
                    .authorizationRequestRepository(new SignInCookie(signer, github)))
        .redirectionEndpoint(callback -> callback.baseUri(CALLBACK_PATH))
        .tokenEndpoint(token -> token.accessTokenResponseClient(tokens(http)))
        .userInfoEndpoint(
            user -> {
              var client = RestClient.builder().requestFactory(http).build();
              user.userService(request -> owner(client, request));
            })
        .successHandler(GitHubSignIn::signedIn)
        .failureHandler(GitHubSignIn::failed)
        .withObjectPostProcessor(
            new ObjectPostProcessor<OAuth2LoginAuthenticationFilter>() {
              @Override
              public <F extends OAuth2LoginAuthenticationFilter> F postProcess(F filter) {
                // By default any method, which the rate limit would not know of.
                filter.setRequiresAuthenticationRequestMatcher(CALLBACK);
                return filter;
              }
            });
  }

  private ClientRegistration registration() {
    return ClientRegistration.withRegistrationId(GITHUB)
        .clientId(properties.clientId())
        .clientSecret(properties.clientSecret())
        .clientAuthenticationMethod(ClientAuthenticationMethod.CLIENT_SECRET_BASIC)
        .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
        // From our configuration, never from the request, which can claim any host.
        .redirectUri(properties.origin() + CALLBACK_PATH)
        .authorizationUri(properties.github().authorizeUri())
        .tokenUri(properties.github().tokenUri())
        .userInfoUri(properties.github().userUri())
        .userNameAttributeName("id")
        .build();
  }

  /** Always shows the account picker: without it, a rejected visitor could not choose another. */
  private static OAuth2AuthorizationRequestResolver start(
      InMemoryClientRegistrationRepository registrations) {
    var resolver = new DefaultOAuth2AuthorizationRequestResolver(registrations, "/api/auth");
    resolver.setAuthorizationRequestCustomizer(
        request ->
            request.additionalParameters(
                parameters -> parameters.put("prompt", "select_account")));
    return new OAuth2AuthorizationRequestResolver() {
      @Override
      public OAuth2AuthorizationRequest resolve(HttpServletRequest request) {
        return START.matches(request) ? resolver.resolve(request, GITHUB) : null;
      }

      @Override
      public OAuth2AuthorizationRequest resolve(HttpServletRequest request, String registration) {
        return resolver.resolve(request, registration);
      }
    };
  }

  /** The library's client, with an end to how long it waits. */
  private static RestClientAuthorizationCodeTokenResponseClient tokens(
      JdkClientHttpRequestFactory http) {
    var client = new RestClientAuthorizationCodeTokenResponseClient();
    client.setRestClient(
        RestClient.builder()
            .requestFactory(http)
            .configureMessageConverters(
                converters -> {
                  converters.addCustomConverter(new FormHttpMessageConverter());
                  converters.addCustomConverter(new OAuth2AccessTokenResponseHttpMessageConverter());
                })
            .defaultStatusHandler(new OAuth2ErrorResponseErrorHandler())
            .build());
    return client;
  }

  private Owner owner(RestClient client, OAuth2UserRequest request) {
    Account account;
    try {
      account =
          client
              .get()
              .uri(properties.github().userUri())
              .headers(headers -> headers.setBearerAuth(request.getAccessToken().getTokenValue()))
              .header(HttpHeaders.ACCEPT, "application/vnd.github+json")
              // GitHub refuses a request without one.
              .header(HttpHeaders.USER_AGENT, "listen-api")
              .retrieve()
              .body(Account.class);
    } catch (RestClientException error) {
      throw new OAuth2AuthenticationException(
          new OAuth2Error("account_unavailable"), "GitHub did not say who signed in", error);
    }
    if (account == null || account.id() == null || account.login() == null) {
      throw new OAuth2AuthenticationException(new OAuth2Error("account_incomplete"));
    }
    if (!properties.ownerId().equals(Long.toString(account.id()))) {
      throw new NotOwnerException();
    }
    removeExpiredSessions();
    var name = account.name() == null || account.name().isBlank() ? account.login() : account.name();
    return new Owner(properties.ownerId(), account.login(), name);
  }

  /**
   * The sign-in is rare and needs the database anyway. This is before there is a session to save, so
   * a database that does not answer ends as any other sign-in that did not finish.
   */
  private void removeExpiredSessions() {
    try {
      sessions.removeExpired();
    } catch (DataAccessException | TransactionException error) {
      throw new OAuth2AuthenticationException(
          new OAuth2Error("database_unavailable"), "the database did not answer", error);
    }
  }

  private static void signedIn(
      HttpServletRequest request, HttpServletResponse response, Authentication owner)
      throws IOException {
    redirect(response, SIGNED_IN);
    // Sending the answer is what saves the session, and only then is it true.
    response.flushBuffer();
    log.atInfo().addKeyValue("event", "auth_signed_in").log("the owner signed in");
  }

  private static void failed(
      HttpServletRequest request, HttpServletResponse response, AuthenticationException error) {
    if (error instanceof NotOwnerException) {
      OwnerSession.close(request);
      // Not who: nothing about them is kept.
      log.atInfo().addKeyValue("event", "auth_rejected").log("an account that is not the owner's");
      redirect(response, NOT_OWNER);
      return;
    }
    // Anyone can open the callback by hand, and that is not worth a line.
    if (!(error instanceof OAuth2AuthenticationException oauth
        && NOT_STARTED.contains(oauth.getError().getErrorCode()))) {
      log.atWarn()
          .addKeyValue("event", "auth_failed")
          .setCause(error)
          .log("a sign-in did not finish");
    }
    redirect(response, FAILED);
  }

  /** Relative, so that it holds behind the web app's address. */
  private static void redirect(HttpServletResponse response, String path) {
    response.setStatus(HttpStatus.FOUND.value());
    response.setHeader(HttpHeaders.LOCATION, path);
  }

  /** Drops GitHub's token, which Spring Security would otherwise keep in memory. */
  private static final class NoTokens implements OAuth2AuthorizedClientRepository {

    @Override
    public <T extends OAuth2AuthorizedClient> T loadAuthorizedClient(
        String registration, Authentication principal, HttpServletRequest request) {
      return null;
    }

    @Override
    public void saveAuthorizedClient(
        OAuth2AuthorizedClient client,
        Authentication principal,
        HttpServletRequest request,
        HttpServletResponse response) {}

    @Override
    public void removeAuthorizedClient(
        String registration,
        Authentication principal,
        HttpServletRequest request,
        HttpServletResponse response) {}
  }
}
