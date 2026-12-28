package com.raioviajante.listen.platform;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** The heading of the specification, which is served only outside production. */
@Configuration(proxyBeanMethods = false)
@ConditionalOnBooleanProperty("springdoc.api-docs.enabled")
class OpenApiConfiguration {

  @Bean
  OpenAPI specification() {
    return new OpenAPI()
        .info(new Info().title("listen API").version("1"))
        // Relative, so the file does not depend on where it was generated.
        .addServersItem(new Server().url("/"));
  }
}
