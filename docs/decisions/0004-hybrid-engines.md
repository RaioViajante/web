# 0004: server voices first, the device at 90% of a quota

accepted, 2026-12-28

## context

listen needs a natural Brazilian Portuguese voice with the time of each word, and translation into
Portuguese. Hosted services do both well, with a free allowance each month. Open models run in the
browser, offline and without a quota, but have to be downloaded and sound different.

## decision

- **Server by default:** Azure AI Speech for the voice; Azure Translator or DeepL for translation.
- **Device as the fallback:** Kokoro for the voice; Bergamot or OPUS-MT for translation.
- The engine setting is _automatic_ (default), _best quality_ (server only) or _on this device_.
- **The 90% rule.** The database counts the characters used per service and month. When a service
  reaches 90% of its quota, _automatic_ moves to the device, says so, and moves back on the 1st. It
  also uses the device when offline.
- Quotas are configuration, not constants.
- Audio made on the server is stored in R2 by text hash, voice and speed, so hearing or exporting it
  again spends nothing.
- The API enforces the quota and the rate limits, for the owner too: a bug in the page must not be
  able to spend the month.

The device engines are a choice to confirm with a comparison of size, delay, word timing and license
before they are built.

## alternatives

- **Server only:** simplest, but it stops at the end of a quota, or starts to cost, and never works
  offline.
- **Device only:** private and free, but with a large first download and slower phones.
- **Switching at 100%:** a text that was started could stop halfway, and requests in flight could go
  over the allowance.

## consequences

- Two engines to keep working behind one interface, with a voice that changes when it falls back.
- With the server engine, the text being read goes to the provider. The privacy page must say so.
- The last 10% of each allowance goes unused on purpose.
