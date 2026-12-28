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
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;

/**
 * Closed by default. The API's address is public and a request through Vercel looks like any other,
 * so nothing here depends on where a request came from (docs/decisions/0002).
 */
@Configuration(proxyBeanMethods = false)
@ConditionalOnWebApplication
class SecurityConfiguration {

  /** {@code __Host-} makes browsers refuse the cookie from a sibling subdomain or over HTTP. */
  static final String CSRF_COOKIE = "__Host-listen-csrf";

  static final String CSRF_HEADER = "X-CSRF-Token";

  @Bean
  SecurityFilterChain api(
      HttpSecurity http,
      OpenEndpoints open,
      RateLimitKeys keys,
      ListenProperties properties,
      Problems problems) {
    return http.authorizeHttpRequests(
            requests ->
                requests
                    // The management port's, on the loopback address; never this port's.
                    .requestMatchers(EndpointRequest.toAnyEndpoint())
                    .permitAll()
                    .dispatcherTypeMatchers(DispatcherType.ERROR)
                    .permitAll()
                    .requestMatchers(open.matcher())
                    .permitAll()
                    .anyRequest()
                    .denyAll())
        .csrf(csrf -> csrf.spa().csrfTokenRepository(csrfTokens()))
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
                    // The same answer for every closed address, whether something is there or
                    // not. 401 comes with the sign-in, for the endpoints a session opens.
                    .authenticationEntryPoint(
                        (request, response, error) ->
                            problems.write(request, response, HttpStatus.NOT_FOUND))
                    .accessDeniedHandler(
                        (request, response, error) ->
                            problems.write(request, response, HttpStatus.FORBIDDEN)))
        .addFilterBefore(
            new RateLimitFilter(properties.rateLimit(), keys, problems), AuthorizationFilter.class)
        .formLogin(AbstractHttpConfigurer::disable)
        .httpBasic(AbstractHttpConfigurer::disable)
        .logout(AbstractHttpConfigurer::disable)
        .requestCache(AbstractHttpConfigurer::disable)
        .build();
  }

  /** The page reads this cookie and sends its value back in a header, which another site cannot. */
  private static CookieCsrfTokenRepository csrfTokens() {
    var tokens = CookieCsrfTokenRepository.withHttpOnlyFalse();
    tokens.setCookieName(CSRF_COOKIE);
    tokens.setHeaderName(CSRF_HEADER);
    tokens.setCookieCustomizer(cookie -> cookie.path("/").secure(true).sameSite("Lax"));
    return tokens;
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
