/* Testes da API de pagamentos: migração, forma de pagamento, parcelas, boleto e busca. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'segurocrm-payment-'));
const DB_PATH = path.join(TMP, 'payment-test.db');

const results = [];
function check(name, condition, detail) {
  results.push({ name, ok: Boolean(condition) });
  if (condition) {
    console.log(`OK      ${name}`);
  } else {
    console.log(`FALHOU  ${name}${detail !== undefined ? ` — ${detail}` : ''}`);
  }
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function createLegacyDatabase(dbPath) {
  const legacy = new DatabaseSync(dbPath);
  legacy.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      cpf TEXT,
      phone TEXT,
      email TEXT,
      birth_date TEXT,
      address TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
    CREATE TABLE policies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
      policy_number TEXT NOT NULL,
      insurance_type TEXT,
      insurer TEXT,
      premium REAL,
      start_date TEXT,
      renewal_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Ativa',
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
  `);
  legacy.close();
}

async function waitForServer(base, child, getOutput) {
  const start = Date.now();
  while (Date.now() - start < 10000) {
    if (child.exitCode !== null) {
      throw new Error(`Servidor encerrou antes de responder (código ${child.exitCode}). ${getOutput()}`);
    }
    try {
      const res = await fetch(`${base}/api/health`);
      if (res.ok) return;
    } catch (_) {
      /* ainda subindo */
    }
    await delay(150);
  }
  throw new Error(`Servidor não respondeu a tempo. ${getOutput()}`);
}

function stopChild(child) {
  return new Promise((resolve) => {
    if (!child || child.exitCode !== null) return resolve();
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch (_) {
        /* ignore */
      }
      resolve();
    }, 3000);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
    try {
      child.kill();
    } catch (_) {
      clearTimeout(timer);
      resolve();
    }
  });
}

let child = null;
let output = '';

async function main() {
  // Cria um banco no formato antigo (sem as colunas de pagamento) para testar a migração automática.
  createLegacyDatabase(DB_PATH);

  const port = await getFreePort();
  const base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(port), DB_PATH, ADMIN_PASSWORD: 'admin123' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (chunk) => {
    output += chunk.toString();
  });
  child.stderr.on('data', (chunk) => {
    output += chunk.toString();
  });

  await waitForServer(base, child, () => output);

  const loginRes = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123' }),
  });
  const loginData = await loginRes.json().catch(() => null);
  const rawCookie =
    typeof loginRes.headers.getSetCookie === 'function'
      ? loginRes.headers.getSetCookie()[0]
      : loginRes.headers.get('set-cookie');
  const cookie = String(rawCookie || '').split(';')[0];
  check('Login retorna sessão válida', loginRes.status === 200 && loginData?.ok === true && cookie.startsWith('segurocrm_session='));

  async function req(method, route, body) {
    const headers = { Cookie: cookie };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + route, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    return { status: res.status, data };
  }

  // 1. Cadastro de cliente com primeira apólice já usando forma de pagamento e parcelas
  const createClient = await req('POST', '/api/clients', {
    name: 'Clínica Sorriso Ltda',
    cpf: '12.345.678/0001-99',
    phone: '(11) 99999-1111',
    email: 'contato@clinicasorriso.com',
    birth_date: '1985-04-10',
    policy: {
      policy_number: 'DENT-1001',
      insurance_type: 'Dental PJ',
      insurer: 'Amil Dental',
      premium: '1290.50',
      payment_method: 'Boleto',
      installments: '12',
      start_date: '2026-12-01',
      renewal_date: '2027-12-01',
      status: 'Ativa',
      notes: 'Plano dental empresarial.',
    },
  });
  check('Migração automática permite cadastrar cliente após atualizar banco antigo', createClient.status === 201, `status ${createClient.status}`);
  const clientId = createClient.data?.id;
  check(
    'Primeira apólice salva forma de pagamento e parcelas',
    createClient.data?.next_renewal?.payment_method === 'Boleto' && createClient.data?.next_renewal?.installments === 12,
    JSON.stringify(createClient.data?.next_renewal)
  );
  check(
    'Tipo de seguro Dental PJ é aceito no cadastro',
    createClient.data?.next_renewal?.insurance_type === 'Dental PJ' && createClient.data?.next_renewal?.insurer === 'Amil Dental',
    JSON.stringify(createClient.data?.next_renewal)
  );

  const detail1 = await req('GET', `/api/clients/${clientId}`);
  const firstPolicy = detail1.data?.policies?.[0];
  check(
    'Detalhe do cliente retorna pagamento da apólice',
    detail1.status === 200 &&
      firstPolicy?.payment_method === 'Boleto' &&
      firstPolicy?.installments === 12 &&
      firstPolicy?.insurance_type === 'Dental PJ',
    JSON.stringify(firstPolicy)
  );
  const firstPolicyId = firstPolicy?.id;

  // 2. Adicionar segunda apólice com Cartão de débito e tipo Dental PF
  const addPolicy = await req('POST', `/api/clients/${clientId}/policies`, {
    policy_number: 'DENT-2002',
    insurance_type: 'Dental PF',
    insurer: 'Odonto Company',
    premium: 780,
    payment_method: 'Cartão de débito',
    installments: '6',
    start_date: '2026-12-15',
    renewal_date: '2027-06-15',
    status: 'Ativa',
    notes: '',
  });
  check(
    'Adicionar apólice salva cartão de débito e converte parcelas para número',
    addPolicy.status === 201 &&
      addPolicy.data?.payment_method === 'Cartão de débito' &&
      addPolicy.data?.installments === 6 &&
      addPolicy.data?.insurance_type === 'Dental PF',
    JSON.stringify(addPolicy.data)
  );
  const secondPolicyId = addPolicy.data?.id;

  // 3. Editar apólice alterando pagamento e parcelas
  const editPolicy = await req('PUT', `/api/policies/${secondPolicyId}`, {
    policy_number: 'DENT-2002',
    insurance_type: 'Dental PF',
    insurer: 'Odonto Company',
    premium: 780,
    payment_method: 'Pix',
    installments: '3',
    start_date: '2026-12-15',
    renewal_date: '2027-06-15',
    status: 'Ativa',
    notes: 'Pagamento via Pix.',
  });
  check(
    'Editar apólice atualiza forma de pagamento e parcelas',
    editPolicy.status === 200 && editPolicy.data?.payment_method === 'Pix' && editPolicy.data?.installments === 3,
    JSON.stringify(editPolicy.data)
  );

  // 4. Compatibilidade: apólice sem pagamento/parcelas continua aceita
  const noPayment = await req('POST', `/api/clients/${clientId}/policies`, {
    policy_number: 'AUTO-3003',
    insurance_type: 'Auto',
    insurer: 'Porto Seguro',
    premium: 2100,
    start_date: '2026-12-10',
    renewal_date: '2027-03-10',
    status: 'Ativa',
  });
  check(
    'Forma de pagamento e parcelas são opcionais',
    noPayment.status === 201 && noPayment.data?.payment_method === null && noPayment.data?.installments === null,
    JSON.stringify(noPayment.data)
  );
  const thirdPolicyId = noPayment.data?.id;

  // 5. Validação de parcelas inválidas
  for (const [label, value] of [
    ['zero', 0],
    ['decimal', 2.5],
    ['texto', 'abc'],
    ['acima do limite', 361],
  ]) {
    const bad = await req('POST', `/api/clients/${clientId}/policies`, {
      policy_number: `BAD-${label}`,
      insurance_type: 'Auto',
      insurer: 'Teste',
      renewal_date: '2027-04-01',
      installments: value,
    });
    check(
      `Rejeita parcelas inválidas (${label})`,
      bad.status === 400 && /parcelas/i.test(bad.data?.error || ''),
      JSON.stringify(bad)
    );
  }

  // 6. Busca de clientes encontra por forma de pagamento e tipo de seguro
  const searchBoleto = await req('GET', '/api/clients?search=Boleto');
  check(
    'Busca de clientes encontra por forma de pagamento',
    searchBoleto.status === 200 && Array.isArray(searchBoleto.data) && searchBoleto.data.some((c) => c.id === clientId),
    JSON.stringify(searchBoleto.data)
  );
  const searchType = await req('GET', '/api/clients?search=Dental%20PF');
  check(
    'Busca de clientes encontra por tipo de seguro',
    searchType.status === 200 && Array.isArray(searchType.data) && searchType.data.some((c) => c.id === clientId),
    JSON.stringify(searchType.data)
  );

  // 7. Filtro de apólices por forma de pagamento
  const boletoPolicies = await req('GET', '/api/policies?payment_method=boleto');
  check(
    'Filtro /api/policies?payment_method=Boleto retorna apenas apólices em boleto',
    boletoPolicies.status === 200 &&
      boletoPolicies.data.length === 1 &&
      boletoPolicies.data[0].policy_number === 'DENT-1001' &&
      boletoPolicies.data[0].payment_method === 'Boleto',
    JSON.stringify(boletoPolicies.data)
  );

  // 8. Dashboard lista clientes/apólices no boleto
  const dash1 = await req('GET', '/api/dashboard');
  const boleto1 = dash1.data?.boleto_policies || [];
  check(
    'Dashboard conta clientes e apólices ativas no boleto',
    dash1.status === 200 &&
      dash1.data.stats?.boleto_clients === 1 &&
      dash1.data.stats?.boleto_active_policies === 1 &&
      boleto1.length === 1,
    JSON.stringify(dash1.data?.stats)
  );
  check(
    'Dashboard traz seguradora, tipo de seguro e parcelas do boleto',
    boleto1[0]?.policy_number === 'DENT-1001' &&
      boleto1[0]?.insurer === 'Amil Dental' &&
      boleto1[0]?.insurance_type === 'Dental PJ' &&
      boleto1[0]?.installments === 12 &&
      boleto1[0]?.client_name === 'Clínica Sorriso Ltda' &&
      typeof boleto1[0]?.days_until === 'number',
    JSON.stringify(boleto1[0])
  );

  // 9. Segunda apólice do mesmo cliente também no boleto: conta cliente uma vez só
  const editToBoleto = await req('PUT', `/api/policies/${secondPolicyId}`, {
    policy_number: 'DENT-2002',
    insurance_type: 'Dental PF',
    insurer: 'Odonto Company',
    premium: 780,
    payment_method: 'Boleto',
    installments: '4',
    start_date: '2026-12-15',
    renewal_date: '2027-06-15',
    status: 'Ativa',
    notes: '',
  });
  check(
    'Atualiza apólice para boleto com novas parcelas',
    editToBoleto.status === 200 && editToBoleto.data?.payment_method === 'Boleto' && editToBoleto.data?.installments === 4,
    JSON.stringify(editToBoleto.data)
  );

  // 10. Apólice cancelada em boleto não entra nos totais ativos do dashboard
  const cancelThird = await req('PUT', `/api/policies/${thirdPolicyId}`, {
    policy_number: 'AUTO-3003',
    insurance_type: 'Auto',
    insurer: 'Porto Seguro',
    premium: 2100,
    payment_method: 'Boleto',
    installments: 1,
    start_date: '2026-12-10',
    renewal_date: '2027-03-10',
    status: 'Cancelada',
  });
  check('Cancela apólice mantendo pagamento em boleto', cancelThird.status === 200 && cancelThird.data?.status === 'Cancelada');

  const dash2 = await req('GET', '/api/dashboard');
  const boleto2 = dash2.data?.boleto_policies || [];
  check(
    'Dashboard conta 1 cliente para 2 apólices ativas no boleto e ignora cancelada',
    dash2.status === 200 &&
      dash2.data.stats?.boleto_clients === 1 &&
      dash2.data.stats?.boleto_active_policies === 2 &&
      boleto2.length === 2 &&
      boleto2.every((p) => p.status === 'Ativa' && p.payment_method === 'Boleto') &&
      boleto2.every((p) => p.policy_number !== 'AUTO-3003'),
    JSON.stringify({ stats: dash2.data?.stats, policies: boleto2.map((p) => p.policy_number) })
  );

  check('Apólice original permanece no boleto', Boolean(firstPolicyId) && boleto2.some((p) => p.id === firstPolicyId));
}

main()
  .catch((err) => {
    console.error(err);
    if (output) console.error('\nSaída do servidor:\n' + output);
    results.push({ name: 'Execução dos testes', ok: false });
  })
  .finally(async () => {
    await stopChild(child);
    const failures = results.filter((r) => !r.ok).length;
    try {
      fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
    } catch (_) {
      /* pasta temporária do sistema: o SO limpa depois */
    }
    console.log(failures ? `\n${failures} teste(s) falharam.` : `\nTodos os ${results.length} testes de pagamentos passaram.`);
    process.exit(failures ? 1 : 0);
  });
