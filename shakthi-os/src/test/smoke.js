import { spawn } from 'node:child_process';

const PORT = 8787;
const HOST = '127.0.0.1';

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const env = { ...process.env, PORT: String(PORT), BIND_HOST: HOST, BASIC_AUTH_USER: '', BASIC_AUTH_PASS: '' };
  const child = spawn(process.execPath, ['src/server.js'], { cwd: new URL('../../', import.meta.url).pathname, env, stdio: 'inherit' });

  try {
    await wait(400);
    const health = await fetch(`http://${HOST}:${PORT}/healthz`).then((r) => r.json());
    if (health.status !== 'ok') throw new Error('healthz failed');

    const cap = await fetch(`http://${HOST}:${PORT}/capture`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'Buy milk tomorrow 10am', fromName: 'Test' }),
    }).then((r) => r.json());

    if (cap.status !== 'ok') throw new Error('capture failed');
    console.log('SMOKE_OK');
  } finally {
    child.kill('SIGTERM');
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
