/*
 * Gera a versão portátil para Windows em dist\SeguroCRM-Teste e dist\SeguroCRM-Teste.zip:
 * aplicação + dependências de produção + Node.js portátil + atalhos .bat + LEIA-ME.
 *
 * Uso: npm run package:win
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const NAME = 'SeguroCRM-Teste';
const OUT = path.join(DIST, NAME);
const ZIP = path.join(DIST, `${NAME}.zip`);

const APP_FILES = ['server.js', 'db.js', 'auth.js', 'extractor.js', 'seed.js', 'package.json', 'package-lock.json'];
const PACKAGING_FILES = [
  'iniciar.js',
  'backup.js',
  'Iniciar CRM.bat',
  'Popular dados de exemplo.bat',
  'Fazer backup dos dados.bat',
];

function step(message) {
  console.log(`\n==> ${message}`);
}

function copyFile(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function run(cmd, args, options = {}) {
  return execFileSync(cmd, args, { stdio: 'inherit', ...options });
}

if (process.platform !== 'win32') {
  throw new Error('Este pacote deve ser gerado no Windows (para copiar o node.exe).');
}
if (Number(process.versions.node.split('.')[0]) < 24) {
  throw new Error(`Node.js 24+ é necessário para gerar o pacote (atual: ${process.version}).`);
}

step('Limpando dist/');
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

step('Copiando aplicação');
for (const file of APP_FILES) {
  copyFile(path.join(ROOT, file), path.join(OUT, file));
}
fs.cpSync(path.join(ROOT, 'public'), path.join(OUT, 'public'), { recursive: true });

step('Copiando arquivos da versão portátil');
for (const file of PACKAGING_FILES) {
  copyFile(path.join(ROOT, 'packaging', file), path.join(OUT, file));
}
const readme = fs
  .readFileSync(path.join(ROOT, 'packaging', 'LEIA-ME.txt'), 'utf8')
  .replace(/^\uFEFF/, '');
// BOM para o Bloco de Notas do Windows exibir os acentos corretamente.
fs.writeFileSync(path.join(OUT, 'LEIA-ME.txt'), `\uFEFF${readme}`, 'utf8');

step('Instalando dependências de produção');
const npmCli = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
if (fs.existsSync(npmCli)) {
  run(process.execPath, [npmCli, 'ci', '--omit=dev', '--no-audit', '--no-fund'], { cwd: OUT });
} else {
  run(`npm ci --omit=dev --no-audit --no-fund`, [], { cwd: OUT, shell: true });
}

step('Copiando Node.js portátil');
copyFile(process.execPath, path.join(OUT, 'node', 'node.exe'));
copyFile(path.join(ROOT, 'licenses', 'Node.js-LICENSE.txt'), path.join(OUT, 'node', 'LICENSE'));

// A pasta data/ é criada no primeiro uso pelo db.js; criamos vazia para ficar visível no pacote.
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });

step('Gerando ZIP');
fs.rmSync(ZIP, { force: true });
let zipped = false;
try {
  run('tar', ['-a', '-c', '-f', ZIP, '-C', DIST, NAME]);
  zipped = true;
} catch (err) {
  console.warn('tar indisponível; usando Compress-Archive (pode demorar mais)...');
}
if (!zipped) {
  const escapedOut = OUT.replace(/'/g, "''");
  const escapedZip = ZIP.replace(/'/g, "''");
  run('powershell', [
    '-NoProfile',
    '-Command',
    `Compress-Archive -Path '${escapedOut}' -DestinationPath '${escapedZip}' -Force`,
  ]);
}

const zipBytes = fs.statSync(ZIP).size;
const sha256 = crypto.createHash('sha256').update(fs.readFileSync(ZIP)).digest('hex');
fs.writeFileSync(`${ZIP}.sha256`, `${sha256}  ${path.basename(ZIP)}\n`, 'utf8');

console.log(`\nPacote pronto: ${ZIP}`);
console.log(`Tamanho: ${(zipBytes / 1024 / 1024).toFixed(1)} MB`);
console.log(`SHA-256: ${sha256}`);
