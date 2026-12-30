package com.raioviajante.listen.platform.security;

import static com.github.tomakehurst.wiremock.client.WireMock.anyUrl;
import static com.github.tomakehurst.wiremock.client.WireMock.anyRequestedFor;
import static com.github.tomakehurst.wiremock.client.WireMock.postRequestedFor;
import static com.github.tomakehurst.wiremock.client.WireMock.urlEqualTo;
import static org.assertj.core.api.Assertions.assertThat;

import com.raioviajante.listen.GitHubStub;
import com.raioviajante.listen.Http;
import com.raioviajante.listen.Postgres;
import java.net.URI;
import java.net.URLDecoder;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DelegatingDataSource;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** The whole sign-in over real connections: a GitHub that answers like GitHub, and PostgreSQL. */
@Testcontainers
@ExtendWith(OutputCaptureExtension.class)
@SpringBootTest(
    webEnvironment = WebEnvironment.RANDOM_PORT,
    properties = {
      "management.server.port=0",
      "listen.probe-key=probe",
      "listen.rate-limit.rules[0].path=/api/auth/**",
      "listen.rate-limit.rules[0].limit.requests=100000",
      "listen.rate-limit.rules[0].limit.period=1s",
      "listen.rate-limit.fallback.requests=" + SignInTest.LIMIT,
      "listen.rate-limit.fallback.period=1h",
      "listen.sign-in.github.timeout=700ms",
      "listen.sign-in.origin=" + SignInTest.ORIGIN,
      "listen.sign-in.owner-id=" + SignInTest.OWNER_ID,
      "listen.sign-in.client-id=client-id",
      "listen.sign-in.client-secret=" + GitHubStub.CLIENT_SECRET,
      "listen.sign-in.session-key=" + SignInTest.KEY + "," + SignInTest.PREVIOUS_KEY,
    })
class SignInTest {

  static final String ORIGIN = "https://listen.example.com";
  static final long OWNER_ID = 1816;
  static final int LIMIT = 30;
  static final String KEY = "the-current-key-of-this-test-0001";
  static final String PREVIOUS_KEY = "the-previous-key-of-this-test-001";

  private static final String CSRF = CsrfCookie.NAME;

  @Container static final PostgreSQLContainer POSTGRES = Postgres.container();
  private static final GitHubStub GITHUB = new GitHubStub();
  private static final AtomicInteger CONNECTIONS = new AtomicInteger();

  /** Counts every time the API asks for a connection, which is what wakes the database. */
  @TestConfiguration
  static class Counting {
    @Bean
    static BeanPostProcessor countConnections() {
      return new BeanPostProcessor() {
        @Override
        public Object postProcessAfterInitialization(Object bean, String name) {
          return !(bean instanceof DataSource source)
              ? bean
              : new DelegatingDataSource(source) {
                @Override
                public Connection getConnection() throws SQLException {
                  CONNECTIONS.incrementAndGet();
                  return super.getConnection();
                }
              };
        }
      };
    }
  }

  @DynamicPropertySource
  static void settings(DynamicPropertyRegistry properties) {
    properties.add("spring.datasource.url", () -> Postgres.url(POSTGRES, "listen_app", "listen"));
    properties.add("listen.sign-in.github.authorize-uri", GITHUB::authorizeUri);
    properties.add("listen.sign-in.github.token-uri", GITHUB::tokenUri);
    properties.add("listen.sign-in.github.user-uri", GITHUB::userUri);
  }

  @LocalServerPort private int port;
  @Autowired private JdbcClient database;
  private Http http;

  @BeforeAll
  static void migrate() {
    Postgres.migrate(POSTGRES);
  }

  @BeforeEach
  void nobodyIsSignedIn() {
    database.sql("delete from spring_session").update();
    GITHUB.account(OWNER_ID, "mary", "Mary Shelley");
    CONNECTIONS.set(0);
    http = new Http(port);
  }

  // Starting

  @Test
  void theStartSendsTheBrowserToGitHubAndTouchesNoDatabase() throws Exception {
    var response = http.get("/api/auth/github");

    assertThat(response.statusCode()).isEqualTo(302);
    var location = response.headers().firstValue("Location").orElseThrow();
    assertThat(location).startsWith(GITHUB.authorizeUri() + "?");
    assertThat(query(location))
        .containsOnlyKeys(
            "response_type",
            "client_id",
            "state",
            "redirect_uri",
            "code_challenge",
            "code_challenge_method",
            "prompt")
        .containsEntry("client_id", "client-id")
        .containsEntry("redirect_uri", ORIGIN + "/api/auth/callback/github")
        .containsEntry("code_challenge_method", "S256")
        .containsEntry("prompt", "select_account");
    assertThat(response.headers().allValues("Set-Cookie"))
        .singleElement()
        .asString()
        .startsWith(SignInCookie.NAME + "=")
        .contains("Path=/", "Secure", "HttpOnly", "SameSite=Lax", "Max-Age=600")
        .doesNotContain("Domain");
    assertThat(response.headers().firstValue("Cache-Control")).get().asString().contains("no-store");
    assertThat(CONNECTIONS).hasValue(0);
  }

  // The owner

  @Test
  void theOwnerGetsASession(CapturedOutput output) throws Exception {
    var start = start();
    var response = callback(start, "code-1");

    assertThat(response.statusCode()).isEqualTo(302);
    assertThat(response.headers().firstValue("Location")).contains("/");
    assertThat(cookie(response, SignInCookie.NAME)).isEmpty();
    assertThat(setCookie(response, SessionCookie.NAME))
        .contains("Path=/", "Secure", "HttpOnly", "SameSite=Lax", "Max-Age=7776000")
        .doesNotContain("Domain");
    assertThat(count("spring_session")).isOne();
    assertThat(output).contains("\"event\":\"auth_signed_in\"");

    var me = http.get("/api/me", "Cookie", session(response));
    assertThat(me.statusCode()).isEqualTo(200);
    assertThat(me.body()).isEqualTo("{\"login\":\"mary\",\"name\":\"Mary Shelley\"}");
    assertThat(me.headers().firstValue("Cache-Control")).get().asString().contains("no-store");
  }

  @Test
  void theCodeIsExchangedWithTheSecretAndTheVerifier() throws Exception {
    var start = start();
    callback(start, "code-1");

    var exchange =
        GITHUB.server().findAll(postRequestedFor(urlEqualTo("/login/oauth/access_token")));
    assertThat(exchange).hasSize(1);
    var sent = query("?" + exchange.getFirst().getBodyAsString());
    assertThat(sent)
        .containsEntry("code", "code-1")
        .containsEntry("redirect_uri", ORIGIN + "/api/auth/callback/github");
    var hash =
        MessageDigest.getInstance("SHA-256")
            .digest(sent.get("code_verifier").getBytes(StandardCharsets.US_ASCII));
    assertThat(Base64.getUrlEncoder().withoutPadding().encodeToString(hash))
        .isEqualTo(start.challenge());
    assertThat(exchange.getFirst().getHeader("Authorization"))
        .isEqualTo(
            "Basic "
                + Base64.getEncoder()
                    .encodeToString(("client-id:" + GitHubStub.CLIENT_SECRET).getBytes()));
  }

  @Test
  void onlyThreeFactsOfTheAccountAreStored() throws Exception {
    signIn();

    assertThat(
            database
                .sql(
                    "select attribute_name || '=' || convert_from(attribute_bytes, 'UTF8')"
                        + " from spring_session_attributes")
                .query(String.class)
                .list())
        .containsExactlyInAnyOrder("id=" + OWNER_ID, "login=mary", "name=Mary Shelley");
    assertThat(
            database
                .sql("select count(*) from spring_session where principal_name is not null")
                .query(Integer.class)
                .single())
        .isZero();
  }

  @Test
  void anOwnerWithoutANameIsCalledByTheirLogin() throws Exception {
    GITHUB.account(OWNER_ID, "mary", null);

    assertThat(http.get("/api/me", "Cookie", signIn()).body())
        .isEqualTo("{\"login\":\"mary\",\"name\":\"mary\"}");
  }

  // Everyone else

  @Test
  void anotherAccountIsTurnedAwayAndNothingIsKept(CapturedOutput output) throws Exception {
    GITHUB.account(1818, "victor-login", "Victor Frankenstein");

    var response = callback(start(), "code-1");

    assertThat(response.statusCode()).isEqualTo(302);
    assertThat(response.headers().firstValue("Location")).contains("/not-owner");
    assertThat(setCookies(response)).containsOnlyKeys(SignInCookie.NAME);
    assertThat(CONNECTIONS).hasValue(0);
    assertThat(count("spring_session")).isZero();
    assertThat(output)
        .contains("\"event\":\"auth_rejected\"")
        .doesNotContain("victor-login", "Frankenstein", "1818", "public@example.com");
  }

  @Test
  void anotherAccountEndsTheSessionTheBrowserHad() throws Exception {
    var session = signIn();
    GITHUB.account(1818, "victor-login", "Victor Frankenstein");

    var response = callback(start(), "code-1", session);

    assertThat(response.headers().firstValue("Location")).contains("/not-owner");
    assertThat(cookie(response, SessionCookie.NAME)).isEmpty();
    assertThat(count("spring_session")).isZero();
  }

  // A sign-in that does not finish

  @Test
  void aCallbackThatNobodyStartedIsRefusedWithoutAskingGitHub(CapturedOutput output)
      throws Exception {
    var start = start();
    for (var headers :
        List.of(
            new String[] {"X-Other", "1"},
            new String[] {"Cookie", SignInCookie.NAME + "=made.up.cookie"},
            new String[] {"Cookie", start.cookie() + "x"})) {
      assertFailed(
          http.get("/api/auth/callback/github?code=c&state=" + start.encodedState(), headers));
    }
    // Another browser's state, and none.
    assertFailed(
        http.get("/api/auth/callback/github?code=c&state=other", "Cookie", start.cookie()));
    assertFailed(http.get("/api/auth/callback/github?code=c", "Cookie", start.cookie()));
    assertFailed(http.get("/api/auth/callback/github", "Cookie", start.cookie()));

    GITHUB.server().verify(0, anyRequestedFor(anyUrl()));
    assertThat(CONNECTIONS).hasValue(0);
    assertThat(output).doesNotContain("auth_failed");
  }

  @Test
  void aSignInTakesTenMinutesAtMost(@Autowired CookieSigner signer) throws Exception {
    for (var age : Map.of(5L, "/", -1L, "/#sign-in-failed").entrySet()) {
      var value = Instant.now().getEpochSecond() + age.getKey() + ".state.verifier";
      var response =
          http.get(
              "/api/auth/callback/github?code=c&state=state",
              "Cookie",
              SignInCookie.NAME + "=" + signer.sign(SignInCookie.NAME, value));

      assertThat(response.headers().firstValue("Location")).contains(age.getValue());
    }
  }

  @ParameterizedTest
  @ValueSource(strings = {"code", "outage", "silence", "account", "cancelled"})
  void whateverGoesWrongAtGitHubTheVisitorComesBack(String what, CapturedOutput output)
      throws Exception {
    switch (what) {
      case "code" -> GITHUB.refusesTheCode();
      case "outage" -> GITHUB.isDown();
      case "silence" -> GITHUB.takesTooLong();
      case "account" -> GITHUB.losesTheAccount();
      default -> {}
    }
    var start = start();
    var answer = what.equals("cancelled") ? "error=access_denied" : "code=code-secret";

    assertFailed(
        http.get(
            "/api/auth/callback/github?" + answer + "&state=" + start.encodedState(),
            "Cookie",
            start.cookie()));
    assertThat(CONNECTIONS).hasValue(0);
    assertThat(output)
        .contains("\"event\":\"auth_failed\"")
        .doesNotContain("code-secret", GitHubStub.TOKEN, start.state());
  }

  @ParameterizedTest
  @ValueSource(strings = {"HEAD", "POST", "PUT"})
  void theSignInAnswersOnlyToGet(String method) throws Exception {
    var start = start();
    var token = "0b8f8f0e-5c1c-4a53-9a51-3a6a3c1d2e4f";
    for (var path :
        List.of("/api/auth/github", "/api/auth/callback/github?code=c&state=" + start.encodedState())) {
      var request =
          http.request(
                  path, "Cookie", start.cookie() + "; " + CSRF + "=" + token, "X-CSRF-Token", token)
              .method(method, BodyPublishers.noBody());

      assertThat(http.send(request).statusCode()).isEqualTo(404);
    }
    GITHUB.server().verify(0, anyRequestedFor(anyUrl()));
  }

  // The session's cookie

  @Test
  void aForgedCookieCostsNoQuery(CapturedOutput output) throws Exception {
    var real = signIn();
    var id = signedPart(real);
    var signature = real.substring(real.lastIndexOf('.') + 1);
    CONNECTIONS.set(0);

    for (var forged :
        List.of(
            id,
            id + ".",
            "." + signature,
            id + "." + signature.substring(1),
            id + "." + "A".repeat(signature.length()),
            // A real signature, of another session.
            "0b8f8f0e-5c1c-4a53-9a51-3a6a3c1d2e4f" + id.substring(36) + "." + signature,
            // Ours, with its end moved.
            id + "0." + signature,
            // A real cookie of ours, under the wrong name.
            start().cookie().substring((SignInCookie.NAME + "=").length()))) {
      var response = http.get("/api/me", "Cookie", SessionCookie.NAME + "=" + forged);
      assertThat(response.statusCode()).as(forged).isEqualTo(401);
    }

    assertThat(CONNECTIONS).hasValue(0);
    // One line, however many arrive.
    assertThat(output.toString().split("\"event\":\"auth_cookie_rejected\"", -1)).hasSizeBetween(1, 2);
    assertThat(output).doesNotContain(id, signature);
    // The counter works: the real one does ask.
    assertThat(http.get("/api/me", "Cookie", real).statusCode()).isEqualTo(200);
    assertThat(CONNECTIONS).hasPositiveValue();
  }

  @Test
  void aCookieSignedWithThePreviousKeyStillWorks() throws Exception {
    var real = signIn();
    var id = signedPart(real);

    var previous = signer(PREVIOUS_KEY).sign(SessionCookie.NAME, id);
    assertThat(real).endsWith(signer(KEY).sign(SessionCookie.NAME, id)).doesNotContain(previous);
    assertThat(http.get("/api/me", "Cookie", SessionCookie.NAME + "=" + previous).statusCode())
        .isEqualTo(200);

    var retired = signer("a-key-that-was-already-taken-away").sign(SessionCookie.NAME, id);
    assertThat(http.get("/api/me", "Cookie", SessionCookie.NAME + "=" + retired).statusCode())
        .isEqualTo(401);
  }

  @Test
  void aCookieIsRefusedAfterItsLastDayWithoutAQuery() throws Exception {
    var id = signedPart(signIn()).substring(0, 36);
    var now = Instant.now().getEpochSecond();
    CONNECTIONS.set(0);

    var late = signer(KEY).sign(SessionCookie.NAME, id + "." + (now - 1));
    assertThat(http.get("/api/me", "Cookie", SessionCookie.NAME + "=" + late).statusCode())
        .isEqualTo(401);
    assertThat(CONNECTIONS).hasValue(0);
  }

  @Test
  void aSessionThatEndedIsLookedForOnce() throws Exception {
    var session = signIn();
    // Signing out everywhere, by hand.
    database.sql("delete from spring_session").update();

    var first = http.get("/api/me", "Cookie", session);
    assertThat(first.statusCode()).isEqualTo(401);
    // This answer may arrive after another tab signed in, so it must not touch the cookie.
    assertThat(first.headers().allValues("Set-Cookie")).isEmpty();

    // Whoever kept the cookie does not keep the database awake with it.
    CONNECTIONS.set(0);
    for (var path : List.of("/api/me", "/api/me", "/api/none")) {
      assertThat(http.get(path, "Cookie", session).statusCode()).isIn(401, 404);
    }
    assertThat(CONNECTIONS).hasValue(0);
  }

  @Test
  void overTheLimitASessionCostsNoQuery() throws Exception {
    var session = signIn();
    for (int i = 0; i < LIMIT; i++) {
      assertThat(http.get(i % 2 == 0 ? "/api/me" : "/api/none", "Cookie", session).statusCode())
          .isIn(200, 404);
    }
    CONNECTIONS.set(0);

    assertThat(http.get("/api/me", "Cookie", session).statusCode()).isEqualTo(429);
    assertThat(http.get("/api/none", "Cookie", session).statusCode()).isEqualTo(429);
    assertThat(CONNECTIONS).hasValue(0);
  }

  @Test
  void nothingCleansTheTablesByItself() {
    // The library's job, which would wake the database every minute.
    assertThat(Thread.getAllStackTraces().keySet())
        .noneMatch(thread -> thread.getName().startsWith("spring-session-"));
  }

  // The session's life

  @Test
  void signingInAgainReplacesTheSession() throws Exception {
    var first = signIn();
    var second = session(callback(start(), "code-2", first));

    assertThat(second).isNotEqualTo(first);
    assertThat(count("spring_session")).isOne();
    assertThat(http.get("/api/me", "Cookie", first).statusCode()).isEqualTo(401);
    assertThat(http.get("/api/me", "Cookie", second).statusCode()).isEqualTo(200);
  }

  @Test
  void aSessionEndsAfterThirtyDaysUnused() throws Exception {
    var session = signIn();
    lastUsed(Duration.ofDays(30).minusMinutes(5));
    assertThat(http.get("/api/me", "Cookie", session).statusCode()).isEqualTo(200);
    // Being used is what counts from now on.
    assertThat(
            database.sql("select last_access_time from spring_session").query(Long.class).single())
        .isGreaterThan(Instant.now().minusSeconds(60).toEpochMilli());

    lastUsed(Duration.ofDays(30).plusMinutes(5));
    assertThat(http.get("/api/me", "Cookie", session).statusCode()).isEqualTo(401);
  }

  @Test
  void aSessionEndsAfterNinetyDaysHoweverUsed() throws Exception {
    var session = signIn();
    created(Duration.ofDays(90).minusMinutes(5));
    assertThat(http.get("/api/me", "Cookie", session).statusCode()).isEqualTo(200);

    created(Duration.ofDays(90).plusMinutes(5));
    var response = http.get("/api/me", "Cookie", session);
    assertThat(response.statusCode()).isEqualTo(401);
    assertThat(response.headers().allValues("Set-Cookie")).isEmpty();
    assertThat(count("spring_session")).isZero();
  }

  @Test
  void aSessionOfAnyoneButTheOwnerEnds() throws Exception {
    // As when LISTEN_OWNER_ID changes.
    var session = signIn();
    database
        .sql("update spring_session_attributes set attribute_bytes = '1' where attribute_name = 'id'")
        .update();

    assertThat(http.get("/api/me", "Cookie", session).statusCode()).isEqualTo(401);
    assertThat(count("spring_session")).isZero();
  }

  @Test
  void aSignInRemovesExpiredSessions() throws Exception {
    signIn();
    lastUsed(Duration.ofDays(31));
    signIn();

    assertThat(count("spring_session")).isOne();
    assertThat(count("spring_session_attributes")).isEqualTo(3);
  }

  // Signing out

  @Test
  void signingOutNeedsTheCsrfTokenAndEndsTheSession(CapturedOutput output) throws Exception {
    var session = signIn();
    var me = http.get("/api/me", "Cookie", session);
    var csrf = cookie(me, CSRF);
    assertThat(csrf).isNotEmpty();
    assertThat(setCookie(me, CSRF))
        .contains("Path=/", "Secure", "SameSite=Lax")
        .doesNotContain("HttpOnly", "Domain");

    // As another site would make the browser send it: with the cookies, and no header.
    var both = session + "; " + CSRF + "=" + csrf;
    assertThat(http.send(logout("Cookie", both)).statusCode()).isEqualTo(403);
    assertThat(http.send(logout("Cookie", both, "X-CSRF-Token", "other")).statusCode())
        .isEqualTo(403);
    assertThat(count("spring_session")).isOne();

    var response = http.send(logout("Cookie", both, "X-CSRF-Token", csrf));
    assertThat(response.statusCode()).isEqualTo(204);
    assertThat(cookie(response, SessionCookie.NAME)).isEmpty();
    assertThat(cookie(response, CSRF)).isEmpty();
    assertThat(count("spring_session")).isZero();
    assertThat(http.get("/api/me", "Cookie", session).statusCode()).isEqualTo(401);
    assertThat(output).contains("\"event\":\"auth_signed_out\"");
  }

  @Test
  void aSignOutThatFailedDoesNotLookDone() throws Exception {
    var session = signIn();
    var csrf = cookie(http.get("/api/me", "Cookie", session), CSRF);

    assertFailsAndKeeps(
        session,
        () -> http.send(logout("Cookie", session + "; " + CSRF + "=" + csrf, "X-CSRF-Token", csrf)));
  }

  @Test
  void aSignInThatCannotEndTheOldSessionKeepsIt() throws Exception {
    var session = signIn();
    assertFailsAndKeeps(session, () -> callback(start(), "code-2", session));

    GITHUB.account(1818, "victor-login", "Victor Frankenstein");
    assertFailsAndKeeps(session, () -> callback(start(), "code-3", session));
  }

  /** Here a session's row cannot be deleted; anything else in the database works. */
  private void assertFailsAndKeeps(String session, Callable<HttpResponse<String>> request)
      throws Exception {
    var admin =
        JdbcClient.create(
            new DriverManagerDataSource(Postgres.url(POSTGRES, "listen_migrator", "listen")));
    admin
        .sql(
            """
            create function refuse() returns trigger language plpgsql
            as $$ begin raise exception 'refused'; end $$
            """)
        .update();
    admin
        .sql(
            "create trigger refuse before delete on spring_session for each row execute function refuse()")
        .update();
    try {
      var response = request.call();

      assertThat(response.statusCode()).isGreaterThanOrEqualTo(500);
      assertThat(response.headers().allValues("Set-Cookie"))
          .noneMatch(line -> line.startsWith(SessionCookie.NAME) || line.startsWith(CSRF));
      assertThat(http.get("/api/me", "Cookie", session).statusCode()).isEqualTo(200);
    } finally {
      admin.sql("drop function refuse() cascade").update();
    }
  }

  // What is there, and for whom

  @Test
  void aVisitorIsToldToSignInOnlyWhereThatHelps() throws Exception {
    var token = "0b8f8f0e-5c1c-4a53-9a51-3a6a3c1d2e4f";
    var me = http.get("/api/me");
    assertThat(me.statusCode()).isEqualTo(401);
    assertThat(me.headers().firstValue("Content-Type"))
        .get()
        .asString()
        .startsWith("application/problem+json");
    assertThat(Http.json(me).get("detail").asString()).isEqualTo("Sign in to continue.");
    // And is given no cookie for asking.
    assertThat(me.headers().allValues("Set-Cookie")).isEmpty();
    // Nor for writing without the token.
    var refused = http.send(logout());
    assertThat(refused.statusCode()).isEqualTo(403);
    assertThat(refused.headers().allValues("Set-Cookie")).isEmpty();
    assertThat(
            http.send(logout("Cookie", CSRF + "=" + token, "X-CSRF-Token", token)).statusCode())
        .isEqualTo(401);
    assertThat(CONNECTIONS).hasValue(0);
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "/api/texts", "/api/auth", "/api/auth/logout", "/api/auth/other", "/api/auth/github/x",
        "/api/auth/callback", "/api/auth/callback/other", "/login", "/logout",
        "/oauth2/authorization/github", "/login/oauth2/code/github"
      })
  void everythingElseIsNotFoundEvenForTheOwner(String path) throws Exception {
    assertThat(http.get(path).statusCode()).isEqualTo(404);
    assertThat(http.get(path, "Cookie", signIn()).statusCode()).isEqualTo(404);
  }

  @Test
  void healthNeverReadsTheSession() throws Exception {
    var session = signIn();
    CONNECTIONS.set(0);

    assertThat(http.get("/api/health", "Cookie", session).statusCode()).isEqualTo(200);
    assertThat(CONNECTIONS).hasValue(0);
  }

  // The browser's part

  private record Start(String state, String challenge, String cookie) {
    String encodedState() {
      return state.replace("=", "%3D");
    }
  }

  private Start start() throws Exception {
    var response = http.get("/api/auth/github");
    var sent = query(response.headers().firstValue("Location").orElseThrow());
    return new Start(
        sent.get("state"),
        sent.get("code_challenge"),
        SignInCookie.NAME + "=" + cookie(response, SignInCookie.NAME));
  }

  private HttpResponse<String> callback(Start start, String code, String... cookies)
      throws Exception {
    var all =
        Stream.concat(Stream.of(start.cookie()), Stream.of(cookies))
            .collect(Collectors.joining("; "));
    return http.get(
        "/api/auth/callback/github?code=%s&state=%s".formatted(code, start.encodedState()),
        "Cookie",
        all);
  }

  private String signIn() throws Exception {
    return session(callback(start(), "code"));
  }

  private java.net.http.HttpRequest.Builder logout(String... headers) {
    return http.request("/api/auth/logout", headers).POST(BodyPublishers.noBody());
  }

  private static String session(HttpResponse<String> response) {
    var value = cookie(response, SessionCookie.NAME);
    assertThat(value).isNotEmpty();
    return SessionCookie.NAME + "=" + value;
  }

  /** The cookie's value without its signature: the session's id and its last day. */
  private static String signedPart(String cookie) {
    return cookie.substring(cookie.indexOf('=') + 1, cookie.lastIndexOf('.'));
  }

  private static String cookie(HttpResponse<String> response, String name) {
    var line = setCookie(response, name);
    return line.substring(name.length() + 1, line.indexOf(';'));
  }

  private static String setCookie(HttpResponse<String> response, String name) {
    assertThat(setCookies(response)).containsKey(name);
    return setCookies(response).get(name);
  }

  private static Map<String, String> setCookies(HttpResponse<String> response) {
    return response.headers().allValues("Set-Cookie").stream()
        .collect(
            Collectors.toMap(
                line -> line.substring(0, line.indexOf('=')),
                line -> line,
                // As a browser does: the last one wins.
                (first, last) -> last));
  }

  private static Map<String, String> query(String uri) {
    return Stream.of(URI.create(uri).getRawQuery().split("&"))
        .map(pair -> pair.split("=", 2))
        .collect(
            Collectors.toMap(
                pair -> pair[0], pair -> URLDecoder.decode(pair[1], StandardCharsets.UTF_8)));
  }

  private static void assertFailed(HttpResponse<String> response) {
    assertThat(response.statusCode()).isEqualTo(302);
    assertThat(response.headers().firstValue("Location")).contains("/#sign-in-failed");
    assertThat(setCookies(response)).doesNotContainKey(SessionCookie.NAME);
  }

  // The clock's part

  private void lastUsed(Duration ago) {
    var then = Instant.now().minus(ago).toEpochMilli();
    database
        .sql(
            "update spring_session set last_access_time = :then,"
                + " expiry_time = :then + max_inactive_interval * 1000::bigint")
        .param("then", then)
        .update();
  }

  private void created(Duration ago) {
    database
        .sql("update spring_session set creation_time = ?")
        .param(Instant.now().minus(ago).toEpochMilli())
        .update();
  }

  private int count(String table) {
    return database.sql("select count(*) from " + table).query(Integer.class).single();
  }

  private static CookieSigner signer(String key) {
    return new CookieSigner(SignInPropertiesTest.withKey(key));
  }
}
