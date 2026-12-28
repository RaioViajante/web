package com.raioviajante.listen.platform;

import jakarta.servlet.http.HttpServletRequest;
import java.util.UUID;
import java.util.regex.Pattern;

/** The id that ties a response to its log line. */
public final class RequestIds {

  public static final String HEADER = "X-Request-Id";

  private static final String ATTRIBUTE = RequestIds.class.getName();

  /** Letters, digits, dots, dashes and underscores: nothing that could forge a log line. */
  private static final Pattern WELL_FORMED = Pattern.compile("[A-Za-z0-9._-]{8,64}");

  private RequestIds() {}

  /** The caller's id when it is well formed, or a new one; the same for the whole request. */
  public static String of(HttpServletRequest request) {
    if (request.getAttribute(ATTRIBUTE) instanceof String known) {
      return known;
    }
    var received = request.getHeader(HEADER);
    var id =
        received != null && WELL_FORMED.matcher(received).matches()
            ? received
            : UUID.randomUUID().toString();
    request.setAttribute(ATTRIBUTE, id);
    return id;
  }
}
