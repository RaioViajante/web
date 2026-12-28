package com.raioviajante.listen.platform.security;

import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.springframework.security.web.util.matcher.RequestMatcher;

/**
 * Matches a request that carries the deploy's key. Readiness wakes the database, which is billed
 * while awake, so only the deploy may ask for it. Without a configured key, nobody may.
 */
record ProbeKey(byte[] expected) implements RequestMatcher {

  static final String HEADER = "X-Listen-Probe";

  ProbeKey(String expected) {
    // A secret stored with a line break at the end would never match a header.
    this(expected.strip().getBytes(StandardCharsets.UTF_8));
  }

  @Override
  public boolean matches(HttpServletRequest request) {
    var received = request.getHeader(HEADER);
    // isEqual takes the same time wherever the first difference is.
    return expected.length > 0
        && received != null
        && MessageDigest.isEqual(received.getBytes(StandardCharsets.UTF_8), expected);
  }
}
