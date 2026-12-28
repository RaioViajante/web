package com.raioviajante.listen.platform.observability;

import io.micrometer.common.KeyValues;
import io.opentelemetry.sdk.trace.export.SpanExporter;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.server.observation.DefaultServerRequestObservationConvention;
import org.springframework.http.server.observation.ServerRequestObservationContext;

/** What traces may say about a request: its method, route pattern, status and outcome. */
@Configuration(proxyBeanMethods = false)
class TelemetryConfiguration {

  /** Without the default's {@code http.url}, which is the path as it was requested. */
  @Bean
  DefaultServerRequestObservationConvention requestObservationConvention() {
    return new DefaultServerRequestObservationConvention() {
      @Override
      public KeyValues getHighCardinalityKeyValues(ServerRequestObservationContext context) {
        return KeyValues.empty();
      }
    };
  }

  /** Wraps every exporter, whoever defines it, so that none can be added without redaction. */
  @Bean
  static BeanPostProcessor redactSpans() {
    return new BeanPostProcessor() {
      @Override
      public Object postProcessAfterInitialization(Object bean, String name) {
        return bean instanceof SpanExporter exporter
                && !(bean instanceof RedactingSpanExporter)
            ? new RedactingSpanExporter(exporter)
            : bean;
      }
    };
  }
}
