import crypto from 'node:crypto';

function timingSafeEqual(a, b) {
  const ba = Buffer.from(a || '', 'utf8');
  const bb = Buffer.from(b || '', 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function basicAuth(req, res, next) {
  const user = process.env.BASIC_AUTH_USER || '';
  const pass = process.env.BASIC_AUTH_PASS || '';
  // If either blank, auth disabled (local dev)
  if (!user || !pass) return next();

  const hdr = req.headers.authorization || '';
  const [scheme, encoded] = hdr.split(' ');
  if (scheme !== 'Basic' || !encoded) {
    res.set('WWW-Authenticate', 'Basic realm="shakthi-os"');
    return res.status(401).json({ status: 'error', error: 'auth_required' });
  }

  const decoded = Buffer.from(encoded, 'base64').toString('utf8');
  const idx = decoded.indexOf(':');
  const u = idx === -1 ? decoded : decoded.slice(0, idx);
  const p = idx === -1 ? '' : decoded.slice(idx + 1);

  if (!timingSafeEqual(u, user) || !timingSafeEqual(p, pass)) {
    res.set('WWW-Authenticate', 'Basic realm="shakthi-os"');
    return res.status(401).json({ status: 'error', error: 'auth_invalid' });
  }

  return next();
}
