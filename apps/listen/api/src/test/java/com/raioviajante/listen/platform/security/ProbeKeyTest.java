package com.raioviajante.listen.platform.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class ProbeKeyTest {

  @Test
  void withoutAConfiguredKeyNothingMatches() {
    assertThat(new ProbeKey("").matches(new MockHttpServletRequest())).isFalse();
    assertThat(new ProbeKey("").matches(carrying(""))).isFalse();
    assertThat(new ProbeKey("").matches(carrying("anything"))).isFalse();
    assertThat(new ProbeKey("\n").matches(carrying(""))).isFalse();
  }

  @Test
  void onlyTheExactKeyMatches() {
    var key = new ProbeKey("a key");

    assertThat(key.matches(carrying("a key"))).isTrue();
    assertThat(key.matches(carrying("A key"))).isFalse();
    assertThat(key.matches(carrying("a ke"))).isFalse();
    assertThat(key.matches(new MockHttpServletRequest())).isFalse();
  }

  @Test
  void aLineBreakAfterTheStoredKeyDoesNotMatter() {
    assertThat(new ProbeKey("a key\n").matches(carrying("a key"))).isTrue();
  }

  private static MockHttpServletRequest carrying(String value) {
    var request = new MockHttpServletRequest();
    request.addHeader(ProbeKey.HEADER, value);
    return request;
  }
}
