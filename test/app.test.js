const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../app');

async function withServer(fn) {
  const server = createApp().listen(0);
  try { await fn(`http://127.0.0.1:${server.address().port}`); } finally { server.close(); }
}

test('health check returns ok', () => withServer(async (url) => {
  const r = await fetch(`${url}/healthz`);
  assert.strictEqual(r.status, 200);
  assert.strictEqual((await r.json()).status, 'ok');
}));

test('a vote is counted', () => withServer(async (url) => {
  await fetch(`${url}/vote`, { method: 'POST', body: new URLSearchParams({ option: 'cats' }), redirect: 'manual' });
  assert.deepStrictEqual(await (await fetch(`${url}/api/votes`)).json(), { cats: 1, dogs: 0 });
}));

test('invalid vote is rejected', () => withServer(async (url) => {
  const r = await fetch(`${url}/vote`, { method: 'POST', body: new URLSearchParams({ option: 'fish' }) });
  assert.strictEqual(r.status, 400);
}));

test('metrics are exposed', () => withServer(async (url) => {
  assert.match(await (await fetch(`${url}/metrics`)).text(), /http_requests_total/);
}));
