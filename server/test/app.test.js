import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

async function withServer(run) {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

test('GET /api/health returns ok', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, { ok: true, service: 'firstrun-demo-api' });
  });
});

test('POST /api/demo-request succeeds with valid headers and payload', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/demo-request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-firstrun-anon-id': 'anon_test_1',
        'x-firstrun-variant': 'prefilled',
        'x-firstrun-elapsed-ms': '1250',
      },
      body: JSON.stringify({ project: 'firstrun', action: 'ping' }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.status, 'pong');
    assert.deepEqual(body.echo, { project: 'firstrun', action: 'ping' });
  });
});

test('POST /api/demo-request rejects wrong payload fields', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/demo-request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: 'wrong', action: 'ping' }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.code, 'INVALID_PAYLOAD_FIELDS');
  });
});

test('POST /api/demo-request rejects missing application/json content-type', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/demo-request`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: '{"project":"firstrun","action":"ping"}',
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.code, 'MISSING_JSON_CONTENT_TYPE');
  });
});

test('POST /api/demo-request rejects malformed JSON cleanly', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/demo-request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"project": "firstrun",',
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.code, 'MALFORMED_JSON');
  });
});

test('GET /api/demo-request returns 405 Method Not Allowed', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/demo-request`);
    assert.equal(res.status, 405);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.code, 'METHOD_NOT_ALLOWED');
  });
});
