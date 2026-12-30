package com.raioviajante.listen.platform.security;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;

/**
 * Signs what the API puts in a cookie, so that a made-up one is refused by arithmetic alone, without
 * waking the database (docs/decisions/0001).
 */
@Component
class CookieSigner {

  private static final String ALGORITHM = "HmacSHA256";

  private final List<SecretKeySpec> keys;

  CookieSigner(SignInProperties properties) {
    this.keys =
        properties.keys().stream()
            .map(key -> new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), ALGORITHM))
            .toList();
  }

  /** The value and its signature, which holds only for a cookie of this name. */
  String sign(String cookie, String value) {
    return value + "." + signature(keys.getFirst(), cookie, value);
  }

  /** The value, if one of our keys signed it. */
  Optional<String> open(String cookie, String signed) {
    var dot = signed.lastIndexOf('.');
    if (dot < 1) {
      return Optional.empty();
    }
    var value = signed.substring(0, dot);
    var received = signed.substring(dot + 1).getBytes(StandardCharsets.UTF_8);
    return keys.stream()
            .map(key -> signature(key, cookie, value).getBytes(StandardCharsets.UTF_8))
            // isEqual takes the same time wherever the first difference is.
            .anyMatch(expected -> MessageDigest.isEqual(received, expected))
        ? Optional.of(value)
        : Optional.empty();
  }

  private static String signature(SecretKeySpec key, String cookie, String value) {
    try {
      var mac = Mac.getInstance(ALGORITHM);
      mac.init(key);
      var signature = mac.doFinal((cookie + "=" + value).getBytes(StandardCharsets.UTF_8));
      return Base64.getUrlEncoder().withoutPadding().encodeToString(signature);
    } catch (GeneralSecurityException error) {
      throw new IllegalStateException("every Java has " + ALGORITHM, error);
    }
  }
}
