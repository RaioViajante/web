package com.raioviajante.listen.platform.observability;

import com.raioviajante.listen.platform.ListenProperties;
import com.raioviajante.listen.platform.RequestIds;
import com.raioviajante.listen.platform.errors.Problems;
import io.sentry.Sentry;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.slf4j.event.Level;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.filter.ServerHttpObservationFilter;
import org.springframework.web.servlet.HandlerMapping;

/**
 * Gives each request its id, and writes one line when it fails (a 5xx) or is slow. A refused request
 * (4xx) is the client's error and gets none; the metrics count it.
 *
 * <p>It runs just inside Spring's observation filter, so that the trace is still open when the line
 * is written, and outside everything else, security included.
 */
@Component
@ConditionalOnWebApplication
@Order(Ordered.HIGHEST_PRECEDENCE + 2)
public class RequestLogFilter extends OncePerRequestFilter {

  static final String MDC_KEY = "request_id";

  private static final Logger log = LoggerFactory.getLogger(RequestLogFilter.class);

  private final Duration slow;
  private final Problems problems;

  RequestLogFilter(ListenProperties properties, Problems problems) {
    this.slow = properties.slowRequest();
    this.problems = problems;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws IOException {
    var id = RequestIds.of(request);
    var start = System.nanoTime();
    response.setHeader(RequestIds.HEADER, id);
    try (var ignored = MDC.putCloseable(MDC_KEY, id)) {
      try {
        chain.doFilter(request, response);
      } catch (ServletException | IOException | RuntimeException error) {
        // Not passed on: Tomcat would print it, message and all.
        Problems.keep(request, error);
        problems.write(request, response, Problems.status(error));
      }
      record(request, response.getStatus(), Duration.ofNanos(System.nanoTime() - start));
    }
  }

  private void record(HttpServletRequest request, int status, Duration duration) {
    if (status >= 500) {
      var error = Problems.failure(request).orElse(null);
      line(Level.ERROR, "request_failed", "a request failed", request, status, duration, error);
      if (error != null) {
        ServerHttpObservationFilter.findObservationContext(request)
            .ifPresent(context -> context.setError(error));
        Sentry.captureException(error, scope -> scope.setTag(MDC_KEY, RequestIds.of(request)));
      }
    } else if (duration.compareTo(slow) >= 0) {
      line(Level.WARN, "request_slow", "a request was slow", request, status, duration, null);
    }
  }

  private static void line(
      Level level,
      String event,
      String message,
      HttpServletRequest request,
      int status,
      Duration duration,
      Throwable error) {
    log.atLevel(level)
        .addKeyValue("event", event)
        .addKeyValue("route", route(request))
        .addKeyValue("status", status)
        .addKeyValue("duration_ms", duration.toMillis())
        .setCause(error)
        .log(message);
  }

  /** The pattern, such as /api/texts/{id}, never the path: a path can hold an id or a token. */
  private static String route(HttpServletRequest request) {
    var pattern = request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
    return pattern == null ? "unmatched" : pattern.toString();
  }
}
