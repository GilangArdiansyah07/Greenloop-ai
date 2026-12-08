const { getSessionUser } = require('../../lib/auth');
const { readDb } = require('../../lib/db');
const { sendJson } = require('../../lib/http');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const session = getSessionUser(req);
  if (!session) {
    return sendJson(res, 200, { user: null });
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === session.id);
  if (!user) {
    return sendJson(res, 200, { user: null });
  }

  return sendJson(res, 200, {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      greenScore: user.greenScore,
      level: user.level,
      co2SavedKg: user.co2SavedKg,
      recycledKg: user.recycledKg
    }
  });
};
