package com.raioviajante.listen.platform.security;

import java.time.Duration;
import java.util.List;
import java.util.stream.Stream;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Who the owner is and how they sign in, documented in application.yml. With none of the first five
 * the sign-in is closed; with only some, the API does not start.
 *
 * @param origin the web app's, where GitHub sends the browser back
 * @param ownerId the owner's number on GitHub, which never changes; a login can
 * @param sessionKey signs the cookies: the current key and, while it is being replaced, the
 *     previous one after a comma
 * @param idle a session unused for this long ends
 * @param absolute a session this old ends, used or not
 */
@ConfigurationProperties("listen.sign-in")
record SignInProperties(
    String origin,
    String ownerId,
    String clientId,
    String clientSecret,
    String sessionKey,
    Duration idle,
    Duration absolute,
    GitHub github) {

  /**
   * @param timeout how long to wait for each of its two answers
   */
  record GitHub(String authorizeUri, String tokenUri, String userUri, Duration timeout) {}

  private static final int SHORTEST_KEY = 32;

  SignInProperties {
    // A secret stored with a line break at the end would not work as one.
    origin = origin.strip();
    ownerId = ownerId.strip();
    clientId = clientId.strip();
    clientSecret = clientSecret.strip();
    sessionKey = sessionKey.strip();

    var set =
        Stream.of(origin, ownerId, clientId, clientSecret, sessionKey)
            .filter(value -> !value.isEmpty())
            .count();
    // The messages name the variables and never their values.
    if (set != 0 && set != 5) {
      throw new IllegalArgumentException(
          "LISTEN_ORIGIN, LISTEN_OWNER_ID, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET and"
              + " LISTEN_SESSION_KEY go together: set all or none");
    }
    if (set == 5) {
      if (!origin.matches("https?://[^/\\s]+")) {
        throw new IllegalArgumentException("LISTEN_ORIGIN is a scheme and a host, without a path");
      }
      if (!ownerId.matches("[1-9]\\d*")) {
        throw new IllegalArgumentException("LISTEN_OWNER_ID is the account's number, not its login");
      }
      if (keys(sessionKey).stream().anyMatch(key -> key.length() < SHORTEST_KEY)) {
        throw new IllegalArgumentException(
            "each key in LISTEN_SESSION_KEY has at least " + SHORTEST_KEY + " characters");
      }
    }
  }

  boolean enabled() {
    return !ownerId.isEmpty();
  }

  /** The key that signs, then any that is still accepted. */
  List<String> keys() {
    return keys(sessionKey);
  }

  private static List<String> keys(String value) {
    return value.isEmpty() ? List.of() : Stream.of(value.split(",", -1)).map(String::strip).toList();
  }

  /** Without the secrets. */
  @Override
  public String toString() {
    return "SignInProperties[enabled=" + enabled() + "]";
  }
}
