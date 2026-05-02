const express      = require('express');
const path         = require('path');
const jwt          = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const db           = require('./db');

const app        = express();
const PORT       = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'k2-payroll-secret-2024-change-me';

app.use(express.json({ limit: '50mb' }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname)));   // serves index.html.html + logo.png

// ─── Auth Middleware ───────────────────────────────────────────────────────
function requireAuth(req, res, next) {
  const token = req.cookies.k2_token;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.clearCookie('k2_token');
    res.status(401).json({ error: 'Session expired' });
  }
}

function makeToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '8h' }
  );
}

const COOKIE_OPTS = { httpOnly: true, maxAge: 8 * 60 * 60 * 1000, sameSite: 'Lax' };

const DEFAULT_ADMIN = {
  id: 'u1', username: 'admin', password: '123456',
  fullname: 'Administrator', role: 'admin', active: true,
  perms: { dashboard:1,employees:1,payroll:1,tax:1,cashcheck:1,cashflow:1,reports:1,payslip:1,settings:1,users:1 }
};

function getUsers() {
  const raw = db.get('k2_users');
  if (!raw) return null;
  const arr = JSON.parse(raw);
  return arr && arr.length > 0 ? arr : null;
}

// ─── Routes: Auth ──────────────────────────────────────────────────────────
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Missing credentials' });

  const users = getUsers();
  let user;

  if (!users) {
    // Default admin fallback
    if (username === 'admin' && password === '123456') user = DEFAULT_ADMIN;
  } else {
    user = users.find(u =>
      u.username.toLowerCase() === username.toLowerCase() &&
      u.password === password &&
      u.active !== false
    );
  }

  if (!user) return res.status(401).json({ error: 'ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກ' });

  res.cookie('k2_token', makeToken(user), COOKIE_OPTS);
  const { password: _pw, ...safeUser } = user;   // don't send password to client
  res.json({ success: true, user: safeUser });
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('k2_token');
  res.json({ success: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const users = getUsers();
  let user;
  if (!users) {
    if (req.user.username === 'admin') user = DEFAULT_ADMIN;
  } else {
    user = users.find(u => u.username === req.user.username && u.active !== false);
  }
  if (!user) return res.status(401).json({ error: 'User not found' });
  const { password: _pw, ...safeUser } = user;
  res.json({ user: safeUser });
});

// ─── Routes: KV Data ───────────────────────────────────────────────────────
app.get('/api/data/:key', requireAuth, (req, res) => {
  const raw = db.get(req.params.key);
  res.json({ value: raw ? JSON.parse(raw) : null });
});

app.put('/api/data/:key', requireAuth, (req, res) => {
  const { value } = req.body;
  if (value === undefined) return res.status(400).json({ error: 'Missing value' });
  db.set(req.params.key, JSON.stringify(value));
  res.json({ success: true });
});

// ─── SPA Catch-all ─────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(__dirname, 'index.html.html'));
  }
});

// ─── Start ─────────────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  const os   = require('os');
  const nets = os.networkInterfaces();
  let   ip   = 'localhost';
  for (const iface of Object.values(nets)) {
    for (const a of iface) {
      if (a.family === 'IPv4' && !a.internal) { ip = a.address; break; }
    }
    if (ip !== 'localhost') break;
  }
  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║     K2 ລະບົບຄຸ້ມຄອງ — Server Started     ║');
  console.log(`║  Local  : http://localhost:${PORT}            ║`);
  console.log(`║  Network: http://${ip}:${PORT}          ║`);
  console.log('╚══════════════════════════════════════════╝\n');
});
