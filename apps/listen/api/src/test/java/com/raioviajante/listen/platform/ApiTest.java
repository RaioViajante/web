package com.raioviajante.listen.platform;

import static org.assertj.core.api.Assertions.assertThat;

import com.raioviajante.listen.Http;
import com.raioviajante.listen.platform.security.TestEndpoints;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.Socket;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalManagementPort;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

/** What every request goes through, over a real connection. */
@Import(TestEndpoints.class)
@ExtendWith(OutputCaptureExtension.class)
@SpringBootTest(
    webEnvironment = WebEnvironment.RANDOM_PORT,
    properties = {
      "management.server.port=0",
      "spring.datasource.url=jdbc:postgresql://127.0.0.1:1/none",
      "spring.datasource.hikari.connection-timeout=250",
      "listen.probe-key=probe-key",
      "listen.max-request-body=1KB",
      "listen.slow-request=100ms",
      "listen.proxy.trust-last-hop=true",
      "listen.rate-limit.rules[0].path=/api/health",
      "listen.rate-limit.rules[0].limit.requests=3",
      "listen.rate-limit.rules[0].limit.period=1h",
    })
class ApiTest {

  @LocalServerPort private int port;
  @LocalManagementPort private int managementPort;
  private Http http;

  @BeforeEach
  void connect() {
    http = new Http(port);
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "/", "/api", "/api/texts", "/api/health/other", "/api/openapi.json", "/error",
        "/actuator", "/actuator/health", "/actuator/metrics"
      })
  void everythingElseIsClosed(String path) throws Exception {
    assertProblem(http.get(path), 404);
  }

  @Test
  void readinessLooksLikeNothingWithoutTheKey() throws Exception {
    var nothing = http.get("/api/none");
    for (var attempt :
        List.of(
            http.get("/api/health/ready"),
            http.get("/api/health/ready", "X-Listen-Probe", ""),
            http.get("/api/health/ready", "X-Listen-Probe", "probe-kez"),
            http.get("/api/health/ready", "X-Listen-Probe", "probe-key-and-more"),
            http.get("/api/health/ready?X-Listen-Probe=probe-key"))) {
      assertProblem(attempt, 404);
      assertThat(withoutIds(attempt)).isEqualTo(withoutIds(nothing));
    }

    // With it, the endpoint is there. This test has no database.
    assertProblem(http.get("/api/health/ready", "X-Listen-Probe", "probe-key"), 503);
  }

  @ParameterizedTest
  @ValueSource(strings = {"HEAD", "OPTIONS", "POST", "DELETE"})
  void readinessLooksLikeNothingToAnyMethod(String method) throws Exception {
    var token = "0b8f8f0e-5c1c-4a53-9a51-3a6a3c1d2e4f";
    for (var headers :
        List.of(
            new String[] {"X-Other", "1"},
            new String[] {"Cookie", "__Host-listen-csrf=" + token, "X-CSRF-Token", token})) {
      var ready = http.request("/api/health/ready", headers).method(method, BodyPublishers.noBody());
      var nothing = http.request("/api/none", headers).method(method, BodyPublishers.noBody());

      assertThat(withoutIds(http.send(ready))).isEqualTo(withoutIds(http.send(nothing)));
    }
  }

  /** All that could tell two answers apart, but for what differs between any two. */
  private static String withoutIds(HttpResponse<String> response) {
    var id = response.headers().firstValue("X-Request-Id").orElseThrow();
    var headers = new TreeMap<>(response.headers().map());
    headers.remove("date");
    headers.remove("x-request-id");
    headers.computeIfPresent(
        "set-cookie",
        (name, cookies) -> cookies.stream().map(c -> c.replaceAll("=[0-9a-f-]{36}", "=")).toList());
    return response.statusCode() + " " + headers + response.body().replace(id, "");
  }

  @Test
  void theActuatorAnswersOnItsOwnPortOnly() throws Exception {
    var management = new Http(managementPort);

    assertThat(management.get("/actuator/health").statusCode()).isEqualTo(200);
    assertThat(management.get("/actuator/env").statusCode()).isNotEqualTo(200);
    assertThat(management.get("/api/health").statusCode()).isNotEqualTo(200);
  }

  @Test
  void everyResponseCarriesTheSecurityHeaders() throws Exception {
    for (var response : new HttpResponse<?>[] {http.get("/test/session"), http.get("/api/texts")}) {
      var headers = response.headers();
      assertThat(headers.firstValue("X-Content-Type-Options")).contains("nosniff");
      assertThat(headers.firstValue("X-Frame-Options")).contains("DENY");
      assertThat(headers.firstValue("Referrer-Policy")).contains("no-referrer");
      assertThat(headers.firstValue("Cache-Control")).get().asString().contains("no-store");
      assertThat(headers.firstValue("Content-Security-Policy"))
          .get()
          .asString()
          .contains("default-src 'none'", "frame-ancestors 'none'");
      assertThat(headers.firstValue("Strict-Transport-Security"))
          .contains("max-age=63072000 ; includeSubDomains ; preload");
      assertThat(headers.firstValue("Server")).isEmpty();
    }
  }

  @Test
  void theSessionCookieIsLockedDown() throws Exception {
    var cookies = http.get("/test/session").headers().allValues("Set-Cookie");

    assertThat(cookies)
        .filteredOn(cookie -> cookie.startsWith("__Host-listen="))
        .singleElement()
        .asString()
        .contains("Path=/", "Secure", "HttpOnly", "SameSite=Lax")
        .doesNotContain("Domain");
  }

  @Test
  void aWriteNeedsTheTokenFromTheCookie() throws Exception {
    var without =
        http.request("/test/echo", "Content-Type", "application/json")
            .POST(BodyPublishers.ofString("{\"text\":\"x\"}"));
    assertProblem(http.send(without), 403);

    // The value the API itself hands out, sent back the way a page does.
    var cookie =
        http.get("/test/slow").headers().allValues("Set-Cookie").stream()
            .filter(value -> value.startsWith("__Host-listen-csrf="))
            .findFirst()
            .orElseThrow();
    assertThat(cookie).contains("Path=/", "Secure", "SameSite=Lax").doesNotContain("HttpOnly");
    var pair = cookie.substring(0, cookie.indexOf(';'));
    var with =
        http.request(
                "/test/echo",
                "Content-Type",
                "application/json",
                "Cookie",
                pair,
                "X-CSRF-Token",
                pair.substring(pair.indexOf('=') + 1))
            .POST(BodyPublishers.ofString("{\"text\":\"x\"}"));
    assertThat(http.send(with).statusCode()).isEqualTo(200);
  }

  @Test
  void bodiesOverTheLimitAreRefused() throws Exception {
    var large = "{\"text\":\"%s\"}".formatted("x".repeat(2000));
    assertProblem(http.post("/test/echo", large), 413);

    // Without a declared length it is counted while it is read.
    var token = "0b8f8f0e-5c1c-4a53-9a51-3a6a3c1d2e4f";
    var chunked =
        http.request(
                "/test/echo",
                "Content-Type",
                "application/json",
                "Cookie",
                "__Host-listen-csrf=" + token,
                "X-CSRF-Token",
                token)
            .POST(
                BodyPublishers.ofInputStream(
                    () -> new ByteArrayInputStream(large.getBytes(StandardCharsets.UTF_8))));
    assertProblem(http.send(chunked), 413);
  }

  /** Forms and uploads are read by the servlet container or by Spring, not by a controller. */
  @ParameterizedTest
  @ValueSource(strings = {"POST", "PUT", "PATCH", "DELETE"})
  void noBodyIsReadForACallerNobodyChecked(String method) throws Exception {
    var form = "text=" + "x".repeat(2000);
    var upload =
        "--b\r\nContent-Disposition: form-data; name=\"f\"; filename=\"f\"\r\n\r\n%s\r\n--b--\r\n"
            .formatted("x".repeat(2000));
    for (var body :
        Map.of("application/x-www-form-urlencoded", form, "multipart/form-data; boundary=b", upload)
            .entrySet()) {
      var declared =
          http.request("/api/texts", "Content-Type", body.getKey())
              .method(method, BodyPublishers.ofString(body.getValue()));
      assertProblem(http.send(declared), 413);

      var read = new AtomicInteger();
      var chunked =
          http.request("/api/texts", "Content-Type", body.getKey())
              .method(method, BodyPublishers.ofInputStream(() -> endless(body.getValue(), read)));
      try {
        assertThat(http.send(chunked).statusCode()).isIn(403, 413);
      } catch (IOException hungUp) {
        // Answered and closed while the body was still being sent.
      }
      // Far less than was offered: what the connection buffers, not the 64 MB.
      assertThat(read.get()).isLessThan(5_000_000);
    }
  }

  /** The start of a body, then 64 MB more of it. */
  private static InputStream endless(String start, AtomicInteger read) {
    var head = start.substring(0, start.indexOf("xxxx")).getBytes(StandardCharsets.UTF_8);
    return new InputStream() {
      @Override
      public int read() {
        int at = read.getAndIncrement();
        return at < head.length ? head[at] : at < 64_000_000 ? 'x' : -1;
      }

      @Override
      public int read(byte[] buffer, int offset, int length) {
        int count = 0;
        for (int next; count < length && (next = read()) >= 0; count++) {
          buffer[offset + count] = (byte) next;
        }
        return count == 0 ? -1 : count;
      }
    };
  }

  @Test
  void clientErrorsAreProblemsAndLeaveNoLine(CapturedOutput output) throws Exception {
    assertProblem(http.post("/test/echo", "{\"text\":"), 400);
    assertProblem(http.get("/test/none"), 404);
    assertProblem(http.get("/test/echo"), 405);

    assertThat(output).doesNotContain("request_failed", "\"request_id\"");
  }

  @Test
  void anUnexpectedErrorSaysNothingAboutItself(CapturedOutput output) throws Exception {
    var response = http.post("/test/notes/7", "{\"text\":\"Quoth the Raven\"}");

    assertProblem(response, 500);
    assertThat(response.body()).doesNotContain("Raven", "Exception");
    assertThat(output.toString().lines().filter(line -> line.contains("\"request_failed\"")))
        .singleElement()
        .asString()
        .contains(
            "\"route\":\"/test/notes/{id}\"",
            "\"status\":500",
            "\"duration_ms\":",
            "\"severity\":\"ERROR\"",
            "\"trace_id\":",
            "\"request_id\":\"" + response.headers().firstValue("X-Request-Id").orElseThrow());
  }

  @Test
  void aRequestThatNeverReachesAFilterIsAProblemToo() throws Exception {
    try (var socket = new Socket("127.0.0.1", port)) {
      socket.setSoTimeout(5000);
      socket
          .getOutputStream()
          .write("GET /api/<script> HTTP/1.1\r\nHost: x\r\n\r\n".getBytes(StandardCharsets.US_ASCII));
      var response = new String(socket.getInputStream().readAllBytes(), StandardCharsets.UTF_8);

      assertThat(response)
          .startsWith("HTTP/1.1 400")
          .contains("application/problem+json", "\"requestId\":")
          .doesNotContain("script", "Tomcat", "<html");
    }
  }

  @Test
  void aSlowRequestGetsOneLineAndAQuickOneNone(CapturedOutput output) throws Exception {
    http.post("/test/echo", "{\"text\":\"x\"}");
    assertThat(output).doesNotContain("\"route\":\"/test/echo\"");

    http.get("/test/slow");
    assertThat(output.toString().lines().filter(line -> line.contains("\"request_slow\"")))
        .singleElement()
        .asString()
        .contains("\"route\":\"/test/slow\"", "\"status\":200", "\"level\":\"warn\"");
  }

  @Test
  void aWellFormedRequestIdIsKeptAndAnyOtherReplaced() throws Exception {
    var kept = http.get("/api/texts", "X-Request-Id", "web-1234.abcd");
    assertThat(kept.headers().firstValue("X-Request-Id")).contains("web-1234.abcd");
    assertProblem(kept, 404);

    var replaced = http.get("/api/texts", "X-Request-Id", "{\"forged\": true}");
    assertThat(replaced.headers().firstValue("X-Request-Id").orElseThrow()).hasSize(36);
    assertProblem(replaced, 404);
  }

  @Test
  void tooManyRequestsFromOneAddressAreRefused() throws Exception {
    for (int i = 0; i < 3; i++) {
      // Whatever the caller claims before the last hop does not bring a new allowance.
      var claim = "198.51.100." + i + ", 203.0.113.50";
      assertThat(http.get("/api/health", "X-Forwarded-For", claim).statusCode()).isEqualTo(200);
    }

    var refused = http.get("/api/health", "X-Forwarded-For", "203.0.113.50");
    assertProblem(refused, 429);
    assertThat(refused.headers().firstValue("Retry-After").map(Integer::parseInt).orElseThrow())
        .isBetween(1, 1200);

    assertThat(http.get("/api/health", "X-Forwarded-For", "203.0.113.51").statusCode())
        .isEqualTo(200);
  }

  private static void assertProblem(HttpResponse<String> response, int status) {
    assertThat(response.statusCode()).isEqualTo(status);
    assertThat(response.headers().firstValue("Content-Type"))
        .get()
        .asString()
        .startsWith("application/problem+json");
    var problem = Http.json(response);
    assertThat(problem.get("status").asInt()).isEqualTo(status);
    assertThat(problem.get("title").asString()).isNotBlank();
    assertThat(problem.get("requestId").asString())
        .isEqualTo(response.headers().firstValue("X-Request-Id").orElseThrow());
  }
}
