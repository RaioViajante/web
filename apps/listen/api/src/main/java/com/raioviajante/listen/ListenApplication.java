package com.raioviajante.listen;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.boot.web.server.context.WebServerApplicationContext;

@SpringBootApplication
@ConfigurationPropertiesScan
public class ListenApplication {

  /**
   * Serves the API. With the {@code migrate} profile it runs the database migrations instead, and
   * ends: exit code 0 when they are applied, 1 when they are not (docs/decisions/0006).
   */
  public static void main(String[] args) {
    var context = SpringApplication.run(ListenApplication.class, args);
    if (!(context instanceof WebServerApplicationContext)) {
      System.exit(SpringApplication.exit(context));
    }
  }
}
