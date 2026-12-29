package com.raioviajante.listen.platform.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.raioviajante.listen.platform.ListenProperties;
import com.raioviajante.listen.platform.ListenProperties.Proxy;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class RateLimitKeysTest {

  private static final SignInProperties SIGN_IN =
      SignInPropertiesTest.withKey("0123456789abcdef0123456789abcdef");
  private static final CookieSigner SIGNER = new CookieSigner(SIGN_IN);

  private final RateLimitKeys keys = keys(true);

  @Test
  void aSessionHasOneAllowanceWhateverTheAddressAndPath() {
    for (var path : List.of("/api/me", "/api/none")) {
      for (var address : List.of("203.0.113.7", "203.0.113.8")) {
        assertThat(keys.resolve(withCookie(path, address, signed("id", 60)))).contains("session:id");
      }
    }
  }

  @Test
  void anOpenEndpointCountsByAddressEvenWithASession() {
    assertThat(keys.resolve(request("/api/health", "203.0.113.7"))).contains("ip:203.0.113.7");
    assertThat(keys.resolve(withCookie("/api/health", "203.0.113.7", signed("id", 60))))
        .contains("ip:203.0.113.7");
  }

  @Test
  void aRefusedRequestSpendsNothing() {
    assertThat(keys.resolve(request("/api/me", "203.0.113.7"))).isEmpty();
    assertThat(keys.resolve(request("/api/none", "203.0.113.7"))).isEmpty();
    assertThat(keys.resolve(withCookie("/api/me", "203.0.113.7", "id.99999999999.forged")))
        .isEmpty();
    assertThat(keys.resolve(withCookie("/api/me", "203.0.113.7", signed("id", -1)))).isEmpty();
  }

  @Test
  void onlyTheLastHopIsBelieved() {
    var forged = request("/api/health", "198.51.100.1, 203.0.113.7");
    assertThat(keys.resolve(forged)).contains("ip:203.0.113.7");

    var repeated = request("/api/health", "198.51.100.1");
    repeated.addHeader("X-Forwarded-For", "198.51.100.2, 203.0.113.7");
    assertThat(keys.resolve(repeated)).contains("ip:203.0.113.7");

    assertThat(keys.resolve(request("/api/health", "not an address")))
        .contains("ip:127.0.0.1");
  }

  @Test
  void anIpv6NetworkIsOneCaller() {
    var one = keys.resolve(request("/api/health", "2001:db8:0:1::7"));

    assertThat(keys.resolve(request("/api/health", "2001:db8:0:1:ffff::8"))).isEqualTo(one);
    assertThat(keys.resolve(request("/api/health", "2001:db8:0:2::7"))).isNotEqualTo(one);
  }

  @Test
  void withoutAPlatformInFrontTheHeaderIsIgnored() {
    assertThat(keys(false).resolve(request("/api/health", "203.0.113.7")))
        .contains("ip:127.0.0.1");
  }

  private static String signed(String id, int seconds) {
    return SIGNER.sign(SessionCookie.NAME, id + "." + (Instant.now().getEpochSecond() + seconds));
  }

  private static MockHttpServletRequest withCookie(String path, String address, String value) {
    var request = request(path, address);
    request.setCookies(new Cookie(SessionCookie.NAME, value));
    return request;
  }

  private static MockHttpServletRequest request(String path, String forwardedFor) {
    var request = new MockHttpServletRequest("GET", path);
    request.addHeader("X-Forwarded-For", forwardedFor);
    return request;
  }

  private static RateLimitKeys keys(boolean trustLastHop) {
    var properties =
        new ListenProperties("test", "", null, null, new Proxy(trustLastHop), null);
    return new RateLimitKeys(
        new Endpoints(false, "", SignInPropertiesTest.none()),
        new ClientAddress(properties),
        new SessionCookie(SIGNER, SIGN_IN));
  }
}
