package com.raioviajante.listen.platform.security;

import com.raioviajante.listen.platform.ListenProperties;
import com.raioviajante.listen.platform.errors.ProblemErrorValve;
import com.raioviajante.listen.platform.errors.Problems;
import jakarta.servlet.DispatcherType;
import org.apache.catalina.core.StandardHost;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.boot.security.autoconfigure.actuate.web.servlet.EndpointRequest;
import org.springframework.boot.tomcat.servlet.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestRedirectFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;

/**
 * Closed by default. The API's address is public and a request through Vercel looks like any other,
 * so nothing here depends on where a request came from (docs/decisions/0002).
 */
@Configuration(proxyBeanMethods = false)
@ConditionalOnWebApplication
class SecurityConfiguration {

  @Bean
  SecurityFilterChain api(
      HttpSecurity http,
      Endpoints endpoints,
      RateLimitKeys keys,
      SignInProperties signIn,
      GitHubSignIn github,
      StoredSessions<?> stored,
      OwnerSession session,
      CsrfCookie csrfCookie,
      ListenProperties properties,
      Problems problems) {
    if (signIn.enabled()) {
      http.oauth2Login(github::configure);
    }
    return http.authorizeHttpRequests(
            requests ->
                requests
                    // The management port's, on the loopback address; never this port's.
                    .requestMatchers(EndpointRequest.toAnyEndpoint())
                    .permitAll()
                    .dispatcherTypeMatchers(DispatcherType.ERROR)
                    .permitAll()
                    .requestMatchers(endpoints.open())
                    .permitAll()
                    .requestMatchers(endpoints.signedIn())
                    .authenticated()
                    .anyRequest()
                    .denyAll())
        // The plain handler makes a token when one is asked for. csrf.spa() makes one on every
        // response, which would give each visitor a cookie.
        .csrf(
            csrf ->
                csrf.csrfTokenRepository(csrfCookie)
                    .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
        .securityContext(context -> context.securityContextRepository(session))
        // A sign-in ends the session the browser had, and starts a new one. Added, not set: setting
        // it would bring a filter that reads the session on every request.
        .sessionManagement(
            sessions ->
                sessions
                    .addSessionAuthenticationStrategy(
                        (owner, request, response) -> stored.end(request))
                    .sessionFixation(fixation -> fixation.newSession()))
        .headers(
            headers ->
                headers
                    .contentSecurityPolicy(
                        csp ->
                            csp.policyDirectives(
                                "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"))
                    .referrerPolicy(referrer -> referrer.policy(ReferrerPolicy.NO_REFERRER))
                    // The default waits for a request it knows is HTTPS, and TLS ends before us.
                    .httpStrictTransportSecurity(
                        hsts ->
                            hsts.requestMatcher(request -> true)
                                .maxAgeInSeconds(63_072_000)
                                .includeSubDomains(true)
                                .preload(true)))
        .exceptionHandling(
            errors ->
                errors
                    // 401 only where signing in helps. Every other closed address answers the
                    // same, whether something is there or not, and to the owner too.
                    .authenticationEntryPoint(
                        // The session cookie stays, even one that opens nothing: this answer
                        // could arrive after a sign-in in another tab, and take the new one.
                        (request, response, error) ->
                            problems.write(
                                request,
                                response,
                                endpoints.signedIn().matches(request)
                                    ? HttpStatus.UNAUTHORIZED
                                    : HttpStatus.NOT_FOUND))
                    .accessDeniedHandler(
                        (request, response, error) ->
                            problems.write(
                                request,
                                response,
                                error instanceof CsrfException
                                    ? HttpStatus.FORBIDDEN
                                    : HttpStatus.NOT_FOUND)))
        // Before the sign-in's own filters, which answer without going any further.
        .addFilterBefore(
            new RateLimitFilter(properties.rateLimit(), keys, problems),
            OAuth2AuthorizationRequestRedirectFilter.class)
        .formLogin(AbstractHttpConfigurer::disable)
        .httpBasic(AbstractHttpConfigurer::disable)
        .logout(AbstractHttpConfigurer::disable)
        .requestCache(AbstractHttpConfigurer::disable)
        .build();
  }

  @Bean
  WebServerFactoryCustomizer<TomcatServletWebServerFactory> problemsFromTomcat() {
    return factory ->
        factory.addContextCustomizers(
            context ->
                ((StandardHost) context.getParent())
                    .setErrorReportValveClass(ProblemErrorValve.class.getName()));
  }
}
