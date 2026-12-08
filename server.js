const http = require('http');
const fs = require('fs');
const path = require('path');

const loginHandler = require('./api/auth/login');
const registerHandler = require('./api/auth/register');
const logoutHandler = require('./api/auth/logout');
const meHandler = require('./api/auth/me');
const apiCatchAllHandler = require('./api/[...path]');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function serveStatic(req, res) {
  const urlPath = (req.url || '/').split('?')[0];
  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(PUBLIC_DIR, safePath === '/' ? 'index.html' : safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not Found');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

function createServer() {
  return http.createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    if (urlPath === '/api/auth/login') return loginHandler(req, res);
    if (urlPath === '/api/auth/register') return registerHandler(req, res);
    if (urlPath === '/api/auth/logout') return logoutHandler(req, res);
    if (urlPath === '/api/auth/me') return meHandler(req, res);
    if (urlPath.startsWith('/api/')) return apiCatchAllHandler(req, res);

    return serveStatic(req, res);
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, () => {
    console.log(`GreenLoop AI server berjalan di http://localhost:${PORT}`);
  });
}

module.exports = { createServer };
