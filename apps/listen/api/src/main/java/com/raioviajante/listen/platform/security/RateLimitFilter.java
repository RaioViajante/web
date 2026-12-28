package com.raioviajante.listen.platform.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.raioviajante.listen.platform.ListenProperties;
import com.raioviajante.listen.platform.ListenProperties.Limit;
import com.raioviajante.listen.platform.errors.Problems;
import io.github.bucket4j.Bucket;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.stream.Stream;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Limits requests per route and key. The counts live in this instance's memory: with several
 * instances the real limit is that many times higher, and a restart forgets them.
 */
class RateLimitFilter extends OncePerRequestFilter {

  private record Route(String name, RequestMatcher matcher, Limit limit) {}

  private final RateLimitKeys keys;
  private final Problems problems;
  private final List<Route> routes;
  private final Route fallback;
  private final Cache<String, Bucket> buckets;

  RateLimitFilter(ListenProperties.RateLimit settings, RateLimitKeys keys, Problems problems) {
    this.keys = keys;
    this.problems = problems;
    this.routes =
        settings.rules().stream()
            .map(
                rule ->
                    new Route(
                        rule.path(),
                        PathPatternRequestMatcher.withDefaults().matcher(rule.path()),
                        rule.limit()))
            .toList();
    this.fallback = new Route("*", request -> true, settings.fallback());
    var longest =
        Stream.concat(routes.stream(), Stream.of(fallback))
            .map(route -> route.limit().period())
            .max(Duration::compareTo)
            .orElseThrow();
    // An idle bucket is full again after its period, so forgetting it then changes nothing. The
    // size keeps a flood of addresses from filling the memory.
    this.buckets =
        Caffeine.newBuilder().maximumSize(settings.maxKeys()).expireAfterAccess(longest).build();
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    var key = keys.resolve(request, SecurityContextHolder.getContext().getAuthentication());
    if (key.isPresent()) {
      var route =
          routes.stream().filter(r -> r.matcher().matches(request)).findFirst().orElse(fallback);
      var spent =
          buckets
              .get(route.name() + " " + key.get(), ignored -> bucket(route.limit()))
              .tryConsumeAndReturnRemaining(1);
      if (!spent.isConsumed()) {
        var wait = Duration.ofNanos(spent.getNanosToWaitForRefill()).plusMillis(999).toSeconds();
        response.setHeader(HttpHeaders.RETRY_AFTER, Long.toString(Math.max(1, wait)));
        problems.write(request, response, HttpStatus.TOO_MANY_REQUESTS);
        return;
      }
    }
    chain.doFilter(request, response);
  }

  private static Bucket bucket(Limit limit) {
    return Bucket.builder()
        .addLimit(
            bandwidth ->
                bandwidth
                    .capacity(limit.requests())
                    .refillGreedy(limit.requests(), limit.period()))
        .build();
  }
}
