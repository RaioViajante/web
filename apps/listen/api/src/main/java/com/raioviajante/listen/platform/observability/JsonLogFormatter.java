package com.raioviajante.listen.platform.observability;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.classic.spi.IThrowableProxy;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.boot.json.JsonWriter;
import org.springframework.boot.logging.structured.StructuredLogFormatter;
import org.springframework.core.env.Environment;

/**
 * One JSON line per event, with the fields of docs/observability.md and no others.
 *
 * <p>Our own messages are constants. A library's are not: Spring quotes the body it could not parse,
 * PostgreSQL the row it refused. So while a request is being served, a library's message and any
 * exception's message are left out, and only their class names are kept. The same goes for Tomcat at
 * any time, because it quotes request lines and cookies before our first filter runs. Anywhere else,
 * at startup for example, there is no visitor to protect and the messages explain a failure.
 */
public class JsonLogFormatter implements StructuredLogFormatter<ILoggingEvent> {

  private static final String OURS = "com.raioviajante.listen.";
  private static final String TOMCAT = "org.apache.";
  private static final Set<String> FIELDS = Set.of("event", "route", "status", "duration_ms");
  private static final JsonWriter<Map<String, Object>> JSON = JsonWriter.standard();

  private final String env;
  private final String release;

  public JsonLogFormatter(Environment environment) {
    this.env = environment.getProperty("listen.env", "development");
    this.release = environment.getProperty("listen.release", "");
  }

  @Override
  public String format(ILoggingEvent event) {
    var ours = event.getLoggerName().startsWith(OURS);
    var requestId = event.getMDCPropertyMap().get(RequestLogFilter.MDC_KEY);
    var traceId = event.getMDCPropertyMap().get("traceId");
    var mayQuoteRequest = requestId != null || event.getLoggerName().startsWith(TOMCAT);
    var values = ours ? values(event) : Map.<String, Object>of();
    var error = event.getThrowableProxy();

    var line = new LinkedHashMap<String, Object>();
    line.put("app", "listen-api");
    line.put("env", env);
    if (release.matches("[0-9a-f]{7,40}")) {
      line.put("release", release);
    }
    line.put("level", level(event));
    line.put("severity", severity(event));
    line.put("event", values.getOrDefault("event", ours ? "app_log" : "library_log"));
    line.put("msg", message(event, ours, mayQuoteRequest));
    for (var field : List.of("route", "status", "duration_ms")) {
      if (values.containsKey(field)) {
        line.put(field, values.get(field));
      }
    }
    if (error != null) {
      line.put("error", describe(error, mayQuoteRequest));
    }
    if (requestId != null) {
      line.put("request_id", requestId);
    }
    if (traceId != null) {
      line.put("trace_id", traceId);
    }
    return JSON.writeToString(line) + "\n";
  }

  private static Map<String, Object> values(ILoggingEvent event) {
    var values = new LinkedHashMap<String, Object>();
    var pairs = event.getKeyValuePairs();
    if (pairs != null) {
      for (var pair : pairs) {
        if (FIELDS.contains(pair.key) && pair.value != null) {
          values.put(
              pair.key,
              pair.value instanceof Number number
                  ? number
                  : Redaction.clean(pair.value.toString(), 200));
        }
      }
    }
    return values;
  }

  private static String message(ILoggingEvent event, boolean ours, boolean mayQuoteRequest) {
    if (ours) {
      return Redaction.clean(event.getFormattedMessage(), 500);
    }
    return mayQuoteRequest
        ? event.getLoggerName() + " logged a message that may quote a request"
        : Redaction.clean(event.getLoggerName() + ": " + event.getFormattedMessage(), 500);
  }

  private Map<String, Object> describe(IThrowableProxy error, boolean mayQuoteRequest) {
    var described = new LinkedHashMap<String, Object>();
    described.put("name", error.getClassName());
    var causes = new ArrayList<String>();
    for (var cause = error.getCause(); cause != null && causes.size() < 5; cause = cause.getCause()) {
      causes.add(cause.getClassName());
    }
    if (!mayQuoteRequest && error.getMessage() != null) {
      described.put("message", Redaction.clean(error.getMessage(), 500));
    } else if (!causes.isEmpty()) {
      described.put("message", "caused by " + String.join(", ", causes));
    }
    if (!"production".equals(env)) {
      described.put("stack", stack(error));
    }
    return described;
  }

  /** The frames only: a printed stack trace repeats the messages. */
  private static String stack(IThrowableProxy error) {
    var text = new StringBuilder();
    for (var cause = error; cause != null && text.length() < 4000; cause = cause.getCause()) {
      text.append(cause.getClassName()).append('\n');
      for (var frame : cause.getStackTraceElementProxyArray()) {
        text.append("  ").append(frame.getSTEAsString()).append('\n');
      }
    }
    return text.length() <= 4000 ? text.toString() : text.substring(0, 4000);
  }

  private static String level(ILoggingEvent event) {
    if (event.getLevel().isGreaterOrEqual(Level.ERROR)) {
      return "error";
    }
    return event.getLevel().isGreaterOrEqual(Level.WARN) ? "warn" : "info";
  }

  /** The name Google Cloud Logging gives the same level. */
  private static String severity(ILoggingEvent event) {
    return switch (level(event)) {
      case "error" -> "ERROR";
      case "warn" -> "WARNING";
      default -> "INFO";
    };
  }
}
