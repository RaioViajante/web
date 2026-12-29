package com.raioviajante.listen.platform.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.web.AuthorizationRequestRepository;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.security.oauth2.core.endpoint.OAuth2ParameterNames;
import org.springframework.security.oauth2.core.endpoint.PkceParameterNames;

/**
 * Remembers a sign-in while the browser is at GitHub, in the browser itself. Spring's own version
 * uses a session, which would write a row for every visitor who presses the button.
 *
 * <p>It holds the state, which ties the answer to this browser, and the PKCE verifier, without which
 * GitHub's code is worth nothing.
 */
class SignInCookie implements AuthorizationRequestRepository<OAuth2AuthorizationRequest> {

  static final String NAME = "__Host-listen_signin";

  static final Duration AGE = Duration.ofMinutes(10);

  private final CookieSigner signer;
  private final ClientRegistration github;

  SignInCookie(CookieSigner signer, ClientRegistration github) {
    this.signer = signer;
    this.github = github;
  }

  @Override
  public void saveAuthorizationRequest(
      OAuth2AuthorizationRequest started,
      HttpServletRequest request,
      HttpServletResponse response) {
    if (started == null) {
      Cookies.remove(response, NAME);
      return;
    }
    // Neither part has a dot: both are base64url.
    var value =
        "%d.%s.%s"
            .formatted(
                Instant.now().plus(AGE).getEpochSecond(),
                started.getState(),
                started.<String>getAttribute(PkceParameterNames.CODE_VERIFIER));
    Cookies.write(response, NAME, signer.sign(NAME, value), AGE);
  }

  @Override
  public OAuth2AuthorizationRequest loadAuthorizationRequest(HttpServletRequest request) {
    return find(request).orElse(null);
  }

  @Override
  public OAuth2AuthorizationRequest removeAuthorizationRequest(
      HttpServletRequest request, HttpServletResponse response) {
    var found = find(request);
    found.ifPresent(used -> Cookies.remove(response, NAME));
    return found.orElse(null);
  }

  private Optional<OAuth2AuthorizationRequest> find(HttpServletRequest request) {
    var state = request.getParameter(OAuth2ParameterNames.STATE);
    if (state == null) {
      return Optional.empty();
    }
    return Cookies.read(request, NAME).stream()
        .flatMap(value -> signer.open(NAME, value).stream())
        .map(value -> value.split("\\."))
        .filter(parts -> parts.length == 3)
        .filter(parts -> Instant.now().getEpochSecond() < Long.parseLong(parts[0]))
        .filter(parts -> same(parts[1], state))
        .findFirst()
        .map(parts -> started(parts[1], parts[2]));
  }

  private OAuth2AuthorizationRequest started(String state, String verifier) {
    return OAuth2AuthorizationRequest.authorizationCode()
        .authorizationUri(github.getProviderDetails().getAuthorizationUri())
        .clientId(github.getClientId())
        .redirectUri(github.getRedirectUri())
        .state(state)
        .attributes(
            attributes -> {
              attributes.put(OAuth2ParameterNames.REGISTRATION_ID, github.getRegistrationId());
              attributes.put(PkceParameterNames.CODE_VERIFIER, verifier);
            })
        .build();
  }

  private static boolean same(String one, String other) {
    return MessageDigest.isEqual(
        one.getBytes(StandardCharsets.UTF_8), other.getBytes(StandardCharsets.UTF_8));
  }
}
