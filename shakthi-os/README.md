# Shakthi OS (local backend skeleton)

Minimal, localhost-bound Express + SQLite backend.

## Quickstart
```bash
cd /root/clawd/shakthi-os
cp .env.example .env
npm i
npm run dev
```

Server binds to `127.0.0.1` by default.

## Auth
Very basic HTTP Basic auth for local usage. Set `BASIC_AUTH_USER` and `BASIC_AUTH_PASS` in `.env`.
If either is blank, auth is disabled.

## API
- Health: `GET /healthz`
- Today: `GET /api/today`
- Inbox: `GET /api/inbox`
- People: `GET /api/people`
- Pipeline: `GET /api/pipeline`
- Review: `GET /api/review`

Each collection supports CRUD:
- `GET /api/<collection>`
- `POST /api/<collection>`
- `GET /api/<collection>/:id`
- `PATCH /api/<collection>/:id`
- `DELETE /api/<collection>/:id`

Collections:
- inbox
- people
- pipeline
- review

Today is derived:
- `GET /api/today` returns `inbox` items due today (or overdue) with status `open`.

