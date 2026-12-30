package com.raioviajante.listen.platform.observability;

import static java.util.Map.entry;
import static org.assertj.core.api.Assertions.assertThat;

import com.raioviajante.listen.GitHubStub;
import com.raioviajante.listen.Http;
import com.raioviajante.listen.ListenApplication;
import com.raioviajante.listen.platform.security.TestEndpoints;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import java.util.zip.GZIPInputStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.SpringApplication;

/**
 * Runs the API as its own process, configured by environment variables as in production, sends it a
 * request full of what must never be recorded, and reads everything that comes out: the logs, and
 * what it sends to the trace and error services.
 */
class RedactionTest {

  private static final String SESSION_KEY = "session-key-that-nobody-may-see-1";

  private static final List<String> PRIVATE =
      List.of(
          "203.0.113.7",
          "2001:db8::7",
          "mary@example.com",
          "mary%40example.com",
          "query-secret",
          "cookie-secret",
          "bearer-secret",
          "agent-secret",
          "state-secret",
          "path-secret",
          "probe-secret",
          "code-secret",
          "error-secret",
          "victor-login",
          "Frankenstein",
          "1818",
          "public@example.com",
          "mary-login",
          GitHubStub.TOKEN,
          GitHubStub.CLIENT_SECRET,
          SESSION_KEY,
          "It was on a dreary night of November");

  /** The application with the test endpoints. */
  static class Main {
    public static void main(String[] args) {
      SpringApplication.run(new Class<?>[] {ListenApplication.class, TestEndpoints.class}, args);
    }
  }

  /** No database here: turning someone away needs none, and the owner's sign-in ends without it. */
  @Test
  void aSignInTellsNobodyWhoSignedIn() throws Exception {
    var services = services();
    var github = new GitHubStub();
    try {
      var endpoint = "http://127.0.0.1:" + services.getAddress().getPort();
      var seen = new ArrayList<String>();
      var logs =
          run(
              Map.ofEntries(
                  entry("LISTEN_ENV", "production"),
                  entry("LISTEN_ORIGIN", "https://listen.example.com"),
                  entry("LISTEN_OWNER_ID", "1816"),
                  entry("GITHUB_CLIENT_ID", "client-id"),
                  entry("GITHUB_CLIENT_SECRET", GitHubStub.CLIENT_SECRET),
                  entry("LISTEN_SESSION_KEY", SESSION_KEY),
                  entry("LISTEN_SIGN_IN_GITHUB_AUTHORIZE_URI", github.authorizeUri()),
                  entry("LISTEN_SIGN_IN_GITHUB_TOKEN_URI", github.tokenUri()),
                  entry("LISTEN_SIGN_IN_GITHUB_USER_URI", github.userUri()),
                  entry("LISTEN_DB_URL", "jdbc:postgresql://127.0.0.1:1/none"),
                  entry("SPRING_DATASOURCE_HIKARI_CONNECTIONTIMEOUT", "500"),
                  entry("OTEL_EXPORTER_OTLP_ENDPOINT", endpoint),
                  entry("SENTRY_DSN", endpoint.replace("//", "//key@") + "/1")),
              port -> {
                github.account(1818, "victor-login", "Victor Frankenstein");
                assertThat(signIn(port, "code=code-secret", seen)).isEqualTo("/not-owner");
                assertThat(signIn(port, "error=error-secret&error_description=error-secret", seen))
                    .isEqualTo("/#sign-in-failed");
                github.losesTheAccount();
                assertThat(signIn(port, "code=code-secret", seen)).isEqualTo("/#sign-in-failed");
                github.account(1816, "mary-login", "Mary");
                assertThat(signIn(port, "code=code-secret", seen)).isEqualTo("/#sign-in-failed");
                new Http(port).get("/api/me", "Cookie", "__Host-listen_session=cookie-secret.x");
              });

      assertThat(logs)
          .contains("\"auth_rejected\"", "\"auth_failed\"", "\"auth_cookie_rejected\"")
          .doesNotContain("\"auth_signed_in\"", "\"request_failed\"");
      assertThat(received).containsKey("/v1/traces");
      seen.addAll(PRIVATE);
      for (var secret : seen) {
        assertThat(logs).as("logs").doesNotContain(secret);
        received.forEach((path, body) -> assertThat(body).as(path).doesNotContain(secret));
      }
    } finally {
      services.stop(0);
      github.server().stop();
    }
  }

  /** Where the browser ends, or the status if nowhere; {@code seen} gets the state and cookie. */
  private static String signIn(int port, String answer, List<String> seen) throws Exception {
    var http = new Http(port);
    var start = http.get("/api/auth/github");
    var location = start.headers().firstValue("Location").orElseThrow();
    var state = location.replaceAll(".*[?&]state=([^&]*).*", "$1");
    var cookie = start.headers().firstValue("Set-Cookie").orElseThrow().replaceAll(";.*", "");
    seen.add(state.replace("%3D", ""));
    seen.add(cookie.substring(cookie.lastIndexOf('.')));
    var response =
        http.get("/api/auth/callback/github?" + answer + "&state=" + state, "Cookie", cookie);
    return response
        .headers()
        .firstValue("Location")
        .orElseThrow();
  }

  @TempDir private Path directory;
  private final Map<String, String> received = new ConcurrentHashMap<>();

  @Test
  void nothingPrivateLeavesTheProcess() throws Exception {
    var services = services();
    try {
      var endpoint = "http://127.0.0.1:" + services.getAddress().getPort();
      var logs =
          run(
              Map.of(
                  "LISTEN_ENV", "production",
                  "LISTEN_PROBE_KEY", "probe-secret",
                  "LISTEN_RELEASE", "0123456789abcdef0123456789abcdef01234567",
                  "OTEL_EXPORTER_OTLP_ENDPOINT", endpoint,
                  "SENTRY_DSN", endpoint.replace("//", "//key@") + "/1"));

      assertThat(logs).contains("\"request_failed\"", "\"route\":\"/test/notes/{id}\"");
      assertThat(logs).contains("\"msg\":\"org.example.Library logged a message that may quote a request\"");
      assertThat(logs.lines()).allMatch(line -> line.startsWith("{") && line.endsWith("}"));
      assertThat(received.get("/v1/traces")).contains("/test/notes/{id}", "IllegalStateException");
      assertThat(logs)
          .contains("org.apache.tomcat.util.http.parser.Cookie logged", "org.apache.coyote.http11")
          .doesNotContain("0af7651916cd43dd8448eb211c80319c");
      assertThat(received.get("/v1/metrics")).contains("http.server.requests");
      assertThat(received.get("/api/1/envelope/"))
          .contains("IllegalStateException", "0123456789abcdef", "\"request_id\"")
          .doesNotContain("\"request\"", "\"user\"", "\"breadcrumbs\"", "\"server_name\"");

      for (var secret : PRIVATE) {
        assertThat(logs).as("logs").doesNotContain(secret);
        received.forEach((path, body) -> assertThat(body).as(path).doesNotContain(secret));
      }
    } finally {
      services.stop(0);
    }
  }

  @Test
  void withoutTheirVariablesNothingIsSent() throws Exception {
    var services = services();
    try {
      // Unset, the exporters would otherwise default to a collector on localhost.
      var logs = run(Map.of("LISTEN_ENV", "production"));

      assertThat(logs).contains("\"request_failed\"").doesNotContain("4318", "OtlpMeterRegistry");
      assertThat(received).isEmpty();
    } finally {
      services.stop(0);
    }
  }

  /** What a test does with the running API, on this port. */
  private interface Requests {
    void send(int port) throws Exception;
  }

  private String run(Map<String, String> environment) throws Exception {
    return run(environment, RedactionTest::everythingPrivate);
  }

  private String run(Map<String, String> environment, Requests requests) throws Exception {
    var output = directory.resolve("output.log");
    var builder =
        new ProcessBuilder(
                Path.of(System.getProperty("java.home"), "bin", "java").toString(),
                "-cp",
                System.getProperty("java.class.path"),
                Main.class.getName(),
                "--server.port=0",
                "--management.server.port=0",
                "--logging.level.org.springframework.boot.tomcat=info")
            .redirectErrorStream(true)
            .redirectOutput(output.toFile());
    builder.environment().keySet().removeIf(name -> name.matches("(OTEL|SENTRY|LISTEN|GITHUB)_.*"));
    builder.environment().putAll(environment);

    var process = builder.start();
    try {
      requests.send(port(process, output));
    } finally {
      // SIGTERM, as Cloud Run sends: what is still in memory must leave before the end.
      process.destroy();
      if (!process.waitFor(20, TimeUnit.SECONDS)) {
        process.destroyForcibly();
      }
    }
    return Files.readString(output);
  }

  private static void everythingPrivate(int port) throws Exception {
    var response =
        new Http(port)
            .post(
                "/test/notes/mary@example.com?token=query-secret&e=mary%40example.com",
                "{\"text\":\"It was on a dreary night of November\"}",
                "X-Forwarded-For",
                "2001:db8::7, 203.0.113.7",
                "Cookie",
                "other=cookie-secret",
                "Authorization",
                "Bearer bearer-secret",
                "User-Agent",
                "agent-secret",
                "traceparent",
                "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01",
                "X-Listen-Probe",
                "probe-secret",
                "tracestate",
                "vendor=state-secret");
    assertThat(response.statusCode()).isEqualTo(500);
    malformed(port, "GET /api/path-secret<x> HTTP/1.1\r\nHost: x\r\n\r\n");
    malformed(
        port,
        "GET /api/health HTTP/1.1\r\nHost: x\r\nConnection: close\r\n"
            + "Cookie: __Host-listen=cookie-secret x;\r\n\r\n");
    malformed(
        port,
        "GET /api/health HTTP/1.1\r\nHost: x\r\nConnection: close\r\n"
            + "Bad Header mary@example.com: query-secret\r\n\r\n");
  }

  /** What Tomcat reads, and may complain about, before any filter of ours. */
  private static void malformed(int port, String request) throws IOException {
    try (var socket = new Socket(InetAddress.getLoopbackAddress(), port)) {
      socket.setSoTimeout(5000);
      socket.getOutputStream().write(request.getBytes(StandardCharsets.US_ASCII));
      assertThat(new String(socket.getInputStream().readAllBytes(), StandardCharsets.UTF_8))
          .startsWith("HTTP/1.1 ");
    }
  }

  private static int port(Process process, Path output) throws Exception {
    var started = Pattern.compile("Tomcat started on port (\\d+)");
    for (int i = 0; i < 300 && process.isAlive(); i++) {
      var match = started.matcher(Files.readString(output));
      if (match.find()) {
        return Integer.parseInt(match.group(1));
      }
      Thread.sleep(100);
    }
    throw new AssertionError("the API did not start:\n" + Files.readString(output));
  }

  /** Stands in for the OTLP collector and for Sentry. */
  private HttpServer services() throws IOException {
    var server =
        HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
    server.createContext("/", this::receive);
    server.start();
    return server;
  }

  private void receive(HttpExchange exchange) throws IOException {
    var body = exchange.getRequestBody().readAllBytes();
    if ("gzip".equals(exchange.getRequestHeaders().getFirst("Content-Encoding"))) {
      body = new GZIPInputStream(new ByteArrayInputStream(body)).readAllBytes();
    }
    // Protobuf keeps strings as they are, so they can be searched for in the bytes.
    received.merge(
        exchange.getRequestURI().getPath(),
        new String(body, StandardCharsets.UTF_8),
        String::concat);
    exchange.sendResponseHeaders(200, -1);
    exchange.close();
  }
}
