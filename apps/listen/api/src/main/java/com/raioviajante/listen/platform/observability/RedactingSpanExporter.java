package com.raioviajante.listen.platform.observability;

import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.sdk.common.CompletableResultCode;
import io.opentelemetry.sdk.trace.data.DelegatingSpanData;
import io.opentelemetry.sdk.trace.data.EventData;
import io.opentelemetry.sdk.trace.data.SpanData;
import io.opentelemetry.sdk.trace.data.StatusData;
import io.opentelemetry.sdk.trace.export.SpanExporter;
import java.util.Collection;
import java.util.List;

/**
 * Takes exception messages out of a span before it leaves. Tracing records them twice, in the
 * span's status and in an event, and either can quote what the owner typed.
 */
record RedactingSpanExporter(SpanExporter exporter) implements SpanExporter {

  private static final AttributeKey<String> TYPE = AttributeKey.stringKey("exception.type");

  @Override
  public CompletableResultCode export(Collection<SpanData> spans) {
    return exporter.export(spans.stream().<SpanData>map(Redacted::new).toList());
  }

  @Override
  public CompletableResultCode flush() {
    return exporter.flush();
  }

  @Override
  public CompletableResultCode shutdown() {
    return exporter.shutdown();
  }

  private static final class Redacted extends DelegatingSpanData {

    private Redacted(SpanData span) {
      super(span);
    }

    @Override
    public StatusData getStatus() {
      return StatusData.create(super.getStatus().getStatusCode(), "");
    }

    @Override
    public List<EventData> getEvents() {
      return super.getEvents().stream().map(Redacted::withoutMessage).toList();
    }

    private static EventData withoutMessage(EventData event) {
      var type = event.getAttributes().get(TYPE);
      return EventData.create(
          event.getEpochNanos(),
          event.getName(),
          type == null ? Attributes.empty() : Attributes.of(TYPE, type));
    }
  }
}
