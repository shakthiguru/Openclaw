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

app.use('/', whatsappRouter());
app.use('/api', collectionsRouter());

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.BIND_HOST || '127.0.0.1';

app.listen(PORT, HOST, () => {
  console.log(`shakthi-os listening on http://${HOST}:${PORT}`);
});
