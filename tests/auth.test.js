/* Testes da autenticação: usuário padrão, senha (scrypt), sessões e troca de senha. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Banco isolado em pasta temporária (não toca no data/crm.db real)
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'segurocrm-auth-'));
process.env.DB_PATH = path.join(TMP, 'auth-test.db');
process.env.ADMIN_PASSWORD = 'SenhaTeste123';

const auth = require('../auth.js');
const { db } = require('../db.js');

function cleanup() {
  try {
    db.close();
  } catch (_) {
    /* já fechado */
  }
  try {
    fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  } catch (_) {
    /* pasta temporária do sistema: o SO limpa depois */
  }
}

const results = [];
function check(name, condition, detail) {
  results.push({ name, ok: Boolean(condition) });
  if (condition) {
    console.log(`OK      ${name}`);
  } else {
    console.log(`FALHOU  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

(async () => {
  // 1. Criação do administrador padrão
  const seeded = auth.ensureDefaultAdmin();
  check('Cria administrador padrão quando não há usuários', seeded && seeded.username === 'admin');
  check('Usa a senha definida em ADMIN_PASSWORD', seeded && seeded.password === 'SenhaTeste123');
  check('Não recria usuário quando já existe', auth.ensureDefaultAdmin() === null);
  check('Constante de senha padrão é admin123', auth.DEFAULT_ADMIN.password === 'admin123');

  // 2. Login
  const ok = auth.authenticate('admin', 'SenhaTeste123');
  check('Autentica com usuário e senha corretos', ok && ok.username === 'admin' && ok.role === 'admin');
  check('Marca senha padrão como pendente de troca', ok && ok.must_change_password === true);
  check('Ignora diferença de maiúsculas no usuário', Boolean(auth.authenticate('ADMIN', 'SenhaTeste123')));
  check('Rejeita senha incorreta', auth.authenticate('admin', 'errada') === null);
  check('Rejeita usuário inexistente', auth.authenticate('ninguem', 'SenhaTeste123') === null);

  // 3. Sessões
  const token = auth.createSession(ok.id);
  check('Sessão criada é válida', auth.getSessionUser(token)?.username === 'admin');
  check('Token inválido não retorna usuário', auth.getSessionUser('token-falso') === null);
  check('Token vazio não retorna usuário', auth.getSessionUser('') === null);
  auth.deleteSession(token);
  check('Sessão removida deixa de ser válida', auth.getSessionUser(token) === null);

  // 4. Troca de senha
  check('Rejeita troca com senha atual errada', "error" in auth.changePassword(ok.id, 'errada', 'NovaSenha123'));
  check('Rejeita nova senha curta', "error" in auth.changePassword(ok.id, 'SenhaTeste123', 'curta1'));
  check('Rejeita nova senha sem número', "error" in auth.changePassword(ok.id, 'SenhaTeste123', 'somenteletras'));
  check('Rejeita nova senha sem letra', "error" in auth.changePassword(ok.id, 'SenhaTeste123', '12345678'));
  check('Rejeita nova senha igual à atual', "error" in auth.changePassword(ok.id, 'SenhaTeste123', 'SenhaTeste123'));

  const changed = auth.changePassword(ok.id, 'SenhaTeste123', 'NovaSenha456');
  check('Aceita troca de senha válida', changed.ok === true);
  check('Senha antiga deixa de funcionar', auth.authenticate('admin', 'SenhaTeste123') === null);
  const after = auth.authenticate('admin', 'NovaSenha456');
  check('Senha nova passa a funcionar', after && after.username === 'admin');
  check('Troca de senha limpa o aviso de senha padrão', after && after.must_change_password === false);

  // 5. Troca de senha derruba sessões antigas (fica só a atual)
  const tokenA = auth.createSession(after.id);
  const tokenB = auth.createSession(after.id);
  auth.changePassword(after.id, 'NovaSenha456', 'OutraSenha789');
  // Simula o endpoint: mantém a sessão atual e apaga as demais
  auth.deleteOtherSessions(after.id, tokenB);
  check('Sessão atual permanece ativa', auth.getSessionUser(tokenB)?.username === 'admin');
  check('Outras sessões são encerradas', auth.getSessionUser(tokenA) === null);

  const failures = results.filter((r) => !r.ok).length;
  cleanup();
  console.log(failures ? `\n${failures} teste(s) falharam.` : `\nTodos os ${results.length} testes de autenticação passaram.`);
  process.exit(failures ? 1 : 0);
})().catch((err) => {
  console.error(err);
  cleanup();
  process.exit(1);
});
