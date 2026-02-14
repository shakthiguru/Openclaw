import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import { loadEnv } from './lib/env.js';
import { basicAuth } from './lib/auth.js';
import { collectionsRouter } from './routes/collections.js';
import { whatsappRouter } from './routes/whatsapp.js';
import { getDb } from './db.js';

loadEnv();

const app = express();
app.disable('x-powered-by');

app.use(helmet({ contentSecurityPolicy: false }));
app.use(morgan('dev'));

// Auth first (after morgan so 401s are logged)
app.use(basicAuth);

app.get('/healthz', (req, res) => {
  // touch db to ensure migrations are applied
  getDb();
  res.json({ status: 'ok' });
});

// --- Minimal UI (MVP) ---
function page(title, bodyHtml) {
  return `<!doctype html>
  <html lang="en">
  <head>
    <meta charset="utf-8"/>
    <meta name="viewport" content="width=device-width,initial-scale=1"/>
    <title>${title}</title>
    <style>
      :root{--bg:#0b1220;--card:#121a2b;--muted:#9aa7bd;--text:#e8eefc;--accent:#6aa6ff;}
      body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:var(--bg);color:var(--text)}
      header{padding:16px 18px;border-bottom:1px solid rgba(255,255,255,.08)}
      h1{margin:0;font-size:18px}
      main{padding:18px;max-width:920px;margin:0 auto}
      .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
      .card{background:var(--card);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:14px}
      .k{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.08em}
      .v{font-size:26px;margin-top:6px}
      a{color:var(--accent);text-decoration:none}
      .nav{margin-top:14px;display:flex;flex-wrap:wrap;gap:12px}
      .pill{display:inline-block;padding:8px 10px;border:1px solid rgba(255,255,255,.12);border-radius:999px;background:rgba(255,255,255,.03)}
      .small{color:var(--muted);font-size:13px;line-height:1.4}
      code{background:rgba(255,255,255,.06);padding:2px 6px;border-radius:6px}
      input,textarea,button{font:inherit}
      textarea{width:100%;min-height:120px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.03);color:var(--text);padding:10px}
      button{margin-top:10px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(106,166,255,.18);color:var(--text);padding:10px 12px;cursor:pointer}
      button:hover{background:rgba(106,166,255,.25)}
    </style>
  </head>
  <body>
    <header><h1>${title}</h1></header>
    <main>${bodyHtml}</main>
  </body>
  </html>`;
}

app.get('/', (req, res) => {
  const db = getDb();
  const counts = {
    inboxOpen: db.prepare("SELECT COUNT(*) c FROM inbox WHERE status='open'").get().c,
    tasksOpen: db.prepare("SELECT COUNT(*) c FROM tasks WHERE status!='done'").get().c,
    dealsOpen: db.prepare("SELECT COUNT(*) c FROM deals WHERE status='open'").get().c,
    people: db.prepare("SELECT COUNT(*) c FROM people").get().c,
  };

  const body = `
    <div class="grid">
      <div class="card"><div class="k">Inbox (open)</div><div class="v">${counts.inboxOpen}</div></div>
      <div class="card"><div class="k">Tasks (not done)</div><div class="v">${counts.tasksOpen}</div></div>
      <div class="card"><div class="k">Pipeline deals (open)</div><div class="v">${counts.dealsOpen}</div></div>
      <div class="card"><div class="k">People</div><div class="v">${counts.people}</div></div>
    </div>

    <div class="nav">
      <a class="pill" href="/capture-form">Capture</a>
      <a class="pill" href="/api/inbox">Inbox API</a>
      <a class="pill" href="/api/people">People API</a>
      <a class="pill" href="/api/pipeline">Pipeline API</a>
      <a class="pill" href="/api/review">Review API</a>
      <a class="pill" href="/healthz">Health</a>
    </div>

    <p class="small" style="margin-top:14px">
      MVP note: This is a minimal dashboard. Next iteration will add proper list views + triage UI.
    </p>
  `;

  res.type('html').send(page('Shakthi OS — Dashboard', body));
});

app.get('/capture-form', (req, res) => {
  const body = `
    <p class="small">Paste any message (WhatsApp/idea/task). I’ll store it in Inbox.</p>
    <form method="post" action="/capture">
      <textarea name="text" placeholder="Paste here..."></textarea>
      <button type="submit">Capture</button>
    </form>
    <p class="small">Tip: After capture, open <a href="/api/inbox">/api/inbox</a> to see it.</p>
  `;
  res.type('html').send(page('Shakthi OS — Capture', body));
});

app.post('/capture', express.urlencoded({ extended: false, limit: '2mb' }));

app.use('/', whatsappRouter());
app.use('/api', collectionsRouter());

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.BIND_HOST || '127.0.0.1';

app.listen(PORT, HOST, () => {
  console.log(`shakthi-os listening on http://${HOST}:${PORT}`);
});
