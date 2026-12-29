package com.raioviajante.listen.platform.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.AndRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.stereotype.Component;

/**
 * The endpoints that exist for a caller. Everything else is denied and answers 404, so opening one
 * is a line here.
 */
@Component
class Endpoints {

  static final RequestMatcher ME = on(HttpMethod.GET, "/api/me");

  private final RequestMatcher open;
  private final RequestMatcher signedIn;

  @Autowired
  Endpoints(
      @Value("${springdoc.api-docs.enabled}") boolean docs,
      @Value("${listen.probe-key}") String probeKey,
      SignInProperties signIn) {
    this(
        new OrRequestMatcher(
            on(HttpMethod.GET, "/api/health"),
            new AndRequestMatcher(
                on(HttpMethod.GET, "/api/health/ready"), new ProbeKey(probeKey)),
            when(docs, on(HttpMethod.GET, "/api/openapi.json")),
            when(signIn.enabled(), GitHubSignIn.START),
            when(signIn.enabled(), GitHubSignIn.CALLBACK)),
        new OrRequestMatcher(ME, on(HttpMethod.POST, "/api/auth/logout")));
  }

  Endpoints(RequestMatcher open, RequestMatcher signedIn) {
    this.open = open;
    this.signedIn = signedIn;
  }

  /** Those that answer anyone. They never read the session, which is in the database. */
  RequestMatcher open() {
    return open;
  }

  /** Those that answer the owner, and tell anyone else to sign in. */
  RequestMatcher signedIn() {
    return signedIn;
  }

  static RequestMatcher on(HttpMethod method, String path) {
    return PathPatternRequestMatcher.withDefaults().matcher(method, path);
  }

  private static RequestMatcher when(boolean enabled, RequestMatcher matcher) {
    return enabled ? matcher : request -> false;
  }
}
