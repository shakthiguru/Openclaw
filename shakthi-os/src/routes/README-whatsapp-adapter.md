# WhatsApp adapter (MVP)

This backend includes a minimal WhatsApp adapter focused on **manual capture** so Shakthi OS can ingest messages immediately.

## Endpoint: `POST /capture`

Send a message payload (copied from WhatsApp or another source).

Example:
```bash
curl -u admin:change-me \
  -X POST http://127.0.0.1:8787/capture \
  -H 'content-type: application/json' \
  -d '{
    "source":"whatsapp",
    "chatId":"family-group",
    "messageId":"wamid.HBg...",
    "fromName":"Mom",
    "fromHandle":"+15551234567",
    "text":"Buy idli batter tomorrow 10am",
    "timestamp":"2026-02-14T04:00:00Z",
    "raw": {"note":"any extra metadata"}
  }'
```

Response:
- `deduped=false` and an `inbox` row when it was newly inserted
- `deduped=true` when the same message was already ingested

## Dedupe design

Table: `message_ingest`
- `dedupe_key` is `UNIQUE`
- Preferred dedupe: `source:messageId`
- Fallback dedupe: `source:hash:<content_hash>`

This keeps the API robust even when users do manual copy/paste without provider message ids.

## Classification flow (commandless)

A tiny heuristic classifier runs on the text and assigns:
- `kind`: `event | task | question | note`
- `confidence`: float
- `signals`: list of matched patterns

For MVP, captured messages go straight into `inbox` with `kind` set.

## Polling stub

`GET /wa/poll` exists as a no-op stub.

Later it can:
1. Fetch new WhatsApp messages from Clawdbot (or another connector)
2. For each message, call the same internal capture logic
3. Rely on `message_ingest.dedupe_key` to avoid duplicates
