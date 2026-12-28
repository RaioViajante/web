package com.raioviajante.listen.platform.security;

import com.raioviajante.listen.platform.ListenProperties;
import jakarta.servlet.http.HttpServletRequest;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.util.Collections;
import java.util.HexFormat;
import org.springframework.stereotype.Component;

/**
 * The address a request came from, for rate limits only: it is never logged or stored.
 *
 * <p>Anyone can call the Cloud Run address and send any {@code X-Forwarded-For}. Cloud Run appends
 * the address that connected to it, so only the last entry is a fact; for traffic through the
 * Vercel rewrite that is one of Vercel's addresses. Everything before it is a claim, and is ignored.
 */
@Component
class ClientAddress {

  private final boolean trustLastHop;

  ClientAddress(ListenProperties properties) {
    this.trustLastHop = properties.proxy().trustLastHop();
  }

  String of(HttpServletRequest request) {
    if (trustLastHop) {
      // The header can be sent more than once; the platform's entry ends the last one.
      var headers = Collections.list(request.getHeaders("X-Forwarded-For"));
      if (!headers.isEmpty()) {
        var last = headers.getLast();
        try {
          return network(InetAddress.ofLiteral(last.substring(last.lastIndexOf(',') + 1).strip()));
        } catch (IllegalArgumentException notAnAddress) {
          // Not from the platform, so it says nothing.
        }
      }
    }
    return request.getRemoteAddr();
  }

  /** One IPv6 customer usually has a whole /64, so that is what counts as one caller. */
  private static String network(InetAddress address) {
    return address instanceof Inet6Address
        ? HexFormat.ofDelimiter(":").formatHex(address.getAddress(), 0, 8) + "/64"
        : address.getHostAddress();
  }
}
