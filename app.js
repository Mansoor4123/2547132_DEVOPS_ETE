const express = require('express');
const client = require('prom-client');

const OPTIONS = ['cats', 'dogs'];

function memoryStore() {
  const votes = { cats: 0, dogs: 0 };
  return {
    name: 'memory',
    add: async (o) => { votes[o] += 1; },
    all: async () => ({ ...votes }),
  };
}

function createApp(store = memoryStore()) {
  const app = express();
  const title = process.env.APP_TITLE || 'Cats vs Dogs';
  const version = process.env.APP_VERSION || 'dev';

  const registry = new client.Registry();
  client.collectDefaultMetrics({ register: registry });
  const requests = new client.Counter({
    name: 'http_requests_total',
    help: 'HTTP requests served',
    labelNames: ['route', 'status'],
    registers: [registry],
  });

  app.use(express.urlencoded({ extended: false }));
  app.use((req, res, next) => {
    res.on('finish', () => requests.inc({ route: req.route ? req.route.path : 'other', status: res.statusCode }));
    next();
  });

  app.get('/', async (req, res, next) => {
    try {
      const v = await store.all();
      res.send(`<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:sans-serif;text-align:center;margin-top:60px}button{font-size:28px;padding:16px 40px;margin:10px;cursor:pointer}</style></head>
<body><h1>${title}</h1><p>Deployed automatically by CI-CD</p>
<form method="post" action="/vote"><button name="option" value="cats">Cats: ${v.cats}</button><button name="option" value="dogs">Dogs: ${v.dogs}</button></form>
<p>Version: <b>${version}</b></p><p>Served by: ${require('os').hostname()}</p>
<p>Storage: ${store.name} | DB credential: ${process.env.DB_PASSWORD ? 'loaded from environment' : 'not set'}</p></body></html>`);
    } catch (e) { next(e); }
  });

  app.post('/vote', async (req, res, next) => {
    try {
      if (!OPTIONS.includes(req.body.option)) return res.status(400).send('invalid option');
      await store.add(req.body.option);
      res.redirect('/');
    } catch (e) { next(e); }
  });

  app.get('/api/votes', async (req, res, next) => {
    try { res.json(await store.all()); } catch (e) { next(e); }
  });

  app.get('/healthz', (req, res) => res.json({ status: 'ok', version }));

  // Burns CPU for a short time, used to simulate high load.
  app.get('/load', (req, res) => {
    const end = Date.now() + Math.min(Number(req.query.ms) || 200, 2000);
    while (Date.now() < end) Math.sqrt(Math.random());
    res.send('done');
  });

  app.get('/metrics', async (req, res) => {
    res.set('Content-Type', registry.contentType);
    res.send(await registry.metrics());
  });

  return app;
}

module.exports = { createApp, memoryStore };
