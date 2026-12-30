package com.raioviajante.listen.platform.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.stereotype.Component;

/**
 * The page reads this cookie and sends its value back in a header, which another site cannot. Only
 * {@code GET /api/me} hands it out, to the owner. Spring's own version also gives one to whoever is
 * refused for not having it.
 */
@Component
@ConditionalOnWebApplication
class CsrfCookie implements CsrfTokenRepository {

  /** {@code __Host-} makes browsers refuse the cookie from a sibling subdomain or over HTTP. */
  static final String NAME = "__Host-listen-csrf";

  static final String HEADER = "X-CSRF-Token";

  private final CookieCsrfTokenRepository cookie = CookieCsrfTokenRepository.withHttpOnlyFalse();

  CsrfCookie() {
    cookie.setCookieName(NAME);
    cookie.setHeaderName(HEADER);
    cookie.setCookieCustomizer(value -> value.path("/").secure(true).sameSite("Lax"));
  }

  @Override
  public CsrfToken generateToken(HttpServletRequest request) {
    return cookie.generateToken(request);
  }

  @Override
  public CsrfToken loadToken(HttpServletRequest request) {
    return cookie.loadToken(request);
  }

  @Override
  public void saveToken(
      CsrfToken token, HttpServletRequest request, HttpServletResponse response) {
    if (token == null || Endpoints.ME.matches(request)) {
      cookie.saveToken(token, request, response);
    }
  }
}
