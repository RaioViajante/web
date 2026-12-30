package com.raioviajante.listen.platform.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.raioviajante.listen.Http;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;

/** The sign-in is answered by filters, so the limit has to come before them. */
@SpringBootTest(
    webEnvironment = WebEnvironment.RANDOM_PORT,
    properties = {
      "management.server.port=0",
      "spring.datasource.url=jdbc:postgresql://127.0.0.1:1/none",
      "listen.proxy.trust-last-hop=true",
      "listen.rate-limit.rules[0].path=/api/auth/**",
      "listen.rate-limit.rules[0].limit.requests=2",
      "listen.rate-limit.rules[0].limit.period=1h",
      "listen.sign-in.origin=https://listen.example.com",
      "listen.sign-in.owner-id=1816",
      "listen.sign-in.client-id=client-id",
      "listen.sign-in.client-secret=client-secret",
      "listen.sign-in.session-key=0123456789abcdef0123456789abcdef",
    })
class SignInRateLimitTest {

  @LocalServerPort private int port;

  @Test
  void startingAndFinishingSpendTheSameAllowance() throws Exception {
    var http = new Http(port);
    var one = new String[] {"X-Forwarded-For", "203.0.113.50"};

    assertThat(http.get("/api/auth/github", one).statusCode()).isEqualTo(302);
    assertThat(http.get("/api/auth/callback/github?code=c&state=s", one).statusCode())
        .isEqualTo(302);
    assertThat(http.get("/api/auth/github", one).statusCode()).isEqualTo(429);
    assertThat(http.get("/api/auth/callback/github?code=c&state=s", one).statusCode())
        .isEqualTo(429);

    assertThat(http.get("/api/auth/github", "X-Forwarded-For", "203.0.113.51").statusCode())
        .isEqualTo(302);
  }
}
