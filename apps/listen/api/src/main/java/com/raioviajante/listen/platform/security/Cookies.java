package com.raioviajante.listen.platform.security;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import java.util.List;
import java.util.stream.Stream;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;

/** Cookies that scripts cannot read and that no sibling subdomain can write ({@code __Host-}). */
final class Cookies {

  private Cookies() {}

  static List<String> read(HttpServletRequest request, String name) {
    var cookies = request.getCookies();
    return cookies == null
        ? List.of()
        : Stream.of(cookies)
            .filter(cookie -> cookie.getName().equals(name))
            .map(Cookie::getValue)
            .toList();
  }

  /** Lax, not Strict: the browser must send them when GitHub sends it back. */
  static void write(HttpServletResponse response, String name, String value, Duration age) {
    var cookie =
        ResponseCookie.from(name, value)
            .path("/")
            .secure(true)
            .httpOnly(true)
            .sameSite("Lax")
            .maxAge(age)
            .build();
    response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
  }

  static void remove(HttpServletResponse response, String name) {
    write(response, name, "", Duration.ZERO);
  }
}
