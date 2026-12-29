package com.raioviajante.listen.platform.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class SignInPropertiesTest {

  private static final String KEY = "0123456789abcdef0123456789abcdef";

  @Test
  void withNothingSetNobodyCanSignIn() {
    var none = properties("", "", "", "", "");

    assertThat(none.enabled()).isFalse();
    assertThat(none.keys()).isEmpty();
  }

  @Test
  void aSecretMayEndInALineBreakAndHoldThePreviousKey() {
    var all = properties("https://a.example", "7", "id", "secret\n", KEY + ", " + KEY + "2\n");

    assertThat(all.enabled()).isTrue();
    assertThat(all.clientSecret()).isEqualTo("secret");
    assertThat(all.keys()).containsExactly(KEY, KEY + "2");
  }

  @ParameterizedTest
  @CsvSource({
    "'', 7, id, a-secret, " + KEY,
    "https://a.example, '', id, a-secret, " + KEY,
    "https://a.example, 7, '', a-secret, " + KEY,
    "https://a.example, 7, id, '', " + KEY,
    "https://a.example, 7, id, a-secret, ''",
    "https://a.example/, 7, id, a-secret, " + KEY,
    "a.example, 7, id, a-secret, " + KEY,
    "https://a.example, mary, id, a-secret, " + KEY,
    "https://a.example, 07, id, a-secret, " + KEY,
    "https://a.example, 7, id, a-secret, a-short-key",
    "https://a.example, 7, id, a-secret, '" + KEY + ",'",
  })
  void aHalfFinishedConfigurationDoesNotStart(
      String origin, String ownerId, String clientId, String clientSecret, String key) {
    assertThatThrownBy(() -> properties(origin, ownerId, clientId, clientSecret, key))
        .isInstanceOf(IllegalArgumentException.class)
        .message()
        .doesNotContain("a-secret", KEY, "a-short-key");
  }

  @Test
  void printingItShowsNoSecret() {
    assertThat(properties("https://a.example", "7", "id", "a-secret", KEY))
        .asString()
        .isEqualTo("SignInProperties[enabled=true]");
  }

  static SignInProperties withKey(String key) {
    return properties("https://a.example", "7", "id", "secret", key);
  }

  static SignInProperties none() {
    return properties("", "", "", "", "");
  }

  private static SignInProperties properties(
      String origin, String ownerId, String clientId, String clientSecret, String key) {
    return new SignInProperties(
        origin, ownerId, clientId, clientSecret, key, Duration.ofDays(30), Duration.ofDays(90), null);
  }
}
