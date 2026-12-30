package com.raioviajante.listen.platform.security;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Optional;
import org.springframework.stereotype.Component;

/**
 * Whose allowance a request spends.
 *
 * <ul>
 *   <li>On an open endpoint: the address, even with a session, which is not read. Everyone who
 *       comes through Vercel shares a few of them.
 *   <li>Anywhere else, with a session cookie that we signed: the session, whatever the address. This
 *       is before the session is looked for, so that a request over the limit costs no query.
 *   <li>Anywhere else, without one: nobody's. The request is refused before it does any work.
 * </ul>
 */
@Component
class RateLimitKeys {

  private final Endpoints endpoints;
  private final ClientAddress addresses;
  private final SessionCookie cookie;

  RateLimitKeys(Endpoints endpoints, ClientAddress addresses, SessionCookie cookie) {
    this.endpoints = endpoints;
    this.addresses = addresses;
    this.cookie = cookie;
  }

  Optional<String> resolve(HttpServletRequest request) {
    if (endpoints.open().matches(request)) {
      return Optional.of("ip:" + addresses.of(request));
    }
    return cookie.readCookieValues(request).stream().findFirst().map(id -> "session:" + id);
  }
}
