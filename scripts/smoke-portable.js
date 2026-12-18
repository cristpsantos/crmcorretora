/*
 * Verificação do pacote portátil Windows:
 * extrai o ZIP para uma pasta temporária (como o corretor faria), roda os .bat de seed e backup,
 * inicia o sistema com o node.exe embutido (testando o desvio de porta ocupada) e exercita a API.
 *
 * Uso: npm run package:check  (ou: node scripts/smoke-portable.js caminho\do\pacote.zip)
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');
const { execFileSync, spawn, spawnSync } = require('child_process');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.resolve(__dirname, '..');
const ZIP = path.resolve(process.argv[2] || path.join(ROOT, 'dist', 'SeguroCRM-Teste.zip'));
const NAME = 'SeguroCRM-Teste';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'segurocrm-portable-'));
const APP = path.join(TMP, NAME);

const results = [];
function check(name, condition, detail) {
  results.push({ name, ok: Boolean(condition) });
  if (condition) {
    console.log(`OK      ${name}`);
  } else {
    console.log(`FALHOU  ${name}${detail !== undefined ? ` - ${detail}` : ''}`);
  }
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function portFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.once('listening', () => srv.close(() => resolve(true)));
    srv.listen(port, '127.0.0.1');
  });
}

async function findPortPair(start) {
  for (let port = start; port < start + 300; port++) {
    if ((await portFree(port)) && (await portFree(port + 1))) return port;
  }
  throw new Error('Nenhum par de portas livres encontrado.');
}

function extractZip(zip, dest) {
  try {
    execFileSync('tar', ['-xf', zip, '-C', dest], { stdio: 'inherit' });
  } catch (_) {
    const escapedZip = zip.replace(/'/g, "''");
    const escapedDest = dest.replace(/'/g, "''");
    execFileSync('powershell', [
      '-NoProfile',
      '-Command',
      `Expand-Archive -LiteralPath '${escapedZip}' -DestinationPath '${escapedDest}' -Force`,
    ], { stdio: 'inherit' });
  }
}

function runBat(batName) {
  return spawnSync('cmd', ['/c', path.join(APP, batName)], {
    cwd: APP,
    input: '\r\n',
    encoding: 'latin1',
    timeout: 60000,
  });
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

async function waitForHealth(base, child, getOutput) {
  const start = Date.now();
  while (Date.now() - start < 20000) {
    if (child.exitCode !== null) {
      throw new Error(`Servidor encerrou antes de responder (codigo ${child.exitCode}). ${getOutput()}`);
    }
    try {
      const res = await fetch(`${base}/api/health`);
      if (res.ok) return;
    } catch (_) {
      /* ainda subindo */
    }
    await delay(200);
  }
  throw new Error(`Servidor nao respondeu a tempo. ${getOutput()}`);
}

let child = null;
let output = '';
let blocker = null;

async function main() {
  check('ZIP do pacote existe', fs.existsSync(ZIP), ZIP);

  extractZip(ZIP, TMP);

  const expected = [
    'Iniciar CRM.bat',
    'Popular dados de exemplo.bat',
    'Fazer backup dos dados.bat',
    'LEIA-ME.txt',
    'iniciar.js',
    'backup.js',
    'server.js',
    'public/index.html',
    'public/app.js',
    'node/node.exe',
    'node/LICENSE',
    path.join('node_modules', 'express', 'package.json'),
  ];
  const missing = expected.filter((f) => !fs.existsSync(path.join(APP, f)));
  check('Pacote extraido contem todos os arquivos esperados', missing.length === 0, missing.join(', '));
  check('Dependencias de desenvolvimento (pdfkit) ficaram fora', !fs.existsSync(path.join(APP, 'node_modules', 'pdfkit')));
  const leiaMe = fs.readFileSync(path.join(APP, 'LEIA-ME.txt'), 'utf8');
  check('LEIA-ME esta com BOM UTF-8 e instrucoes principais', leiaMe.charCodeAt(0) === 0xfeff && leiaMe.includes('Iniciar CRM.bat') && leiaMe.includes('admin123'));

  const nodeExe = path.join(APP, 'node', 'node.exe');
  const version = execFileSync(nodeExe, ['--version'], { encoding: 'utf8' }).trim();
  check('Node embutido e 24.x', /^v24\./.test(version), version);

  // 1. Seed pelo atalho .bat, em banco vazio
  const seedRun = runBat('Popular dados de exemplo.bat');
  const seedDb = new DatabaseSync(path.join(APP, 'data', 'crm.db'));
  const seedCounts = seedDb.prepare('SELECT (SELECT COUNT(*) FROM clients) AS clients, (SELECT COUNT(*) FROM policies) AS policies').get();
  seedDb.close();
  check('Atalho de dados de exemplo roda e cria 6 clientes / 7 apolices', seedRun.status === 0 && seedCounts.clients === 6 && seedCounts.policies === 7, JSON.stringify(seedCounts));

  // 2. Servidor com node embutido: porta preferida ocupada deve cair para a proxima livre
  const blockedPort = await findPortPair(4300 + Math.floor(Math.random() * 200));
  const base = `http://127.0.0.1:${blockedPort + 1}`;

  blocker = net.createServer();
  await new Promise((resolve, reject) => {
    blocker.once('error', reject);
    blocker.listen(blockedPort, '127.0.0.1', resolve);
  });

  child = spawn(nodeExe, [path.join(APP, 'iniciar.js')], {
    cwd: APP,
    env: { ...process.env, PORT: String(blockedPort), SEGUROCRM_NO_BROWSER: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (chunk) => {
    output += chunk.toString();
  });
  child.stderr.on('data', (chunk) => {
    output += chunk.toString();
  });

  await waitForHealth(base, child, () => output);
  check('Iniciar.js desvia para a porta livre seguinte quando a porta padrao esta ocupada', output.includes(`usando a porta ${blockedPort + 1}`), output.trim());

  // 3. Login com administrador padrao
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
  check('Login admin/admin123 funciona', loginRes.status === 200 && loginData?.ok === true && cookie.startsWith('segurocrm_session='));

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

  // 4. Dashboard e filtro de boletos com os dados de exemplo
  const dash = await req('GET', '/api/dashboard');
  const boletoList = await req('GET', '/api/policies?payment_method=Boleto');
  const allPolicies = await req('GET', '/api/policies');
  check(
    'Dashboard de boletos conta 4 clientes e 4 apolices ativas do seed',
    dash.status === 200 && dash.data?.stats?.boleto_clients === 4 && dash.data?.stats?.boleto_active_policies === 4,
    JSON.stringify(dash.data?.stats)
  );
  check(
    'Filtro de boletos retorna 4 apolices, todas em Boleto',
    boletoList.status === 200 &&
      Array.isArray(boletoList.data) &&
      boletoList.data.length === 4 &&
      boletoList.data.every((p) => p.payment_method === 'Boleto' && p.status === 'Ativa'),
    JSON.stringify(boletoList.data?.map((p) => p.policy_number))
  );
  check('Lista completa traz as 7 apolices do seed', allPolicies.status === 200 && Array.isArray(allPolicies.data) && allPolicies.data.length === 7);

  // 5. Cadastro de cliente com apolice Dental PJ em boleto parcelado
  const created = await req('POST', '/api/clients', {
    name: 'Clinica Sorriso Ltda',
    cpf: '12.345.678/0001-99',
    phone: '(62) 99999-0000',
    policy: {
      policy_number: 'DENT-9001',
      insurance_type: 'Dental PJ',
      insurer: 'Amil Dental',
      premium: 480.5,
      payment_method: 'Boleto',
      installments: '12',
      start_date: '2026-12-01',
      renewal_date: '2027-12-01',
      status: 'Ativa',
    },
  });
  const clientId = created.data?.id;
  check('Cadastro de cliente com apolice Dental PJ em boleto funciona', created.status < 300 && Boolean(clientId), JSON.stringify(created.data));

  const detail = await req('GET', `/api/clients/${clientId}`);
  const firstPolicy = detail.data?.policies?.[0];
  check(
    'Detalhe do cliente traz pagamento, parcelas e tipo Dental PJ',
    detail.status === 200 &&
      firstPolicy?.payment_method === 'Boleto' &&
      firstPolicy?.installments === 12 &&
      firstPolicy?.insurance_type === 'Dental PJ',
    JSON.stringify(firstPolicy)
  );

  const badInstallments = await req('POST', `/api/clients/${clientId}/policies`, {
    policy_number: 'DENT-9002',
    insurance_type: 'Dental PF',
    renewal_date: '2027-12-01',
    payment_method: 'Pix',
    installments: 0,
  });
  check('Parcelas invalidas (0) sao rejeitadas', badInstallments.status === 400, `status ${badInstallments.status}`);

  const dentalPF = await req('POST', '/api/clients', {
    name: 'Maria Odontologia PF',
    policy: {
      policy_number: 'DENT-9003',
      insurance_type: 'Dental PF',
      insurer: 'Odonto Company',
      payment_method: 'Pix',
      installments: 1,
      renewal_date: '2027-06-01',
      status: 'Ativa',
    },
  });
  const search = await req('GET', '/api/clients?search=Dental%20PF');
  check(
    'Tipo Dental PF e aceito e encontrado pela busca',
    dentalPF.status < 300 && search.status === 200 && Array.isArray(search.data) && search.data.some((c) => c.name === 'Maria Odontologia PF'),
    JSON.stringify(search.data?.map((c) => c.name))
  );

  const dashAfter = await req('GET', '/api/dashboard');
  check(
    'Dashboard atualiza para 5 clientes/5 apolices ativas em boleto',
    dashAfter.status === 200 && dashAfter.data?.stats?.boleto_clients === 5 && dashAfter.data?.stats?.boleto_active_policies === 5,
    JSON.stringify(dashAfter.data?.stats)
  );

  // 6. Backup pelo atalho .bat, com o sistema aberto
  const backupRun = runBat('Fazer backup dos dados.bat');
  const backupDir = path.join(APP, 'backups');
  const backupFiles = fs.existsSync(backupDir) ? fs.readdirSync(backupDir).filter((f) => f.endsWith('.db')) : [];
  let backupOk = false;
  if (backupFiles.length === 1) {
    const bdb = new DatabaseSync(path.join(backupDir, backupFiles[0]));
    const integrity = bdb.prepare('PRAGMA integrity_check').get();
    const count = bdb.prepare('SELECT COUNT(*) AS n FROM clients').get().n;
    bdb.close();
    backupOk = Object.values(integrity)[0] === 'ok' && count === 8;
  }
  check('Backup gera arquivo .db integro com os 8 clientes', backupRun.status === 0 && backupOk, `${backupRun.stdout || ''} ${backupRun.stderr || ''}`.trim());

  // 7. Nada de PDF/anexos gravados no pacote
  const dataEntries = fs.readdirSync(path.join(APP, 'data'));
  const allowedData = dataEntries.every((f) => /^crm\.db(-wal|-shm)?$/.test(f));
  check('Pasta data contem apenas o banco SQLite (sem PDFs/anexos)', allowedData && !fs.existsSync(path.join(APP, 'uploads')), dataEntries.join(', '));
}

main()
  .catch((err) => {
    check('Execucao completa da verificacao', false, err.message);
  })
  .finally(async () => {
    await stopChild(child);
    if (blocker) {
      await new Promise((resolve) => blocker.close(resolve));
    }
    try {
      fs.rmSync(TMP, { recursive: true, force: true });
    } catch (_) {
      /* arquivo ainda em uso no Windows; pasta temporaria fica para tras */
    }
    const failed = results.filter((r) => !r.ok).length;
    console.log(`\n${results.length - failed} de ${results.length} verificacoes passaram.`);
    process.exitCode = failed === 0 ? 0 : 1;
  });
