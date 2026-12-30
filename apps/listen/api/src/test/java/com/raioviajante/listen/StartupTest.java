package com.raioviajante.listen;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.SocketException;
import java.util.concurrent.atomic.AtomicInteger;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.boot.builder.SpringApplicationBuilder;

/** A start must not wake the database, let alone migrate it (docs/decisions/0006). */
class StartupTest {

  @Test
  void startsAndAnswersWithoutTouchingTheDatabase() throws Exception {
    var connections = new AtomicInteger();
    try (var database = new ServerSocket(0, 50, InetAddress.getLoopbackAddress())) {
      Thread.ofVirtual().start(() -> count(database, connections));
      var url = "jdbc:postgresql://127.0.0.1:%d/listen".formatted(database.getLocalPort());

      try (var context =
          new SpringApplicationBuilder(ListenApplication.class)
              .run(
                  "--server.port=0",
                  "--management.server.port=0",
                  "--listen.probe-key=probe",
                  "--listen.sign-in.origin=https://listen.example.com",
                  "--listen.sign-in.owner-id=1",
                  "--listen.sign-in.client-id=id",
                  "--listen.sign-in.client-secret=secret",
                  "--listen.sign-in.session-key=0123456789abcdef0123456789abcdef",
                  "--spring.datasource.hikari.connection-timeout=500",
                  "--spring.datasource.url=" + url)) {
        var http =
            new Http(context.getEnvironment().getRequiredProperty("local.server.port", int.class));

        assertThat(context.getBeanProvider(Flyway.class).stream()).isEmpty();
        assertThat(http.get("/api/health").statusCode()).isEqualTo(200);
        assertThat(http.get("/api/health/ready").statusCode()).isEqualTo(404);
        assertThat(http.get("/api/auth/github").statusCode()).isEqualTo(302);
        assertThat(http.get("/api/me").statusCode()).isEqualTo(401);
        assertThat(connections).hasValue(0);

        // The counter works: readiness, with the key, is what asks the database.
        assertThat(http.get("/api/health/ready", "X-Listen-Probe", "probe").statusCode())
            .isEqualTo(503);
        assertThat(connections).hasPositiveValue();
      }
    }
  }

  private static void count(ServerSocket database, AtomicInteger connections) {
    while (!database.isClosed()) {
      try (var connection = database.accept()) {
        connections.incrementAndGet();
      } catch (SocketException closed) {
        return;
      } catch (IOException error) {
        throw new UncheckedIOException(error);
      }
    }
  }
}
