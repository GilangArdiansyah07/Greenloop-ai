const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

process.env.GREENLOOP_DB_PATH = path.join(os.tmpdir(), `greenloop-test-${Date.now()}.json`);
process.env.GREENLOOP_SESSION_SECRET = 'test-secret-key-at-least-32-characters-long';

const { createServer } = require('../server');
const { signToken, verifyToken, hashPassword, verifyPassword } = require('../lib/auth');

let server;
let baseUrl;

test.before(async () => {
  server = createServer();
  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  if (fs.existsSync(process.env.GREENLOOP_DB_PATH)) {
    fs.unlinkSync(process.env.GREENLOOP_DB_PATH);
  }
});

test('auth helpers: password hashing & signed token verification', () => {
  const hash = hashPassword('secret123');
  assert.equal(verifyPassword('secret123', hash), true);
  assert.equal(verifyPassword('wrongpass', hash), false);

  const token = signToken({ id: 'u1', email: 'u1@greenloop.id' });
  const decoded = verifyToken(token);
  assert.equal(decoded.id, 'u1');
  assert.equal(verifyToken(`${token}tampered`), null);
});

test('GET /api/health & GET /api/dashboard', async () => {
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.status, 'ok');

  const dashRes = await fetch(`${baseUrl}/api/dashboard`);
  assert.equal(dashRes.status, 200);
  const dash = await dashRes.json();
  assert.equal(typeof dash.totalRecycledKg, 'number');
  assert.equal(dash.smartBinsOnline, 128);
});

test('auth flow: register, me, scan, marketplace, logout', async () => {
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Budi', email: 'budi@greenloop.id', password: 'password123' })
  });
  assert.equal(regRes.status, 201);
  const cookie = regRes.headers.get('set-cookie').split(';')[0];
  assert.ok(cookie.startsWith('greenloop_session='));

  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookie }
  });
  const me = await meRes.json();
  assert.equal(me.user.email, 'budi@greenloop.id');
  assert.equal(me.user.greenScore, 100);

  const scanRes = await fetch(`${baseUrl}/api/scan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ wasteType: 'Botol PET', weightKg: 2 })
  });
  assert.equal(scanRes.status, 201);
  const scanData = await scanRes.json();
  assert.equal(scanData.points, 50);

  const mktRes = await fetch(`${baseUrl}/api/marketplace`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ title: 'Kardus Bersih', category: 'Kertas', weightKg: 5, pricePerKg: 3000 })
  });
  assert.equal(mktRes.status, 201);

  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' });
  assert.equal(logoutRes.status, 200);
});

test('GET / serves index.html and Stitch pages', async () => {
  const res = await fetch(`${baseUrl}/`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes('GreenLoop AI'));

  const pageRes = await fetch(`${baseUrl}/pages/greenloop_ai_beranda_apk.html`);
  assert.equal(pageRes.status, 200);
});
