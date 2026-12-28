package com.raioviajante.listen.platform.security;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.AndRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.stereotype.Component;

/**
 * The endpoints that answer without a session. Everything else is denied, so opening one is a line
 * here. Phase 2 adds the OAuth endpoints.
 */
@Component
class OpenEndpoints {

  private final RequestMatcher matcher;

  @Autowired
  OpenEndpoints(
      @Value("${springdoc.api-docs.enabled}") boolean docs,
      @Value("${listen.probe-key}") String probeKey) {
    this(
        List.of(
            get("/api/health"),
            new AndRequestMatcher(get("/api/health/ready"), new ProbeKey(probeKey)),
            docs ? get("/api/openapi.json") : request -> false));
  }

  OpenEndpoints(List<? extends RequestMatcher> open) {
    this.matcher = new OrRequestMatcher(List.copyOf(open));
  }

  RequestMatcher matcher() {
    return matcher;
  }

  private static RequestMatcher get(String path) {
    return PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.GET, path);
  }
}
