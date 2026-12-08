const crypto = require('crypto');
const { readDb, writeDb } = require('../../lib/db');
const { hashPassword, signToken, buildSessionCookie } = require('../../lib/auth');
const { sendJson, readJsonBody, isValidEmail } = require('../../lib/http');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  try {
    const body = await readJsonBody(req);
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (name.length < 2 || !isValidEmail(email) || password.length < 6) {
      return sendJson(res, 400, { error: 'Nama (min 2 huruf), email valid, dan kata sandi (min 6 karakter) wajib diisi' });
    }

    const db = readDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return sendJson(res, 409, { error: 'Email sudah terdaftar' });
    }

    const newUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      passwordHash: hashPassword(password),
      greenScore: 100,
      level: 'Eco Starter',
      co2SavedKg: 0,
      recycledKg: 0,
      createdAt: new Date().toISOString()
    };

    db.users.push(newUser);
    writeDb(db);

    const token = signToken({ id: newUser.id, email: newUser.email, name: newUser.name });
    return sendJson(
      res,
      201,
      {
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          greenScore: newUser.greenScore,
          level: newUser.level,
          co2SavedKg: newUser.co2SavedKg,
          recycledKg: newUser.recycledKg
        }
      },
      { 'Set-Cookie': buildSessionCookie(token) }
    );
  } catch (err) {
    if (err.message === 'INVALID_JSON' || err.message === 'PAYLOAD_TOO_LARGE') {
      return sendJson(res, 400, { error: 'Permintaan tidak valid' });
    }
    return sendJson(res, 500, { error: 'Terjadi kesalahan server' });
  }
};
