package com.raioviajante.listen.health;

import io.swagger.v3.oas.annotations.Hidden;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/health")
class HealthController {

  record Health(String status) {}

  private static final Health OK = new Health("ok");

  private final DatabaseCheck database;

  HealthController(DatabaseCheck database) {
    this.database = database;
  }

  /** The process answers. It does not touch the database: Cloud Run probes this one. */
  @GetMapping
  Health live() {
    return OK;
  }

  /**
   * The database answers too. Only the deploy may ask (platform.security.ProbeKey), so the contract
   * the web app is generated from leaves it out.
   */
  @Hidden
  @GetMapping("/ready")
  Health ready() {
    database
        .failure()
        .ifPresent(
            error -> {
              throw new ResponseStatusException(
                  HttpStatus.SERVICE_UNAVAILABLE, "the database does not answer", error);
            });
    return OK;
  }
}
