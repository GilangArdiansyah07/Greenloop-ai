const { readDb } = require('../../lib/db');
const { verifyPassword, signToken, buildSessionCookie } = require('../../lib/auth');
const { sendJson, readJsonBody, isValidEmail } = require('../../lib/http');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  try {
    const body = await readJsonBody(req);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!isValidEmail(email) || password.length < 6) {
      return sendJson(res, 400, { error: 'Email atau kata sandi tidak valid' });
    }

    const db = readDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return sendJson(res, 401, { error: 'Email atau kata sandi salah' });
    }

    const token = signToken({ id: user.id, email: user.email, name: user.name });
    return sendJson(
      res,
      200,
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          greenScore: user.greenScore,
          level: user.level,
          co2SavedKg: user.co2SavedKg,
          recycledKg: user.recycledKg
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
