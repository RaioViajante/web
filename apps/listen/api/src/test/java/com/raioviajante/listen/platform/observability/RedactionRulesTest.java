package com.raioviajante.listen.platform.observability;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** The same cases as packages/observability, whose rules these repeat. */
class RedactionRulesTest {

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      value = {
        "GET https://example.com/a?token=1 failed | GET https://example.com/a?[redacted] failed",
        "no account for mary.s+x@example.co.uk    | no account for [email]",
        "no account for mary%40example.com        | no account for [email]",
        "connect 203.0.113.7:5432 refused         | connect [ip]:5432 refused",
        "connect to ::1 refused                   | connect to [ip] refused",
        "from 2001:db8:0:0:0:0:0:7                | from [ip]",
        "at 12:34:56 in java.lang.String          | at 12:34:56 in java.lang.String",
      })
  void removes(String text, String expected) {
    assertThat(Redaction.clean(text, 200)).isEqualTo(expected);
  }

  @ParameterizedTest
  @CsvSource("aaaaaaaaaa, aaaa")
  void cutsLongText(String text, String expected) {
    assertThat(Redaction.clean(text, 4)).isEqualTo(expected);
  }
}
