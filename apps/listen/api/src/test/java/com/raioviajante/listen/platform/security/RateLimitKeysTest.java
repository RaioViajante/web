package com.raioviajante.listen.platform.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.raioviajante.listen.platform.ListenProperties;
import com.raioviajante.listen.platform.ListenProperties.Proxy;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;

class RateLimitKeysTest {

  private final RateLimitKeys keys = keys(true);

  @Test
  void aPersonHasOneAllowanceWhateverTheAddress() {
    var owner = new TestingAuthenticationToken("owner", null, "ROLE_OWNER");

    assertThat(keys.resolve(request("/api/health", "203.0.113.7"), owner)).contains("user:owner");
    assertThat(keys.resolve(request("/api/texts", "203.0.113.8"), owner)).contains("user:owner");
  }

  @Test
  void anOpenEndpointCountsByAddress() {
    var anonymous =
        new AnonymousAuthenticationToken(
            "key", "anonymousUser", AuthorityUtils.createAuthorityList("ROLE_ANONYMOUS"));

    assertThat(keys.resolve(request("/api/health", "203.0.113.7"), anonymous))
        .contains("ip:203.0.113.7");
    assertThat(keys.resolve(request("/api/health", "203.0.113.7"), null))
        .contains("ip:203.0.113.7");
  }

  @Test
  void aRefusedRequestSpendsNothing() {
    assertThat(keys.resolve(request("/api/texts", "203.0.113.7"), null)).isEmpty();
  }

  @Test
  void onlyTheLastHopIsBelieved() {
    var forged = request("/api/health", "198.51.100.1, 203.0.113.7");
    assertThat(keys.resolve(forged, null)).contains("ip:203.0.113.7");

    var repeated = request("/api/health", "198.51.100.1");
    repeated.addHeader("X-Forwarded-For", "198.51.100.2, 203.0.113.7");
    assertThat(keys.resolve(repeated, null)).contains("ip:203.0.113.7");

    assertThat(keys.resolve(request("/api/health", "not an address"), null))
        .contains("ip:127.0.0.1");
  }

  @Test
  void anIpv6NetworkIsOneCaller() {
    var one = keys.resolve(request("/api/health", "2001:db8:0:1::7"), null);

    assertThat(keys.resolve(request("/api/health", "2001:db8:0:1:ffff::8"), null)).isEqualTo(one);
    assertThat(keys.resolve(request("/api/health", "2001:db8:0:2::7"), null)).isNotEqualTo(one);
  }

  @Test
  void withoutAPlatformInFrontTheHeaderIsIgnored() {
    assertThat(keys(false).resolve(request("/api/health", "203.0.113.7"), null))
        .contains("ip:127.0.0.1");
  }

  private static MockHttpServletRequest request(String path, String forwardedFor) {
    var request = new MockHttpServletRequest("GET", path);
    request.addHeader("X-Forwarded-For", forwardedFor);
    return request;
  }

  private static RateLimitKeys keys(boolean trustLastHop) {
    var properties =
        new ListenProperties("test", "", null, null, new Proxy(trustLastHop), null);
    return new RateLimitKeys(new OpenEndpoints(false, ""), new ClientAddress(properties));
  }
}
