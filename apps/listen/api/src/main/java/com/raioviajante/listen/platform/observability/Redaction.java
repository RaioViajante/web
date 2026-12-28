package com.raioviajante.listen.platform.observability;

import java.util.regex.Pattern;

/**
 * Removes query strings, e-mail addresses and IP addresses from a string, with the same rules as
 * packages/observability. It cannot recognize free text: never pass any to a log.
 */
final class Redaction {

  private static final Pattern QUERY = Pattern.compile("\\?\\S+");
  private static final Pattern EMAIL =
      Pattern.compile("(?i)[\\w.%+-]+(?:@|%40)(?:[\\w-]+\\.)+[a-z]{2,}");
  private static final Pattern IPV4 = Pattern.compile("\\b\\d{1,3}(?:\\.\\d{1,3}){3}\\b");
  private static final Pattern IPV6 =
      Pattern.compile(
          "(?i)(?<![\\w:])(?:(?:[\\da-f]{1,4}:){7}[\\da-f]{1,4}"
              + "|(?:[\\da-f]{1,4}(?::[\\da-f]{1,4}){0,6})?::(?:[\\da-f]{1,4}(?::[\\da-f]{1,4}){0,6})?)"
              + "(?![\\w:])");

  private Redaction() {}

  static String clean(String text, int limit) {
    var clean = truncate(text, limit * 2);
    clean = QUERY.matcher(clean).replaceAll("?[redacted]");
    clean = EMAIL.matcher(clean).replaceAll("[email]");
    clean = IPV4.matcher(clean).replaceAll("[ip]");
    clean = IPV6.matcher(clean).replaceAll("[ip]");
    return truncate(clean, limit);
  }

  private static String truncate(String text, int limit) {
    return text.length() <= limit ? text : text.substring(0, limit);
  }
}
