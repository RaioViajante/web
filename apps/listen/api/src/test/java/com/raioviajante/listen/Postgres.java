package com.raioviajante.listen;

import org.flywaydb.core.Flyway;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.MountableFile;

/** A real PostgreSQL, with the image and the roles of compose.yaml. */
public final class Postgres {

  private Postgres() {}

  public static PostgreSQLContainer container() {
    return new PostgreSQLContainer("postgres:18-alpine")
        .withCopyFileToContainer(
            MountableFile.forHostPath("dev/roles.sql"), "/docker-entrypoint-initdb.d/roles.sql");
  }

  public static String url(PostgreSQLContainer container, String role, String password) {
    return "jdbc:postgresql://%s:%d/listen?user=%s&password=%s"
        .formatted(container.getHost(), container.getMappedPort(5432), role, password);
  }

  /** What the deploy does before the API runs. */
  public static void migrate(PostgreSQLContainer container) {
    Flyway.configure()
        .dataSource(url(container, "listen_migrator", "listen"), null, null)
        .load()
        .migrate();
  }
}
