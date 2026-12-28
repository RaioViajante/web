package com.raioviajante.listen.platform.observability;

import io.sentry.Hint;
import io.sentry.SentryEvent;
import io.sentry.SentryOptions;
import io.sentry.protocol.SentryException;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Builds the event Sentry receives from a list of what may leave: the classes and stack frames of
 * the exception, the release and the request id. Whatever else the SDK collected (request, headers,
 * user, breadcrumbs, exception messages) is not copied.
 */
@Component
class SentryScrubber implements SentryOptions.BeforeSendCallback {

  @Override
  public SentryEvent execute(SentryEvent event, Hint hint) {
    hint.clear();
    var clean = new SentryEvent(event.getTimestamp());
    clean.setEventId(event.getEventId());
    clean.setLevel(event.getLevel());
    clean.setPlatform(event.getPlatform());
    clean.setSdk(event.getSdk());
    clean.setRelease(event.getRelease());
    clean.setEnvironment(event.getEnvironment());
    var requestId = event.getTag(RequestLogFilter.MDC_KEY);
    if (requestId != null) {
      clean.setTag(RequestLogFilter.MDC_KEY, requestId);
    }
    var exceptions = event.getExceptions();
    clean.setExceptions(
        exceptions == null
            ? List.of()
            : exceptions.stream().map(SentryScrubber::withoutMessage).toList());
    return clean;
  }

  private static SentryException withoutMessage(SentryException exception) {
    var clean = new SentryException();
    clean.setType(exception.getType());
    clean.setModule(exception.getModule());
    clean.setStacktrace(exception.getStacktrace());
    return clean;
  }
}
