const crypto = require('crypto');
const { readDb, writeDb } = require('../lib/db');
const { getSessionUser } = require('../lib/auth');
const { sendJson, readJsonBody } = require('../lib/http');

const loginHandler = require('./auth/login');
const registerHandler = require('./auth/register');
const logoutHandler = require('./auth/logout');
const meHandler = require('./auth/me');

function normalizeApiPath(url = '') {
  const clean = url.split('?')[0];
  return clean.replace(/^\/api\/?/, '').replace(/\/+$/, '');
}

module.exports = async function handler(req, res) {
  const route = normalizeApiPath(req.url);
  const method = req.method || 'GET';

  if (route === 'auth/login') return loginHandler(req, res);
  if (route === 'auth/register') return registerHandler(req, res);
  if (route === 'auth/logout') return logoutHandler(req, res);
  if (route === 'auth/me') return meHandler(req, res);

  if (route === 'health' && method === 'GET') {
    return sendJson(res, 200, { status: 'ok', service: 'greenloop-api' });
  }

  const db = readDb();

  if (route === 'dashboard' && method === 'GET') {
    const totalRecycledKg = db.users.reduce((sum, u) => sum + (u.recycledKg || 0), 0);
    const totalCo2SavedKg = db.users.reduce((sum, u) => sum + (u.co2SavedKg || 0), 0);
    return sendJson(res, 200, {
      totalRecycledKg: Number(totalRecycledKg.toFixed(1)),
      totalCo2SavedKg: Number(totalCo2SavedKg.toFixed(1)),
      activeUsers: db.users.length,
      marketplaceListings: db.marketplace.length,
      smartBinsOnline: 128
    });
  }

  if (route === 'greenscore' && method === 'GET') {
    const session = getSessionUser(req);
    const currentUser = session ? db.users.find((u) => u.id === session.id) : db.users[0];
    const leaderboard = [...db.users]
      .sort((a, b) => b.greenScore - a.greenScore)
      .slice(0, 10)
      .map((u) => ({ id: u.id, name: u.name, greenScore: u.greenScore, level: u.level }));

    return sendJson(res, 200, {
      current: currentUser
        ? {
            greenScore: currentUser.greenScore,
            level: currentUser.level,
            co2SavedKg: currentUser.co2SavedKg,
            recycledKg: currentUser.recycledKg
          }
        : null,
      leaderboard
    });
  }

  if (route === 'marketplace' && method === 'GET') {
    return sendJson(res, 200, { items: db.marketplace });
  }

  if (route === 'marketplace' && method === 'POST') {
    const session = getSessionUser(req);
    if (!session) {
      return sendJson(res, 401, { error: 'Silakan masuk terlebih dahulu' });
    }
    try {
      const body = await readJsonBody(req);
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const category = typeof body.category === 'string' ? body.category.trim() : 'Plastik';
      const weightKg = Number(body.weightKg);
      const pricePerKg = Number(body.pricePerKg);
      const location = typeof body.location === 'string' ? body.location.trim() : 'Indonesia';

      if (title.length < 3 || !Number.isFinite(weightKg) || weightKg <= 0 || !Number.isFinite(pricePerKg) || pricePerKg <= 0) {
        return sendJson(res, 400, { error: 'Data listing marketplace tidak valid' });
      }

      const item = {
        id: `mkt-${crypto.randomUUID().slice(0, 8)}`,
        title,
        category,
        pricePerKg,
        weightKg,
        location,
        seller: session.name || 'Pengguna GreenLoop',
        status: 'available'
      };
      db.marketplace.unshift(item);
      const sellerUser = db.users.find((u) => u.id === session.id);
      if (sellerUser) {
        const ptsPerKg = { Plastik: 25, Kertas: 15, Logam: 40, Kaca: 12 };
        const earned = Math.round(weightKg * (ptsPerKg[category] || 25));
        sellerUser.greenScore = (sellerUser.greenScore || 0) + earned;
      }
      writeDb(db);
      return sendJson(res, 201, { item });
    } catch {
      return sendJson(res, 400, { error: 'Permintaan tidak valid' });
    }
  }

  if (route === 'scan' && method === 'POST') {
    const session = getSessionUser(req);
    if (!session) {
      return sendJson(res, 401, { error: 'Silakan masuk untuk menyimpan hasil scan' });
    }
    try {
      const body = await readJsonBody(req);
      const wasteType = typeof body.wasteType === 'string' ? body.wasteType.trim() : 'Plastik PET';
      const weightKg = Number(body.weightKg) > 0 ? Number(body.weightKg) : 0.5;
      const points = Math.max(10, Math.round(weightKg * 25));
      const co2SavedKg = Number((weightKg * 1.5).toFixed(2));

      const user = db.users.find((u) => u.id === session.id);
      if (user) {
        user.greenScore += points;
        user.recycledKg = Number((user.recycledKg + weightKg).toFixed(2));
        user.co2SavedKg = Number((user.co2SavedKg + co2SavedKg).toFixed(2));
      }

      const activity = {
        id: `act-${crypto.randomUUID().slice(0, 8)}`,
        userId: session.id,
        type: 'scan',
        title: `Scan ${wasteType} (${weightKg} kg)`,
        points,
        co2SavedKg,
        createdAt: new Date().toISOString()
      };
      const pointsCost = Number(body.pointsCost) > 0 ? Number(body.pointsCost) : 0;
      if (payment === 'Tukar GreenScore' && pointsCost > 0) {
        if (!session) {
          return sendJson(res, 401, { error: 'Silakan masuk terlebih dahulu untuk menukar poin' });
        }
        let user = db.users.find((u) => u.id === session.id);
        if (!user) {
          user = { id: session.id, name: session.name, email: session.email, greenScore: Number(body.clientPoints) || 100 };
          db.users.push(user);
        }
        const effectiveScore = Math.max(user.greenScore || 0, Number(body.clientPoints) || 0);
        if (effectiveScore < pointsCost) {
          return sendJson(res, 400, { error: `Poin Anda tidak mencukupi (butuh ${pointsCost} Poin)` });
        }
        user.greenScore = effectiveScore - pointsCost;
      }

      db.activities.unshift(activity);
      db.notifications.unshift({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        title: `GreenScore +${points} Poin`,
        message: `Scan ${wasteType} berhasil dicatat.`,
        read: false,
        createdAt: new Date().toISOString()
      });
      writeDb(db);

      return sendJson(res, 201, { activity, points, co2SavedKg });
    } catch {
      return sendJson(res, 400, { error: 'Permintaan tidak valid' });
    }
  }

  if (route === 'activities' && method === 'GET') {
    return sendJson(res, 200, { items: db.activities });
  }

  if (route === 'orders' && method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const item = typeof body.item === 'string' ? body.item.trim() : 'Material Daur Ulang';
      const qty = Number(body.qty) > 0 ? Number(body.qty) : 1;
      const address = typeof body.address === 'string' ? body.address.trim() : '-';
      const payment = typeof body.payment === 'string' ? body.payment.trim() : 'Transfer Bank';
      const session = getSessionUser(req);

      const activity = {
        id: `ord-${crypto.randomUUID().slice(0, 8)}`,
        userId: session?.id || 'guest',
        type: 'marketplace',
        title: `Pesan ${item} (${qty} kg) - ${payment}`,
        address,
        points: 15,
        co2SavedKg: Number((qty * 0.8).toFixed(2)),
        createdAt: new Date().toISOString()
      };
      const pointsCost = Number(body.pointsCost) > 0 ? Number(body.pointsCost) : 0;
      if (payment === 'Tukar GreenScore' && pointsCost > 0) {
        if (!session) {
          return sendJson(res, 401, { error: 'Silakan masuk terlebih dahulu untuk menukar poin' });
        }
        let user = db.users.find((u) => u.id === session.id);
        if (!user) {
          user = { id: session.id, name: session.name, email: session.email, greenScore: Number(body.clientPoints) || 100 };
          db.users.push(user);
        }
        const effectiveScore = Math.max(user.greenScore || 0, Number(body.clientPoints) || 0);
        if (effectiveScore < pointsCost) {
          return sendJson(res, 400, { error: `Poin Anda tidak mencukupi (butuh ${pointsCost} Poin)` });
        }
        user.greenScore = effectiveScore - pointsCost;
      }

      db.activities.unshift(activity);
      db.notifications.unshift({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        title: payment === 'Tukar GreenScore' ? 'Penarikan Saldo E-Wallet Berhasil' : 'Pesanan Marketplace Dibuat',
        message:
          payment === 'Tukar GreenScore'
            ? `Penarikan ${item.replace(/^Tukar Poin:\s*/i, '')} ke ${address} berhasil diproses.`
            : `${item} (${qty} kg) ke ${address} sedang diproses.`,
        read: false,
        createdAt: new Date().toISOString()
      });
      writeDb(db);
      return sendJson(res, 201, { order: activity });
    } catch {
      return sendJson(res, 400, { error: 'Data pesanan tidak valid' });
    }
  }

  if (route === 'notifications' && method === 'GET') {
    return sendJson(res, 200, { items: db.notifications });
  }

  if (route === 'notifications/read' && method === 'POST') {
    db.notifications = db.notifications.map((n) => ({ ...n, read: true }));
    writeDb(db);
    return sendJson(res, 200, { ok: true });
  }

  if (route === 'articles' && method === 'GET') {
    return sendJson(res, 200, { items: db.articles });
  }

  return sendJson(res, 404, { error: `Endpoint /api/${route} tidak ditemukan` });
};
