import fs from 'node:fs';

// Tiny .env loader (no external dependency)
function loadDotEnv() {
  const path = new URL('../.env', import.meta.url);
  if (!fs.existsSync(path)) return;
  const raw = fs.readFileSync(path, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

loadDotEnv();

export const config = {
  port: parseInt(process.env.PORT || '8787', 10),
  bindHost: process.env.BIND_HOST || '127.0.0.1',
  dbPath: process.env.DB_PATH || './data/shakthi.sqlite',
  basicAuthUser: (process.env.BASIC_AUTH_USER || '').trim(),
  basicAuthPass: (process.env.BASIC_AUTH_PASS || '').trim()
};

export const authEnabled = !!(config.basicAuthUser && config.basicAuthPass);
