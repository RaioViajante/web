package com.raioviajante.listen;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.zaxxer.hikari.HikariDataSource;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.MountableFile;

/** The API and its migrations against a real PostgreSQL, each with its own role. */
@Testcontainers
@SpringBootTest(
    webEnvironment = WebEnvironment.RANDOM_PORT,
    properties = {"management.server.port=0", "listen.probe-key=probe"})
class DatabaseTest {

  /** The same image and roles as compose.yaml. */
  @Container
  static final PostgreSQLContainer POSTGRES =
      new PostgreSQLContainer("postgres:18-alpine")
          .withCopyFileToContainer(
              MountableFile.forHostPath("dev/roles.sql"),
              "/docker-entrypoint-initdb.d/roles.sql");

  @Autowired private JdbcClient app;
  @Autowired private HikariDataSource pool;
  @LocalServerPort private int port;

  private final JdbcClient migrator = as("listen_migrator");
  private final JdbcClient admin =
      JdbcClient.create(
          new DriverManagerDataSource(url(POSTGRES.getUsername(), POSTGRES.getPassword())));

  @DynamicPropertySource
  static void connectAsTheApp(DynamicPropertyRegistry properties) {
    properties.add("spring.datasource.url", () -> url("listen_app", "listen"));
  }

  @BeforeEach
  void empty() {
    // A new database's schema, with the owner PostgreSQL gives it. Dropping it drops the grants.
    admin.sql("drop schema public cascade").update();
    admin.sql("create schema public authorization pg_database_owner").update();
  }

  @Test
  void isReadyWhenTheDatabaseAnswers() throws Exception {
    var response = new Http(port).get("/api/health/ready", "X-Listen-Probe", "probe");

    assertThat(response.statusCode()).isEqualTo(200);
    assertThat(response.body()).isEqualTo("{\"status\":\"ok\"}");
  }

  @Test
  void keepsNoConnectionOpenOnPurpose() {
    assertThat(pool.getMinimumIdle()).isZero();
    assertThat(pool.getKeepaliveTime()).isZero();
  }

  @Test
  void startingDoesNotMigrate() {
    assertThat(tables()).isEmpty();
  }

  @Test
  void theMigrateProfileMigratesOnceAndEnds() throws Exception {
    assertThat(migrate("listen").exit()).isZero();
    assertThat(migrate("listen").exit()).isZero();

    assertThat(
            migrator
                .sql("select version from flyway_schema_history where success order by version")
                .query(String.class)
                .list())
        .containsExactly("1");
  }

  @Test
  void aFailedMigrationIsNotSilentAndKeepsThePassword() throws Exception {
    var failed = migrate("wrong-password");

    // The exit code is what stops the deploy.
    assertThat(failed.exit()).isEqualTo(1);
    assertThat(failed.output()).contains("\"level\":\"error\"").doesNotContain("wrong-password");
    assertThat(tables()).isEmpty();
  }

  @Test
  void theAppReadsAndWritesRowsOfTablesMadeLater() throws Exception {
    migrateAndAddATable();

    // The identity column needs its sequence too.
    app.sql("insert into later (author) values ('Poe'), ('Shelley')").update();
    app.sql("update later set author = 'Mary Shelley' where author = 'Shelley'").update();
    app.sql("delete from later where author = 'Poe'").update();
    assertThat(app.sql("select author from later").query(String.class).list())
        .containsExactly("Mary Shelley");
    assertThat(app.sql("select nextval('later_sequence')").query(Long.class).single()).isOne();
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "create table mine (id int)",
        "create temporary table mine (id int)",
        "create schema mine",
        "drop table later",
        "alter table later add column more text",
        "truncate later",
        "drop sequence later_sequence",
        "drop schema public cascade",
        "select * from flyway_schema_history",
        "set role listen_migrator",
      })
  void theAppChangesNothingElse(String statement) throws Exception {
    migrateAndAddATable();

    assertThatThrownBy(() -> app.sql(statement).update())
        .rootCause()
        .isInstanceOfSatisfying(
            SQLException.class,
            // insufficient_privilege: refused for who asks, not for how it is written.
            refused -> assertThat(refused.getSQLState()).isEqualTo("42501"));
    assertThat(tables()).containsExactlyInAnyOrder("flyway_schema_history", "later");
  }

  /** What a later migration will do, with no grant of its own. */
  private void migrateAndAddATable() throws Exception {
    assertThat(migrate("listen").exit()).isZero();
    migrator
        .sql("create table later (id bigint generated always as identity, author text)")
        .update();
    migrator.sql("create sequence later_sequence").update();
  }

  private List<String> tables() {
    return admin
        .sql("select tablename from pg_tables where schemaname = 'public'")
        .query(String.class)
        .list();
  }

  private static JdbcClient as(String role) {
    return JdbcClient.create(new DriverManagerDataSource(url(role, "listen")));
  }

  private static String url(String role, String password) {
    return "jdbc:postgresql://%s:%d/listen?user=%s&password=%s"
        .formatted(POSTGRES.getHost(), POSTGRES.getMappedPort(5432), role, password);
  }

  private record Migration(int exit, String output) {}

  /** Its own process, configured as the Cloud Run job is. */
  private static Migration migrate(String password) throws Exception {
    var builder =
        new ProcessBuilder(
                Path.of(System.getProperty("java.home"), "bin", "java").toString(),
                "-cp",
                System.getProperty("java.class.path"),
                ListenApplication.class.getName())
            .redirectErrorStream(true);
    builder
        .environment()
        .putAll(
            Map.of(
                "SPRING_PROFILES_ACTIVE", "migrate",
                "LISTEN_DB_URL", url("listen_migrator", password)));
    var process = builder.start();
    var output = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
    if (!process.waitFor(60, TimeUnit.SECONDS)) {
      process.destroyForcibly();
      throw new AssertionError("the migration did not end");
    }
    return new Migration(process.exitValue(), output);
  }
}
