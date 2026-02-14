import crypto from 'node:crypto';
import { authEnabled, config } from '../config.js';

function timingSafeEqualStr(a, b) {
  const aBuf = Buffer.from(String(a));
  const bBuf = Buffer.from(String(b));
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function basicAuth(req, res, next) {
  if (!authEnabled) return next();

  const header = req.headers.authorization || '';
  if (!header.startsWith('Basic ')) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Shakthi OS"');
    return res.status(401).json({ error: 'auth_required' });
  }

  let user = '';
  let pass = '';
  try {
    const decoded = Buffer.from(header.slice('Basic '.length), 'base64').toString('utf8');
    const idx = decoded.indexOf(':');
    if (idx === -1) throw new Error('bad');
    user = decoded.slice(0, idx);
    pass = decoded.slice(idx + 1);
  } catch {
    res.setHeader('WWW-Authenticate', 'Basic realm="Shakthi OS"');
    return res.status(401).json({ error: 'invalid_auth' });
  }

  const ok = timingSafeEqualStr(user, config.basicAuthUser) && timingSafeEqualStr(pass, config.basicAuthPass);
  if (!ok) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Shakthi OS"');
    return res.status(401).json({ error: 'invalid_auth' });
  }

  return next();
}
