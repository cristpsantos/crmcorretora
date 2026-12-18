const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { db, DB_PATH, UPLOAD_DIR } = require('./db');
const { extractPolicyFromPdf } = require('./extractor');
const { router: authRouter, attachUser, requireAuth, ensureDefaultAdmin } = require('./auth');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(attachUser);

// Cria o usuário administrador padrão na primeira execução (se ainda não houver usuários)
const seededAdmin = ensureDefaultAdmin();

/* ------------------------------------------------------------------ */
/* Autenticação                                                        */
/* ------------------------------------------------------------------ */

app.use('/api/auth', authRouter);
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Todas as demais rotas da API exigem sessão válida
app.use('/api', requireAuth);

// Páginas: sem login, só a tela de login; com login, a tela de login redireciona ao sistema
app.get(['/', '/index.html'], (req, res, next) => {
  if (!req.user) return res.redirect('/login.html');
  next();
});
app.get('/login.html', (req, res, next) => {
  if (req.user) return res.redirect('/');
  next();
});

app.use(express.static(path.join(__dirname, 'public')));

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const DAY_MS = 86400000;

function clean(value) {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s === '' ? null : s;
}

function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function todayUTC() {
  const n = new Date();
  return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
}

function daysUntil(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - todayUTC()) / DAY_MS);
}

function addOneYear(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetYear = y + 1;
  const isLeap = (targetYear % 4 === 0 && targetYear % 100 !== 0) || targetYear % 400 === 0;
  const day = m === 2 && d === 29 && !isLeap ? 28 : d;
  const p = (v) => String(v).padStart(2, '0');
  return `${targetYear}-${p(m)}-${p(day)}`;
}

function birthdayInfo(birthDate) {
  const [y, m, d] = birthDate.split('-').map(Number);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  let year = now.getFullYear();
  let next = Date.UTC(year, m - 1, d);
  if (next < today) {
    year += 1;
    next = Date.UTC(year, m - 1, d);
  }
  const p = (v) => String(v).padStart(2, '0');
  return {
    birth_month: m,
    birth_day: d,
    days_until: Math.round((next - today) / DAY_MS),
    turning: year - y,
    next_birthday: `${year}-${p(m)}-${p(d)}`,
  };
}

function removeUpload(storedName) {
  if (!storedName) return;
  try {
    fs.unlinkSync(path.join(UPLOAD_DIR, path.basename(storedName)));
  } catch (_) {
    /* arquivo já não existe */
  }
}

function fixFileName(name) {
  // O multer decodifica o nome do arquivo como latin1; isso restaura acentos.
  try {
    const decoded = Buffer.from(name, 'latin1').toString('utf8');
    return decoded.includes('\uFFFD') ? name : decoded;
  } catch (_) {
    return name;
  }
}

function badRequest(res, errors) {
  return res.status(400).json({ error: errors.join(' ') });
}

/* ------------------------------------------------------------------ */
/* Validação                                                           */
/* ------------------------------------------------------------------ */

function validateClientPayload(b) {
  const errors = [];
  const name = clean(b.name);
  if (!name) errors.push('O nome do cliente é obrigatório.');

  const birth_date = clean(b.birth_date);
  if (birth_date && !isValidDate(birth_date)) errors.push('Data de nascimento inválida.');

  const email = clean(b.email);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('E-mail inválido.');

  return {
    errors,
    data: {
      name,
      cpf: clean(b.cpf),
      phone: clean(b.phone),
      email,
      birth_date: birth_date || null,
      address: clean(b.address),
      notes: clean(b.notes),
    },
  };
}

function validatePolicyPayload(b) {
  const errors = [];
  const policy_number = clean(b.policy_number);
  if (!policy_number) errors.push('O número da apólice é obrigatório.');

  const renewal_date = clean(b.renewal_date);
  if (!renewal_date || !isValidDate(renewal_date)) errors.push('Informe uma data de renovação válida.');

  const start_date = clean(b.start_date);
  if (start_date && !isValidDate(start_date)) errors.push('Data de início inválida.');

  let premium = null;
  if (b.premium !== '' && b.premium !== null && b.premium !== undefined) {
    // Aceita número (2450.9), string decimal de <input type="number"> ("2450.9")
    // e formato brasileiro ("2.450,90" ou "R$ 2.450,90").
    const rawPremium = typeof b.premium === 'number' ? b.premium : String(b.premium).trim().replace(/^R\$\s*/i, '');
    const n =
      typeof rawPremium === 'number'
        ? rawPremium
        : rawPremium === ''
          ? NaN
          : rawPremium.includes(',')
            ? Number(rawPremium.replace(/\./g, '').replace(',', '.'))
            : Number(rawPremium);
    if (!Number.isFinite(n) || n < 0) errors.push('Valor do prêmio inválido.');
    else premium = Math.round(n * 100) / 100;
  }

  const status = b.status === 'Cancelada' ? 'Cancelada' : 'Ativa';

  return {
    errors,
    data: {
      policy_number,
      insurance_type: clean(b.insurance_type),
      insurer: clean(b.insurer),
      premium,
      start_date: start_date || null,
      renewal_date,
      status,
      notes: clean(b.notes),
    },
  };
}

/* ------------------------------------------------------------------ */
/* Upload de anexos                                                    */
/* ------------------------------------------------------------------ */

const MIME_BY_EXT = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(fixFileName(file.originalname)).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(fixFileName(file.originalname)).toLowerCase();
    if (!MIME_BY_EXT[ext]) {
      return cb(new Error('Tipo de arquivo não permitido. Use PDF, imagens ou documentos do Office (.doc, .docx, .xls, .xlsx).'));
    }
    cb(null, true);
  },
});

/* ------------------------------------------------------------------ */
/* Importação de apólice por PDF                                       */
/* ------------------------------------------------------------------ */

const STAGING_DIR = path.join(UPLOAD_DIR, '_staging');
fs.mkdirSync(STAGING_DIR, { recursive: true });
// Remove sobras de importações não concluídas de execuções anteriores
for (const f of fs.readdirSync(STAGING_DIR)) {
  try {
    fs.unlinkSync(path.join(STAGING_DIR, f));
  } catch (_) {
    /* ignore */
  }
}

const IMPORT_TTL_MS = 60 * 60 * 1000; // 1 hora para concluir a importação
const pendingImports = new Map();

function removeStaged(storedName) {
  if (!storedName) return;
  try {
    fs.unlinkSync(path.join(STAGING_DIR, path.basename(storedName)));
  } catch (_) {
    /* já removido */
  }
}

function sweepImports() {
  const now = Date.now();
  for (const [id, item] of pendingImports) {
    if (now - item.createdAt > IMPORT_TTL_MS) {
      removeStaged(item.storedName);
      pendingImports.delete(id);
    }
  }
}
setInterval(sweepImports, 10 * 60 * 1000).unref();

const importUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, STAGING_DIR),
    filename: (req, file, cb) => cb(null, `import-${Date.now()}-${crypto.randomUUID()}.pdf`),
  }),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(fixFileName(file.originalname)).toLowerCase();
    if (ext !== '.pdf') {
      return cb(new Error('Envie o arquivo em PDF da apólice (somente .pdf).'));
    }
    cb(null, true);
  },
});

const digitsOnly = (s) => String(s || '').replace(/\D/g, '');
const normName = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

function findImportDuplicates(fields) {
  const clients = db.prepare('SELECT id, name, cpf, phone, email, birth_date FROM clients').all();
  const matches = [];
  const seen = new Set();

  const cpfDigits = digitsOnly(fields.cpf);
  if (cpfDigits) {
    for (const c of clients) {
      if (digitsOnly(c.cpf) === cpfDigits && !seen.has(c.id)) {
        seen.add(c.id);
        matches.push({ ...c, matched_by: 'CPF' });
      }
    }
  }

  const nameKey = normName(fields.name);
  if (nameKey) {
    for (const c of clients) {
      if (normName(c.name) === nameKey && !seen.has(c.id)) {
        seen.add(c.id);
        matches.push({ ...c, matched_by: 'nome' });
      }
    }
  }

  let policy = null;
  if (fields.policy_number) {
    policy =
      db
        .prepare(
          `SELECT p.id, p.client_id, p.policy_number, p.renewal_date, c.name AS client_name
           FROM policies p JOIN clients c ON c.id = p.client_id
           WHERE lower(trim(p.policy_number)) = lower(trim(?))
           LIMIT 1`
        )
        .get(fields.policy_number) || null;
  }

  return { clients: matches, policy };
}

app.post('/api/imports', importUpload.single('file'), async (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: 'Selecione o arquivo PDF da apólice.' });

  const originalName = fixFileName(file.originalname);
  try {
    const buffer = await fs.promises.readFile(file.path);
    if (!buffer.subarray(0, 1024).toString('latin1').includes('%PDF-')) {
      removeStaged(file.filename);
      return res.status(422).json({ error: 'O arquivo enviado não parece ser um PDF válido.' });
    }

    let parsed;
    try {
      parsed = await extractPolicyFromPdf(buffer);
    } catch (err) {
      removeStaged(file.filename);
      return res.status(422).json({ error: err.message || 'Não foi possível ler o PDF.' });
    }

    sweepImports();
    const id = crypto.randomUUID();
    pendingImports.set(id, {
      id,
      storedName: file.filename,
      originalName,
      size: file.size,
      createdAt: Date.now(),
    });

    res.status(201).json({
      id,
      file: { name: originalName, size: file.size },
      fields: parsed.fields,
      extracted_fields: parsed.extracted_fields,
      warnings: parsed.warnings,
      text_length: parsed.text_length,
      preview: parsed.preview,
      duplicates: findImportDuplicates(parsed.fields),
    });
  } catch (err) {
    removeStaged(file.filename);
    throw err;
  }
});

app.post('/api/imports/:id/commit', (req, res) => {
  sweepImports();
  const item = pendingImports.get(req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Importação expirada ou não encontrada. Envie o PDF novamente.' });
  }
  const body = req.body || {};
  const mode = body.mode === 'existing' ? 'existing' : 'new';
  const incomingClient = body.client || {};

  let existingClient = null;
  let clientData = null;

  if (mode === 'existing') {
    existingClient = db.prepare('SELECT * FROM clients WHERE id = ?').get(body.client_id);
    if (!existingClient) return res.status(404).json({ error: 'Cliente selecionado não encontrado.' });

    // Completa somente os campos que estavam em branco no cadastro do cliente
    const merged = { ...existingClient };
    for (const key of ['cpf', 'phone', 'email', 'birth_date', 'address', 'notes']) {
      if (!clean(merged[key]) && clean(incomingClient[key])) merged[key] = clean(incomingClient[key]);
    }
    const cv = validateClientPayload(merged);
    if (cv.errors.length) return badRequest(res, cv.errors);
    clientData = cv.data;
  } else {
    const cv = validateClientPayload(incomingClient);
    if (cv.errors.length) return badRequest(res, cv.errors);
    clientData = cv.data;
  }

  const pv = validatePolicyPayload(body.policy || {});
  if (pv.errors.length) return badRequest(res, pv.errors);
  const policyData = pv.data;

  const dupPolicy = db
    .prepare(
      `SELECT p.id, p.client_id, p.policy_number, c.name AS client_name
       FROM policies p JOIN clients c ON c.id = p.client_id
       WHERE lower(trim(p.policy_number)) = lower(trim(?))
       LIMIT 1`
    )
    .get(policyData.policy_number);
  if (dupPolicy) {
    return res.status(409).json({
      error: `A apólice nº ${dupPolicy.policy_number} já está cadastrada para ${dupPolicy.client_name}.`,
      code: 'DUPLICATE_POLICY',
      existing: dupPolicy,
    });
  }

  const src = path.join(STAGING_DIR, item.storedName);
  if (!fs.existsSync(src)) {
    pendingImports.delete(item.id);
    return res.status(410).json({ error: 'O arquivo do PDF não está mais disponível. Envie novamente.' });
  }

  const storedName = `${Date.now()}-${crypto.randomUUID()}.pdf`;
  const dest = path.join(UPLOAD_DIR, storedName);

  db.exec('BEGIN');
  let moved = false;
  try {
    let clientId;
    if (mode === 'existing') {
      clientId = existingClient.id;
      db.prepare(
        `UPDATE clients
         SET name = ?, cpf = ?, phone = ?, email = ?, birth_date = ?, address = ?, notes = ?,
             updated_at = datetime('now', 'localtime')
         WHERE id = ?`
      ).run(
        clientData.name,
        clientData.cpf,
        clientData.phone,
        clientData.email,
        clientData.birth_date,
        clientData.address,
        clientData.notes,
        clientId
      );
    } else {
      const info = db
        .prepare(
          `INSERT INTO clients (name, cpf, phone, email, birth_date, address, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          clientData.name,
          clientData.cpf,
          clientData.phone,
          clientData.email,
          clientData.birth_date,
          clientData.address,
          clientData.notes
        );
      clientId = Number(info.lastInsertRowid);
    }

    const pinfo = db
      .prepare(
        `INSERT INTO policies (client_id, policy_number, insurance_type, insurer, premium, start_date, renewal_date, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        clientId,
        policyData.policy_number,
        policyData.insurance_type,
        policyData.insurer,
        policyData.premium,
        policyData.start_date,
        policyData.renewal_date,
        policyData.status,
        policyData.notes
      );
    const policyId = Number(pinfo.lastInsertRowid);

    fs.renameSync(src, dest);
    moved = true;

    db.prepare(
      'INSERT INTO attachments (policy_id, original_name, stored_name, mime_type, size) VALUES (?, ?, ?, ?, ?)'
    ).run(policyId, item.originalName, storedName, 'application/pdf', item.size);

    db.exec('COMMIT');
    pendingImports.delete(item.id);

    const created = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
    res.status(201).json({ ok: true, mode, client_id: clientId, policy_id: policyId, client: clientWithSummary(created) });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch (_) {
      /* ignore */
    }
    if (moved) removeUpload(storedName);
    throw err;
  }
});

app.delete('/api/imports/:id', (req, res) => {
  const item = pendingImports.get(req.params.id);
  if (item) {
    removeStaged(item.storedName);
    pendingImports.delete(item.id);
  }
  res.json({ ok: true });
});

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

app.get('/api/dashboard', (req, res) => {
  const clients = db.prepare('SELECT id, name, phone, birth_date FROM clients').all();
  const policies = db
    .prepare(
      `SELECT p.*, c.name AS client_name, c.phone AS client_phone
       FROM policies p JOIN clients c ON c.id = p.client_id
       ORDER BY p.renewal_date ASC`
    )
    .all();

  const active = policies
    .filter((p) => p.status === 'Ativa')
    .map((p) => ({ ...p, days_until: daysUntil(p.renewal_date) }));

  const upcoming = active
    .filter((p) => p.days_until >= 0 && p.days_until <= 15)
    .sort((a, b) => a.days_until - b.days_until);

  const overdue = active
    .filter((p) => p.days_until < 0)
    .sort((a, b) => b.days_until - a.days_until);

  const currentMonth = new Date().getMonth() + 1;
  const birthdays = clients
    .filter((c) => c.birth_date)
    .map((c) => ({ id: c.id, name: c.name, phone: c.phone, birth_date: c.birth_date, ...birthdayInfo(c.birth_date) }));

  const birthdaysThisMonth = birthdays
    .filter((b) => b.birth_month === currentMonth)
    .sort((a, b) => a.birth_day - b.birth_day);

  const birthdaysUpcoming = birthdays.filter((b) => b.days_until <= 30).sort((a, b) => a.days_until - b.days_until);

  res.json({
    stats: {
      clients: clients.length,
      active_policies: active.length,
      total_policies: policies.length,
      upcoming_renewals: upcoming.length,
      overdue_renewals: overdue.length,
      birthdays_this_month: birthdaysThisMonth.length,
    },
    upcoming_renewals: upcoming,
    overdue_renewals: overdue,
    birthdays_this_month: birthdaysThisMonth,
    birthdays_upcoming: birthdaysUpcoming,
  });
});

/* ------------------------------------------------------------------ */
/* Clientes                                                            */
/* ------------------------------------------------------------------ */

function clientWithSummary(row) {
  const policies = db
    .prepare('SELECT * FROM policies WHERE client_id = ? ORDER BY renewal_date ASC')
    .all(row.id);
  const active = policies
    .filter((p) => p.status === 'Ativa')
    .map((p) => ({ ...p, days_until: daysUntil(p.renewal_date) }))
    .sort((a, b) => a.days_until - b.days_until);

  return {
    ...row,
    policy_count: policies.length,
    active_policy_count: active.length,
    next_renewal: active[0] || null,
    birthday: row.birth_date ? birthdayInfo(row.birth_date) : null,
  };
}

app.get('/api/clients', (req, res) => {
  const q = clean(req.query.search);
  let rows;
  if (q) {
    const like = `%${q}%`;
    rows = db
      .prepare(
        `SELECT DISTINCT c.* FROM clients c
         LEFT JOIN policies p ON p.client_id = c.id
         WHERE c.name LIKE ? OR c.cpf LIKE ? OR c.phone LIKE ? OR c.email LIKE ?
            OR p.policy_number LIKE ? OR p.insurer LIKE ?
         ORDER BY c.name COLLATE NOCASE ASC`
      )
      .all(like, like, like, like, like, like);
  } else {
    rows = db.prepare('SELECT * FROM clients ORDER BY name COLLATE NOCASE ASC').all();
  }
  res.json(rows.map(clientWithSummary));
});

app.get('/api/clients/:id', (req, res) => {
  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  if (!client) return res.status(404).json({ error: 'Cliente não encontrado.' });

  const policies = db
    .prepare('SELECT * FROM policies WHERE client_id = ? ORDER BY renewal_date ASC')
    .all(client.id);
  const attStmt = db.prepare(
    'SELECT id, policy_id, original_name, mime_type, size, uploaded_at FROM attachments WHERE policy_id = ? ORDER BY uploaded_at DESC, id DESC'
  );

  res.json({
    ...client,
    birthday: client.birth_date ? birthdayInfo(client.birth_date) : null,
    policies: policies.map((p) => ({
      ...p,
      days_until: daysUntil(p.renewal_date),
      attachments: attStmt.all(p.id),
    })),
  });
});

app.post('/api/clients', (req, res) => {
  const body = req.body || {};
  const { errors, data } = validateClientPayload(body);
  if (errors.length) return badRequest(res, errors);

  // Apólice opcional criada junto com o cliente
  const rawPolicy = body.policy;
  let policyData = null;
  if (rawPolicy && (clean(rawPolicy.policy_number) || clean(rawPolicy.renewal_date) || clean(rawPolicy.insurer))) {
    const pv = validatePolicyPayload(rawPolicy);
    if (pv.errors.length) return badRequest(res, pv.errors);
    policyData = pv.data;
  }

  db.exec('BEGIN');
  try {
    const info = db
      .prepare(
        `INSERT INTO clients (name, cpf, phone, email, birth_date, address, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(data.name, data.cpf, data.phone, data.email, data.birth_date, data.address, data.notes);
    const clientId = Number(info.lastInsertRowid);

    if (policyData) {
      db.prepare(
        `INSERT INTO policies (client_id, policy_number, insurance_type, insurer, premium, start_date, renewal_date, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        clientId,
        policyData.policy_number,
        policyData.insurance_type,
        policyData.insurer,
        policyData.premium,
        policyData.start_date,
        policyData.renewal_date,
        policyData.status,
        policyData.notes
      );
    }
    db.exec('COMMIT');
    const created = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
    res.status(201).json(clientWithSummary(created));
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
});

app.put('/api/clients/:id', (req, res) => {
  const existing = db.prepare('SELECT id FROM clients WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Cliente não encontrado.' });

  const { errors, data } = validateClientPayload(req.body || {});
  if (errors.length) return badRequest(res, errors);

  db.prepare(
    `UPDATE clients
     SET name = ?, cpf = ?, phone = ?, email = ?, birth_date = ?, address = ?, notes = ?,
         updated_at = datetime('now', 'localtime')
     WHERE id = ?`
  ).run(data.name, data.cpf, data.phone, data.email, data.birth_date, data.address, data.notes, existing.id);

  const updated = db.prepare('SELECT * FROM clients WHERE id = ?').get(existing.id);
  res.json(clientWithSummary(updated));
});

app.delete('/api/clients/:id', (req, res) => {
  const client = db.prepare('SELECT id FROM clients WHERE id = ?').get(req.params.id);
  if (!client) return res.status(404).json({ error: 'Cliente não encontrado.' });

  const files = db
    .prepare(
      `SELECT a.stored_name FROM attachments a
       JOIN policies p ON p.id = a.policy_id
       WHERE p.client_id = ?`
    )
    .all(client.id);

  db.prepare('DELETE FROM clients WHERE id = ?').run(client.id);
  files.forEach((f) => removeUpload(f.stored_name));
  res.json({ ok: true });
});

/* ------------------------------------------------------------------ */
/* Apólices                                                            */
/* ------------------------------------------------------------------ */

app.get('/api/policies', (req, res) => {
  const rows = db
    .prepare(
      `SELECT p.*, c.name AS client_name, c.phone AS client_phone, c.email AS client_email
       FROM policies p JOIN clients c ON c.id = p.client_id
       ORDER BY p.renewal_date ASC`
    )
    .all()
    .map((p) => ({ ...p, days_until: daysUntil(p.renewal_date) }));
  res.json(rows);
});

app.post('/api/clients/:id/policies', (req, res) => {
  const client = db.prepare('SELECT id FROM clients WHERE id = ?').get(req.params.id);
  if (!client) return res.status(404).json({ error: 'Cliente não encontrado.' });

  const { errors, data } = validatePolicyPayload(req.body || {});
  if (errors.length) return badRequest(res, errors);

  const info = db
    .prepare(
      `INSERT INTO policies (client_id, policy_number, insurance_type, insurer, premium, start_date, renewal_date, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      client.id,
      data.policy_number,
      data.insurance_type,
      data.insurer,
      data.premium,
      data.start_date,
      data.renewal_date,
      data.status,
      data.notes
    );

  const created = db.prepare('SELECT * FROM policies WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ ...created, days_until: daysUntil(created.renewal_date), attachments: [] });
});

app.put('/api/policies/:id', (req, res) => {
  const existing = db.prepare('SELECT id FROM policies WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Apólice não encontrada.' });

  const { errors, data } = validatePolicyPayload(req.body || {});
  if (errors.length) return badRequest(res, errors);

  db.prepare(
    `UPDATE policies
     SET policy_number = ?, insurance_type = ?, insurer = ?, premium = ?, start_date = ?, renewal_date = ?, status = ?, notes = ?,
         updated_at = datetime('now', 'localtime')
     WHERE id = ?`
  ).run(
    data.policy_number,
    data.insurance_type,
    data.insurer,
    data.premium,
    data.start_date,
    data.renewal_date,
    data.status,
    data.notes,
    existing.id
  );

  const updated = db.prepare('SELECT * FROM policies WHERE id = ?').get(existing.id);
  res.json({ ...updated, days_until: daysUntil(updated.renewal_date) });
});

app.post('/api/policies/:id/renew', (req, res) => {
  const policy = db.prepare('SELECT * FROM policies WHERE id = ?').get(req.params.id);
  if (!policy) return res.status(404).json({ error: 'Apólice não encontrada.' });

  const newDate = addOneYear(policy.renewal_date);
  db.prepare(
    `UPDATE policies SET renewal_date = ?, status = 'Ativa', updated_at = datetime('now', 'localtime') WHERE id = ?`
  ).run(newDate, policy.id);

  const updated = db.prepare('SELECT * FROM policies WHERE id = ?').get(policy.id);
  res.json({ ...updated, days_until: daysUntil(updated.renewal_date) });
});

app.delete('/api/policies/:id', (req, res) => {
  const policy = db.prepare('SELECT id FROM policies WHERE id = ?').get(req.params.id);
  if (!policy) return res.status(404).json({ error: 'Apólice não encontrada.' });

  const files = db.prepare('SELECT stored_name FROM attachments WHERE policy_id = ?').all(policy.id);
  db.prepare('DELETE FROM policies WHERE id = ?').run(policy.id);
  files.forEach((f) => removeUpload(f.stored_name));
  res.json({ ok: true });
});

/* ------------------------------------------------------------------ */
/* Anexos                                                              */
/* ------------------------------------------------------------------ */

function requirePolicy(req, res, next) {
  const policy = db.prepare('SELECT id FROM policies WHERE id = ?').get(req.params.id);
  if (!policy) return res.status(404).json({ error: 'Apólice não encontrada.' });
  next();
}

app.post('/api/policies/:id/attachments', requirePolicy, upload.array('files', 5), (req, res) => {
  const files = req.files || [];
  if (!files.length) {
    return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
  }

  try {
    const insert = db.prepare(
      'INSERT INTO attachments (policy_id, original_name, stored_name, mime_type, size) VALUES (?, ?, ?, ?, ?)'
    );
    const select = db.prepare('SELECT * FROM attachments WHERE id = ?');
    const saved = files.map((f) => {
      const original = fixFileName(f.originalname);
      const ext = path.extname(original).toLowerCase();
      const mime = MIME_BY_EXT[ext] || 'application/octet-stream';
      const info = insert.run(req.params.id, original, f.filename, mime, f.size);
      return select.get(Number(info.lastInsertRowid));
    });
    res.status(201).json(saved);
  } catch (err) {
    files.forEach((f) => removeUpload(f.filename));
    throw err;
  }
});

app.get('/api/attachments/:id', (req, res) => {
  const a = db.prepare('SELECT * FROM attachments WHERE id = ?').get(req.params.id);
  if (!a) return res.status(404).json({ error: 'Anexo não encontrado.' });

  const filePath = path.join(UPLOAD_DIR, path.basename(a.stored_name));
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Arquivo não encontrado no servidor.' });
  }

  const mime = a.mime_type || 'application/octet-stream';
  const canInline = mime === 'application/pdf' || mime.startsWith('image/');
  const inline = req.query.download !== '1' && canInline;

  const asciiName = a.original_name.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '');
  res.setHeader('Content-Type', mime);
  res.setHeader(
    'Content-Disposition',
    `${inline ? 'inline' : 'attachment'}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(a.original_name)}`
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  fs.createReadStream(filePath).pipe(res);
});

app.delete('/api/attachments/:id', (req, res) => {
  const a = db.prepare('SELECT * FROM attachments WHERE id = ?').get(req.params.id);
  if (!a) return res.status(404).json({ error: 'Anexo não encontrado.' });

  db.prepare('DELETE FROM attachments WHERE id = ?').run(a.id);
  removeUpload(a.stored_name);
  res.json({ ok: true });
});

/* ------------------------------------------------------------------ */
/* Tratamento de erros                                                 */
/* ------------------------------------------------------------------ */

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: 'Arquivo muito grande. O limite é de 15 MB por arquivo.',
      LIMIT_FILE_COUNT: 'Máximo de 5 arquivos por envio.',
      LIMIT_UNEXPECTED_FILE: 'Envio de arquivo inválido.',
    };
    return res.status(400).json({ error: messages[err.code] || `Erro no upload: ${err.message}` });
  }
  if (err && err.message && /Tipo de arquivo não permitido|Envie o arquivo em PDF/.test(err.message)) {
    return res.status(400).json({ error: err.message });
  }

  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor.' });
});

app.listen(PORT, () => {
  console.log(`\n  SeguroCRM rodando em http://localhost:${PORT}`);
  console.log(`  Banco de dados: ${DB_PATH}`);
  if (seededAdmin) {
    console.log('\n  Usuário administrador criado:');
    console.log(`    usuário: ${seededAdmin.username}`);
    console.log(`    senha:   ${seededAdmin.password}`);
    if (!seededAdmin.usedEnvPassword) {
      console.log('  Troque a senha no primeiro acesso (menu do usuário → Alterar senha).');
    }
  }
  console.log('');
});
