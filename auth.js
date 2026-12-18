/* ==========================================================================
   SeguroCRM · Autenticação (usuários, sessões e senhas)
   Usa apenas o módulo crypto do Node (scrypt) e o SQLite embutido.
   ========================================================================== */

const crypto = require('crypto');
const express = require('express');
const { db } = require('./db');

const SESSION_COOKIE = 'segurocrm_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 dias
const KEY_LENGTH = 64;

// Credenciais criadas apenas quando ainda não existe nenhum usuário no banco.
const DEFAULT_ADMIN = {
  username: 'admin',
  name: 'Administrador',
  password: 'admin123',
};

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_BLOCK_MS = 60 * 1000;
const loginAttempts = new Map(); // chave: ip|usuário -> { count, until }

/* ------------------------------------------------------------------ */
/* Senhas                                                              */
/* ------------------------------------------------------------------ */

function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), s, KEY_LENGTH).toString('hex');
  return { salt: s, hash };
}

function verifyPassword(password, salt, hash) {
  if (!password || !salt || !hash) return false;
  const candidate = crypto.scryptSync(String(password), salt, KEY_LENGTH);
  const expected = Buffer.from(hash, 'hex');
  if (expected.length !== candidate.length) return false;
  return crypto.timingSafeEqual(expected, candidate);
}

function validateNewPassword(next, current) {
  if (typeof next !== 'string' || next.length < 8) return 'A nova senha deve ter pelo menos 8 caracteres.';
  if (next.length > 200) return 'A nova senha é muito longa.';
  if (!/[a-zA-Z]/.test(next) || !/\d/.test(next)) return 'A nova senha deve combinar letras e números.';
  if (current !== undefined && next === current) return 'A nova senha deve ser diferente da atual.';
  return null;
}

/* ------------------------------------------------------------------ */
/* Usuários                                                            */
/* ------------------------------------------------------------------ */

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    name: row.name || row.username,
    role: row.role,
    must_change_password: Boolean(row.must_change_password),
  };
}

function findUserByUsername(username) {
  if (typeof username !== 'string' || !username.trim()) return null;
  return db.prepare('SELECT * FROM users WHERE username = ?').get(username.trim()) || null;
}

/** Cria o administrador padrão se o banco ainda não tiver nenhum usuário. */
function ensureDefaultAdmin() {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM users').get();
  if (Number(n) > 0) return null;

  const password = process.env.ADMIN_PASSWORD || DEFAULT_ADMIN.password;
  const { salt, hash } = hashPassword(password);
  db.prepare(
    `INSERT INTO users (username, name, role, password_hash, password_salt, must_change_password)
     VALUES (?, ?, 'admin', ?, ?, 1)`
  ).run(DEFAULT_ADMIN.username, DEFAULT_ADMIN.name, hash, salt);

  return { username: DEFAULT_ADMIN.username, password, usedEnvPassword: Boolean(process.env.ADMIN_PASSWORD) };
}

/** Confere usuário e senha; devolve o usuário público ou null. */
function authenticate(username, password) {
  const row = findUserByUsername(username);
  if (!row) {
    // Mantém o custo do scrypt mesmo quando o usuário não existe.
    crypto.scryptSync(String(password || ''), 'usuario-inexistente', KEY_LENGTH);
    return null;
  }
  if (!verifyPassword(password, row.password_salt, row.password_hash)) return null;
  return publicUser(row);
}

function changePassword(userId, currentPassword, newPassword) {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!row) return { error: 'Usuário não encontrado.' };
  if (!verifyPassword(currentPassword, row.password_salt, row.password_hash)) {
    return { error: 'A senha atual está incorreta.' };
  }
  const problem = validateNewPassword(newPassword, currentPassword);
  if (problem) return { error: problem };

  const { salt, hash } = hashPassword(newPassword);
  db.prepare(
    `UPDATE users
     SET password_hash = ?, password_salt = ?, must_change_password = 0,
         updated_at = datetime('now', 'localtime')
     WHERE id = ?`
  ).run(hash, salt, row.id);

  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Sessões                                                             */
/* ------------------------------------------------------------------ */

function purgeExpiredSessions() {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
}

function createSession(userId) {
  purgeExpiredSessions();
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  db.prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(
    token,
    userId,
    now,
    now + SESSION_TTL_MS
  );
  db.prepare("UPDATE users SET last_login_at = datetime('now', 'localtime') WHERE id = ?").run(userId);
  return token;
}

function getSessionUser(token) {
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.id, u.username, u.name, u.role, u.must_change_password, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token);
  if (!row) return null;
  if (Number(row.expires_at) <= Date.now()) {
    deleteSession(token);
    return null;
  }
  return publicUser(row);
}

function deleteSession(token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

function deleteOtherSessions(userId, keepToken) {
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token <> ?').run(userId, keepToken || '');
}

/* ------------------------------------------------------------------ */
/* Cookies                                                             */
/* ------------------------------------------------------------------ */

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of String(header).split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(part.slice(idx + 1).trim());
    } catch (_) {
      out[key] = part.slice(idx + 1).trim();
    }
  }
  return out;
}

function isSecureRequest(req) {
  return req.secure || String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

function setSessionCookie(req, res, token) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req, res) {
  const parts = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (isSecureRequest(req)) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

/* ------------------------------------------------------------------ */
/* Middlewares                                                         */
/* ------------------------------------------------------------------ */

function attachUser(req, res, next) {
  const token = parseCookies(req.headers.cookie)[SESSION_COOKIE] || null;
  req.sessionToken = token;
  req.user = getSessionUser(token);
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Sua sessão expirou. Entre novamente.', code: 'UNAUTHENTICATED' });
  }
  next();
}

/* ------------------------------------------------------------------ */
/* Rotas /api/auth                                                     */
/* ------------------------------------------------------------------ */

function loginKey(req, username) {
  return `${req.ip || ''}|${String(username || '').toLowerCase()}`;
}

function isBlocked(key) {
  const entry = loginAttempts.get(key);
  if (!entry) return 0;
  if (entry.until && entry.until > Date.now()) return Math.ceil((entry.until - Date.now()) / 1000);
  if (entry.until && entry.until <= Date.now()) loginAttempts.delete(key);
  return 0;
}

function registerFailure(key) {
  const entry = loginAttempts.get(key) || { count: 0, until: 0 };
  entry.count += 1;
  if (entry.count >= LOGIN_MAX_ATTEMPTS) {
    entry.count = 0;
    entry.until = Date.now() + LOGIN_BLOCK_MS;
  }
  loginAttempts.set(key, entry);
}

const router = express.Router();

router.post('/login', (req, res) => {
  const body = req.body || {};
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!username || !password) {
    return res.status(400).json({ error: 'Informe usuário e senha.' });
  }

  const key = loginKey(req, username);
  const wait = isBlocked(key);
  if (wait) {
    return res
      .status(429)
      .json({ error: `Muitas tentativas. Aguarde ${wait}s e tente novamente.`, retry_after: wait });
  }

  const user = authenticate(username, password);
  if (!user) {
    registerFailure(key);
    return res.status(401).json({ error: 'Usuário ou senha inválidos.' });
  }

  loginAttempts.delete(key);
  const token = createSession(user.id);
  setSessionCookie(req, res, token);
  res.json({ ok: true, user });
});

router.post('/logout', (req, res) => {
  deleteSession(req.sessionToken);
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

router.get('/session', (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Não autenticado.', code: 'UNAUTHENTICATED' });
  }
  res.json({ user: req.user });
});

router.post('/password', requireAuth, (req, res) => {
  const body = req.body || {};
  const current = typeof body.current_password === 'string' ? body.current_password : '';
  const next = typeof body.new_password === 'string' ? body.new_password : '';

  if (!current) return res.status(400).json({ error: 'Informe a senha atual.' });

  const result = changePassword(req.user.id, current, next);
  if (result.error) return res.status(400).json({ error: result.error });

  // Encerra sessões abertas em outros dispositivos, mantendo a atual.
  deleteOtherSessions(req.user.id, req.sessionToken);
  res.json({ ok: true, user: { ...req.user, must_change_password: false } });
});

/* ------------------------------------------------------------------ */

purgeExpiredSessions();

module.exports = {
  router,
  attachUser,
  requireAuth,
  ensureDefaultAdmin,
  authenticate,
  changePassword,
  createSession,
  getSessionUser,
  deleteSession,
  deleteOtherSessions,
  hashPassword,
  verifyPassword,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  DEFAULT_ADMIN,
};
