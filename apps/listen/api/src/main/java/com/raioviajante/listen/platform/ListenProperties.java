package com.raioviajante.listen.platform;

import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.unit.DataSize;

/**
 * The API's own settings, documented in application.yml.
 *
 * @param env where it runs; only {@code production} hides stack traces from the logs
 * @param release the commit of the build, or empty
 * @param slowRequest a request that takes at least this long gets a log line
 * @param maxRequestBody the largest body accepted, whatever its content type
 */
@ConfigurationProperties("listen")
public record ListenProperties(
    String env,
    String release,
    Duration slowRequest,
    DataSize maxRequestBody,
    Proxy proxy,
    RateLimit rateLimit) {

  /**
   * @param trustLastHop whether the last address of {@code X-Forwarded-For} was written by the
   *     platform in front of the API, as on Cloud Run
   */
  public record Proxy(boolean trustLastHop) {}

  /** The first rule whose path matches applies; {@code fallback} covers the rest. */
  public record RateLimit(int maxKeys, List<Rule> rules, Limit fallback) {}

  /** A path pattern such as {@code /api/health/**}, with its own limit. */
  public record Rule(String path, Limit limit) {}

  /** This many requests per period, for each key. */
  public record Limit(int requests, Duration period) {}
}
