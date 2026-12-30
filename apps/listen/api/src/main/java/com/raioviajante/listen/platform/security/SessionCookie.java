package com.raioviajante.listen.platform.security;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.stereotype.Component;

/**
 * The session's id and the day it ends at the latest, signed. An id that we did not sign, or whose
 * day has passed, goes no further than here, so it costs no query.
 */
@Component
class SessionCookie implements CookieSerializer {

  static final String NAME = "__Host-listen_session";

  private static final Logger log = LoggerFactory.getLogger(SessionCookie.class);
  private static final long QUIET = Duration.ofMinutes(1).toNanos();

  private final CookieSigner signer;
  private final Duration age;
  private final AtomicLong lastLine = new AtomicLong(System.nanoTime() - QUIET);

  SessionCookie(CookieSigner signer, SignInProperties properties) {
    this.signer = signer;
    this.age = properties.absolute();
  }

  @Override
  public List<String> readCookieValues(HttpServletRequest request) {
    var received = Cookies.read(request, NAME);
    var signed =
        received.stream().flatMap(value -> signer.open(NAME, value).stream()).distinct().toList();
    if (signed.isEmpty() && !received.isEmpty()) {
      rejected();
    }
    return signed.stream()
        .map(value -> value.split("\\."))
        .filter(parts -> parts.length == 2)
        .filter(parts -> Instant.now().getEpochSecond() < Long.parseLong(parts[1]))
        .map(parts -> parts[0])
        .toList();
  }

  @Override
  public void writeCookieValue(CookieValue cookie) {
    var id = cookie.getCookieValue();
    if (id.isEmpty()) {
      Cookies.remove(cookie.getResponse(), NAME);
    } else {
      var value = id + "." + Instant.now().plus(age).getEpochSecond();
      Cookies.write(cookie.getResponse(), NAME, signer.sign(NAME, value), age);
    }
  }

  /** At most a line a minute: anyone can send these, as many as they like. */
  private void rejected() {
    var now = System.nanoTime();
    var last = lastLine.get();
    if (now - last >= QUIET && lastLine.compareAndSet(last, now)) {
      log.atWarn()
          .addKeyValue("event", "auth_cookie_rejected")
          .log("a session cookie was not signed by this API");
    }
  }
}
