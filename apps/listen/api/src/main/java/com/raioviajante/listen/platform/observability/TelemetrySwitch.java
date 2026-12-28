package com.raioviajante.listen.platform.observability;

import java.util.Map;
import org.springframework.boot.EnvironmentPostProcessor;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.util.StringUtils;

/**
 * Exports traces and metrics only when {@code OTEL_EXPORTER_OTLP_ENDPOINT} is set. Spring Boot reads
 * the {@code OTEL_*} variables itself, but without an endpoint it would send metrics to localhost.
 */
class TelemetrySwitch implements EnvironmentPostProcessor {

  static final String ENDPOINT = "OTEL_EXPORTER_OTLP_ENDPOINT";

  @Override
  public void postProcessEnvironment(
      ConfigurableEnvironment environment, SpringApplication application) {
    var on = StringUtils.hasText(environment.getProperty(ENDPOINT));
    environment
        .getPropertySources()
        .addFirst(
            new MapPropertySource(
                "telemetrySwitch",
                Map.of(
                    "management.otlp.metrics.export.enabled", on,
                    "management.tracing.export.otlp.enabled", on)));
  }
}
