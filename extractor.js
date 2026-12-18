/* ==========================================================================
   Extrator de dados de apólices em PDF
   Lê o texto do PDF (pdf.js) e interpreta os campos com padrões flexíveis,
   já que cada seguradora usa um layout diferente.
   ========================================================================== */

const PDF_MAX_PAGES = 8;

/* ------------------------------------------------------------------ */
/* 1) Extração do texto do PDF (com posição dos itens)                 */
/* ------------------------------------------------------------------ */

function buildPageText(items) {
  const parts = [];
  for (const it of items) {
    if (!it || typeof it.str !== 'string') continue;
    const str = it.str.replace(/[ \t]+/g, ' ').trim();
    if (!str) continue;
    const tr = it.transform || [1, 0, 0, 1, 0, 0];
    parts.push({
      str,
      x: Number.isFinite(tr[4]) ? tr[4] : 0,
      y: Number.isFinite(tr[5]) ? tr[5] : 0,
      w: Number.isFinite(it.width) ? it.width : str.length * 4.5,
    });
  }

  // Agrupa itens na mesma linha (mesmo y) e ordena por x
  parts.sort((a, b) => (Math.abs(a.y - b.y) > 2.5 ? b.y - a.y : a.x - b.x));

  const lines = [];
  let current = null;
  for (const p of parts) {
    if (!current || Math.abs(current.y - p.y) > 3) {
      current = { y: p.y, items: [] };
      lines.push(current);
    }
    current.items.push(p);
  }

  const out = [];
  for (const line of lines) {
    line.items.sort((a, b) => a.x - b.x);
    let text = '';
    let prevEnd = null;
    for (const item of line.items) {
      if (prevEnd === null) {
        text += item.str;
      } else {
        const gap = item.x - prevEnd;
        if (gap > 24) text += '  ' + item.str; // separação entre colunas
        else if (gap > 1.5) text += ' ' + item.str;
        else text += item.str;
      }
      prevEnd = item.x + item.w;
    }
    if (text.trim()) out.push(text.replace(/\s+$/, ''));
  }
  return out.join('\n');
}

async function extractPdfText(buffer) {
  let pdfjs;
  try {
    pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  } catch (_) {
    throw new Error('Módulo de leitura de PDF indisponível no servidor. Execute "npm install" e tente novamente.');
  }

  const data = new Uint8Array(buffer);
  const loadingTask = pdfjs.getDocument({
    data,
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
    verbosity: 0,
  });

  let pdf;
  try {
    pdf = await loadingTask.promise;
  } catch (err) {
    if (err && (err.name === 'PasswordException' || /password/i.test(String(err && err.message)))) {
      throw new Error('Este PDF está protegido por senha. Remova a proteção e tente novamente.');
    }
    throw new Error('Não foi possível abrir o PDF. Verifique se o arquivo é um PDF válido.');
  }

  try {
    const pages = [];
    const total = Math.min(pdf.numPages || 1, PDF_MAX_PAGES);
    for (let p = 1; p <= total; p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      pages.push(buildPageText(tc.items || []));
    }
    return pages.join('\n');
  } finally {
    try {
      await loadingTask.destroy();
    } catch (_) {
      /* ignore */
    }
  }
}

/* ------------------------------------------------------------------ */
/* 2) Normalização (remove acentos preservando o tamanho do texto)     */
/*    Assim os índices do texto "dobrado" apontam para o texto original */
/* ------------------------------------------------------------------ */

const FOLD_MAP = {
  á: 'a', à: 'a', â: 'a', ã: 'a', ä: 'a', å: 'a', Á: 'A', À: 'A', Â: 'A', Ã: 'A', Ä: 'A', Å: 'A',
  é: 'e', è: 'e', ê: 'e', ë: 'e', É: 'E', È: 'E', Ê: 'E', Ë: 'E',
  í: 'i', ì: 'i', î: 'i', ï: 'i', Í: 'I', Ì: 'I', Î: 'I', Ï: 'I',
  ó: 'o', ò: 'o', ô: 'o', õ: 'o', ö: 'o', Ó: 'O', Ò: 'O', Ô: 'O', Õ: 'O', Ö: 'O',
  ú: 'u', ù: 'u', û: 'u', ü: 'u', Ú: 'U', Ù: 'U', Û: 'U', Ü: 'U',
  ç: 'c', Ç: 'C', ñ: 'n', Ñ: 'N', ý: 'y', Ý: 'Y',
  'º': 'o', '°': 'o', 'ª': 'a', '–': '-', '—': '-', '−': '-', '\u00a0': ' ', '\u200b': ' ',
};

function normalizeText(s) {
  return String(s || '').replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(/\u00a0/g, ' ').replace(/\u200b/g, ' ');
}

function foldText(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    out += FOLD_MAP[ch] !== undefined ? FOLD_MAP[ch] : ch;
  }
  return out;
}

function cleanSpaces(s) {
  return String(s || '')
    .replace(/[ \t]+/g, ' ')
    .replace(/^[\s:;,\-–—]+|[\s:;,\-–—]+$/g, '')
    .trim();
}

/* ------------------------------------------------------------------ */
/* 3) Datas e dinheiro                                                 */
/* ------------------------------------------------------------------ */

const MONTH_LIST = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MONTH_NAMES = `(?:${MONTH_LIST.join('|')})`;
const DATE_SRC = `(?:\\d{1,2}\\s*[\\/\\-.]\\s*\\d{1,2}\\s*[\\/\\-.]\\s*\\d{2,4}|\\d{1,2}\\s+de\\s+${MONTH_NAMES}\\s+de\\s+\\d{4})`;

function parseDate(token, forBirth) {
  const t = foldText(String(token || '')).toLowerCase().replace(/\s+/g, ' ').trim();
  let d;
  let m;
  let y;
  let mm;
  if ((mm = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t))) {
    y = Number(mm[1]);
    m = Number(mm[2]);
    d = Number(mm[3]);
  } else if ((mm = /^(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{2,4})$/.exec(t))) {
    d = Number(mm[1]);
    m = Number(mm[2]);
    y = Number(mm[3]);
  } else if ((mm = /^(\d{1,2}) de ([a-z]+) de (\d{4})$/.exec(t))) {
    const idx = MONTH_LIST.indexOf(mm[2]);
    if (idx < 0) return null;
    d = Number(mm[1]);
    m = idx + 1;
    y = Number(mm[3]);
  } else {
    return null;
  }
  if (y < 100) {
    if (forBirth) y = y > 30 ? 1900 + y : 2000 + y;
    else y = 2000 + y;
  }
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function addOneYear(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetYear = y + 1;
  const isLeap = (targetYear % 4 === 0 && targetYear % 100 !== 0) || targetYear % 400 === 0;
  const day = m === 2 && d === 29 && !isLeap ? 28 : d;
  const p = (v) => String(v).padStart(2, '0');
  return `${targetYear}-${p(m)}-${p(day)}`;
}

function toMoney(raw) {
  let s = String(raw || '').replace(/[^\d.,]/g, '');
  if (!s || !/\d/.test(s)) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  if (!Number.isFinite(n) || n <= 0 || n > 1e9) return null;
  return Math.round(n * 100) / 100;
}

/* ------------------------------------------------------------------ */
/* 4) Busca com padrões (regex sobre texto dobrado, valor no original) */
/* ------------------------------------------------------------------ */

function sliceGroup(orig, m, group) {
  const idx = m.indices && m.indices[group];
  if (!idx) return '';
  return orig.slice(idx[0], idx[1]);
}

function runPatterns(orig, foldedLower, patterns, validate) {
  for (const p of patterns) {
    const src = typeof p === 'string' ? p : p.source;
    const rx = new RegExp(src, 'gd');
    let m;
    let guard = 0;
    while ((m = rx.exec(foldedLower)) && guard++ < 300) {
      const raw = sliceGroup(orig, m, 1);
      const after = foldedLower.slice(rx.lastIndex, rx.lastIndex + 12);
      const value = validate(raw, { match: m, after, orig, foldedLower });
      if (value !== null && value !== undefined && value !== '') return value;
      if (m[0].length === 0) rx.lastIndex++;
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* 5) Validadores e formatadores de cada campo                         */
/* ------------------------------------------------------------------ */

const NAME_STOP_WORDS = new Set([
  'nome', 'segurado', 'segurada', 'proponente', 'tomador', 'cliente', 'completo', 'principal',
  'beneficiario', 'beneficiária', 'beneficiaria', 'titular', 'condutor',
  'cpf', 'cnpj', 'rg', 'apolice', 'proposta', 'certificado', 'telefone', 'celular', 'fone',
  'email', 'endereco', 'nascimento', 'data', 'vigencia', 'inicio', 'termino', 'premio',
  'valor', 'seguradora', 'corretor', 'corretora', 'observacoes', 'status', 'situacao', 'ramo',
  'tipo', 'seguro', 'seguros', 'plano', 'numero', 'n', 'o',
]);

const LABEL_CUT_RE = /\b(?:cpf|cnpj|rg|data\s+de\s+nascimento|data\s+nasc|data\s+de\s+inicio|data\s+de\s+termino|nascimento|e-?mail|telefone|celular|fone|endereco|cep|cidade|uf|apolice|proposta|certificado|vigencia|inicio|termino|premio|valor|seguradora|corretor|corretora|observacoes|sexo|estado\s+civil|profissao|placa|chassi|renavam|marca|modelo|ano|pagamento|parcela|forma\s+de\s+pagamento|susep|processo|ramo|tipo\s+de\s+seguro)\b/;

function cutAtLabels(raw) {
  const f = foldText(raw).toLowerCase();
  const m = LABEL_CUT_RE.exec(f);
  if (!m) return raw;
  return m.index === 0 ? '' : raw.slice(0, m.index);
}

function validateName(raw) {
  const cut = cutAtLabels(raw);
  const s = cleanSpaces(cut).replace(/^[.,;:\-\s]+|[.,;:\-\s]+$/g, '');
  if (s.length < 3 || s.length > 90) return null;
  const f = foldText(s).toLowerCase().replace(/\s+/g, ' ');
  if (!/^[a-z][a-z'.\- ]*$/.test(f)) return null;
  if (!/[a-z]{3}/.test(f)) return null;
  const words = f.split(' ');
  if (words.length === 1 && words[0].length < 3) return null;
  if (words.some((w) => NAME_STOP_WORDS.has(w))) return null;
  if (/(seguradora|companhia|corretora|corretor|telefone|celular|email|nascimento|endereco|apolice|vigencia|premio|cpf|cnpj|numero)/.test(f)) return null;
  return s;
}

function formatCpfCnpj(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  if (d.length === 11) {
    if (/^(\d)\1{10}$/.test(d)) return null;
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  }
  if (d.length === 14) {
    if (/^(\d)\1{13}$/.test(d)) return null;
    return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
  }
  return null;
}

function validateEmail(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._%+\-]*@[a-z0-9\-]+(\.[a-z0-9\-]+)+$/.test(foldText(s))) return null;
  return s.length <= 120 ? s : null;
}

function validatePhone(raw) {
  const s = cleanSpaces(raw);
  const digits = s.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) return null;
  if (/^(\d)\1+$/.test(digits)) return null;
  if (digits.length >= 10 && digits.slice(0, 2) === '00') return null;
  return s;
}

function validateBirthDate(raw) {
  const iso = parseDate(raw, true);
  if (!iso) return null;
  const year = Number(iso.slice(0, 4));
  const currentYear = new Date().getFullYear();
  if (year < 1900 || year > currentYear) return null;
  return iso;
}

function validateDate(raw) {
  return parseDate(raw, false);
}

function validateMoney(raw, ctx) {
  const s = String(raw || '');
  const after = (ctx && ctx.after) || '';
  // ignora "3x de R$ ..." (parcelamento) quando o número não tem centavos nem R$
  if (!/r\$/i.test(s) && !/[,.]\d{2}/.test(s) && /^x(?:\b|vezes|parcela)/i.test(after.trim())) return null;
  return toMoney(s);
}

function validatePolicyNumber(raw) {
  let s = String(raw || '').trim().replace(/[.,;:\-]+$/, '');
  if (s.length < 4 || s.length > 30) return null;
  const digits = (s.match(/\d/g) || []).length;
  if (digits < 3) return null;
  const f = foldText(s).toLowerCase();
  if (/^\d{4}$/.test(f) && Number(f) >= 1900 && Number(f) <= 2100) return null;
  if (/^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}$/.test(f)) return null;
  if (NAME_STOP_WORDS.has(f)) return null;
  return s;
}

const BLACKLIST_INSURER = new Set(['seguradora', 'responsavel', 'lider', 'operadora', 'companhia', 'cpf', 'cnpj', 'apolice', 'proposta', 'nome', 'data', 'vigencia', 'premio', 'endereco', 'telefone', 'email', 'susep', 'cliente', 'segurado']);

function validateInsurer(raw) {
  const cut = cutAtLabels(raw);
  const s = cleanSpaces(cut).replace(/^[.,;:\-\s]+|[.,;:\-\s]+$/g, '');
  if (s.length < 3 || s.length > 60) return null;
  const f = foldText(s).toLowerCase().replace(/\s+/g, ' ');
  if (!/^[a-z][a-z0-9&'.\- ]*$/.test(f)) return null;
  if (BLACKLIST_INSURER.has(f)) return null;
  if (/(cpf|cnpj|apolice|proposta|vigencia|premio|telefone|email|endereco|segurado|cliente)/.test(f)) return null;
  return s;
}

/* ------------------------------------------------------------------ */
/* 6) Padrões de cada campo (texto dobrado em minúsculas)              */
/* ------------------------------------------------------------------ */

const NAME_VALUE = `([a-z][a-z'.\\- ]{2,80})`;
const LOOSE_SEP = `\\s*[:\\-]?\\s*`;
const WEAK_SEP = `(?:\\s*[:\\-]\\s*|\\s{2,})`;

const NAME_PATTERNS = [
  `\\bnome\\s+(?:completo\\s+)?(?:do\\s+|da\\s+)?(?:segurado|segurada|proponente|tomador|cliente)(?![a-z])${LOOSE_SEP}${NAME_VALUE}`,
  `\\bnome\\s+completo(?![a-z])${LOOSE_SEP}${NAME_VALUE}`,
  `\\bsegurado(?:\\s+principal|\\(a\\)|a)?(?![a-z])${WEAK_SEP}${NAME_VALUE}`,
  `\\bproponente(?![a-z])${WEAK_SEP}${NAME_VALUE}`,
  `\\btomador(?![a-z])${WEAK_SEP}${NAME_VALUE}`,
  `\\bbeneficiario(?:\\s+titular)?(?![a-z])${WEAK_SEP}${NAME_VALUE}`,
  `\\btitular(?![a-z])${WEAK_SEP}${NAME_VALUE}`,
  `\\bcondutor(?:\\s+principal)?(?![a-z])${WEAK_SEP}${NAME_VALUE}`,
  `\\bcliente(?![a-z])${WEAK_SEP}${NAME_VALUE}`,
  `\\bnome(?![a-z])(?!\\s+(?:da|do)\\s+(?:seguradora|corretora|corretor|agencia|agente|beneficiario|condutor|proprietario|banco))${WEAK_SEP}${NAME_VALUE}`,
];

const CPF_TOKEN = `(\\d{3}[ \\t]*\\.?[ \\t]*\\d{3}[ \\t]*\\.?[ \\t]*\\d{3}[ \\t]*-?[ \\t]*\\d{2}|\\d{2}[ \\t]*\\.?[ \\t]*\\d{3}[ \\t]*\\.?[ \\t]*\\d{3}[ \\t]*\\/?[ \\t]*\\d{4}[ \\t]*-?[ \\t]*\\d{2})`;
const CPF_PATTERNS = [
  `\\b(?:cpf|cnpj)(?:\\s*\\/\\s*(?:cnpj|cpf))?(?![a-z])\\s*(?:do\\s+|da\\s+)?(?:segurado|segurada|proponente|cliente|tomador)?\\s*[:\\-]?\\s*${CPF_TOKEN}`,
  `(\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2})`,
  `(\\d{2}\\.\\d{3}\\.\\d{3}\\/\\d{4}-\\d{2})`,
];

const EMAIL_TOKEN = `([a-z0-9][a-z0-9._%+\\-]*@[a-z0-9\\-]+(?:\\.[a-z0-9\\-]+)+)`;
const EMAIL_PATTERNS = [
  `\\be-?mail(?![a-z])\\s*(?:do\\s+|da\\s+)?(?:segurado|segurada|proponente|cliente|tomador)?\\s*[:\\-]?\\s*${EMAIL_TOKEN}`,
  EMAIL_TOKEN,
];

const PHONE_TOKEN = `((?:\\+?55[ \\t\\-]*)?(?:\\(?\\d{2}\\)?[ \\t\\-]*)?9?\\d{4}[ \\t\\-]?\\d{4})`;
const PHONE_PATTERNS = [
  `\\b(?:telefone|celular|fone|whatsapp|contato)(?![a-z])\\s*(?:celular|residencial|comercial|whatsapp)?\\s*[:\\-]?\\s*${PHONE_TOKEN}`,
  `\\btel\\.?\\s*[:\\-]\\s*${PHONE_TOKEN}`,
  `\\b(?:fone|celular|whatsapp|telefone)(?![a-z])[^\\d+\\n]{0,14}${PHONE_TOKEN}`,
  `((?:\\(?\\d{2}\\)?[ \\t])?9?\\d{4}-\\d{4})(?![\\d])`,
];

const BIRTH_PATTERNS = [
  `\\bdata\\s+(?:de\\s+)?nascimento(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bdata\\s+(?:de\\s+)?nasc\\.?(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bnascimento(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bnascido\\(?a?\\)?\\s+(?:em|a)\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bdn\\b\\s*[:\\-]?\\s*(${DATE_SRC})`,
];

const START_PATTERNS = [
  `\\binicio\\s+(?:da\\s+|de\\s+)?vigencia(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bvigencia\\s+(?:inicial|inicio)(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bdata\\s+de\\s+inicio(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\binicio\\s+(?:do\\s+)?seguro(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bvalida?\\s+a\\s+partir\\s+de(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\binicio(?![a-z])(?:\\s*[:\\-]\\s*|\\s{2,})(${DATE_SRC})`,
  `\\bvigencia(?![a-z])\\s*[:\\-]\\s*(${DATE_SRC})`,
];

const END_PATTERNS = [
  `\\btermino\\s+(?:da\\s+|de\\s+)?vigencia(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bfim\\s+(?:da\\s+)?vigencia(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bdata\\s+de\\s+termino(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bvigencia\\s+(?:final|termino)(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\btermino\\s+(?:do\\s+)?seguro(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bdata\\s+de\\s+renovacao(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\brenovacao(?![a-z])(?:\\s*[:\\-]\\s*|\\s{2,})(${DATE_SRC})`,
  `\\bvigencia\\s+ate(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bvalidade\\s+ate(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bvencimento\\s+da\\s+apolice(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\bdata\\s+de\\s+vencimento(?![a-z])\\s*[:\\-]?\\s*(${DATE_SRC})`,
  `\\btermino(?![a-z])(?:\\s*[:\\-]\\s*|\\s{2,})(${DATE_SRC})`,
  `\\bvencimento(?![a-z])(?!\\s+(?:da\\s+|de\\s+|do\\s+)?(?:\\d+[ao]?\\s+)?parcela)(?:\\s*[:\\-]\\s*|\\s{2,})(${DATE_SRC})`,
];

const MONEY_NUM = `((?:r\\$\\s*)?(?:\\d{1,3}(?:\\.\\d{3})+(?:,\\d{2})?|\\d+(?:,\\d{2})?|\\d+(?:\\.\\d{2})?))`;
const PREMIUM_PATTERNS = [
  `\\bpremio\\s+total(?:\\s+do\\s+seguro)?(?![a-z])\\s*[:\\-]?\\s*${MONEY_NUM}`,
  `\\btotal\\s+do\\s+premio(?![a-z])\\s*[:\\-]?\\s*${MONEY_NUM}`,
  `\\bpremio\\s+(?:comercial|bruto|liquido|anual|a\\s+vista|unico|tarifario)(?![a-z])\\s*[:\\-]?\\s*${MONEY_NUM}`,
  `\\bvalor\\s+(?:total\\s+)?do\\s+premio(?![a-z])\\s*[:\\-]?\\s*${MONEY_NUM}`,
  `\\bpremio(?![a-z])(?:\\s*[:\\-]\\s*|\\s{2,})${MONEY_NUM}`,
  `\\bpremio(?![a-z])\\s*[:\\-]?\\s*${MONEY_NUM}`,
  `\\btotal\\s+a\\s+pagar(?![a-z])\\s*[:\\-]?\\s*${MONEY_NUM}`,
  `\\bvalor\\s+total(?![a-z])\\s*[:\\-]?\\s*${MONEY_NUM}`,
  `\\bvalor\\s+do\\s+seguro(?![a-z])\\s*[:\\-]?\\s*${MONEY_NUM}`,
  `\\bvalor\\s+pago(?![a-z])\\s*[:\\-]?\\s*${MONEY_NUM}`,
  `\\bvalor(?![a-z])(?:\\s*[:\\-]\\s*|\\s{2,})${MONEY_NUM}`,
];

const POLICY_TOKEN = `([a-z0-9][a-z0-9.\\-\\/]{2,29})`;
const POLICY_PATTERNS = [
  `\\b(?:n[o°º.]+|numero)\\s+(?:da\\s+|do\\s+)?(?:apolice(?:\\s+eletronica)?|certificado|contrato)\\s*[:\\-]?\\s*${POLICY_TOKEN}`,
  `\\bapolice\\s+(?:de\\s+)?seguro\\s*(?:n[o°º.]+\\s*|numero\\s*)?[:\\-]?\\s*${POLICY_TOKEN}`,
  `\\bapolice(?:\\s+eletronica)?(?![a-z])\\s*(?:n[o°º.]+\\s*|numero\\s*)?[:\\-]?\\s*${POLICY_TOKEN}`,
  `\\bcertificado(?![a-z])\\s*(?:n[o°º.]+\\s*|numero\\s*)?[:\\-]?\\s*${POLICY_TOKEN}`,
  `\\bproposta(?![a-z])\\s*(?:n[o°º.]+\\s*|numero\\s*)?[:\\-]?\\s*${POLICY_TOKEN}`,
];

const INSURER_VALUE = `([a-z][a-z0-9&'.\\- ]{2,50})`;
const INSURER_PATTERNS = [
  `\\bseguradora\\s+(?:responsavel|lider|operadora)(?![a-z])\\s*[:\\-]?\\s*${INSURER_VALUE}`,
  `\\b(?:companhia\\s+seguradora|operadora|seguradora)(?![a-z])(?:\\s*[:\\-]\\s*|\\s{2,})${INSURER_VALUE}`,
  `\\bseguradora(?![a-z])\\s*[:\\-]?\\s*${INSURER_VALUE}`,
];

const TYPE_VALUE = `([a-z][a-z ]{2,40})`;
const TYPE_PATTERNS = [
  `\\btipo\\s+de\\s+seguro(?![a-z])\\s*[:\\-]?\\s*${TYPE_VALUE}`,
  `\\bramo(?![a-z])\\s*[:\\-]?\\s*${TYPE_VALUE}`,
  `\\bmodalidade(?![a-z])\\s*[:\\-]?\\s*${TYPE_VALUE}`,
  `\\bproduto(?![a-z])\\s*[:\\-]?\\s*${TYPE_VALUE}`,
  `\\bsegmento(?![a-z])\\s*[:\\-]?\\s*${TYPE_VALUE}`,
];

/* ------------------------------------------------------------------ */
/* 7) Seguradoras conhecidas e tipos de seguro                         */
/* ------------------------------------------------------------------ */

const KNOWN_INSURERS = [
  { key: 'porto seguro', name: 'Porto Seguro' },
  { key: 'portoseguro', name: 'Porto Seguro' },
  { key: 'bradesco', name: 'Bradesco Seguros' },
  { key: 'tokio marine', name: 'Tokio Marine' },
  { key: 'tokio', name: 'Tokio Marine' },
  { key: 'allianz', name: 'Allianz' },
  { key: 'sompo', name: 'Sompo' },
  { key: 'amil', name: 'Amil' },
  { key: 'sulamerica', name: 'SulAmérica' },
  { key: 'sul america', name: 'SulAmérica' },
  { key: 'azul seguros', name: 'Azul Seguros' },
  { key: 'caixa seguradora', name: 'Caixa Seguradora' },
  { key: 'santander', name: 'Santander Seguros' },
  { key: 'itau', name: 'Itaú Seguros' },
  { key: 'mapfre', name: 'MAPFRE' },
  { key: 'hdi', name: 'HDI Seguros' },
  { key: 'liberty', name: 'Liberty Seguros' },
  { key: 'zurich', name: 'Zurich' },
  { key: 'chubb', name: 'Chubb' },
  { key: 'metlife', name: 'MetLife' },
  { key: 'prudential', name: 'Prudential' },
  { key: 'icatu', name: 'Icatu' },
  { key: 'youse', name: 'Youse' },
  { key: 'mitsui', name: 'Mitsui Sumitomo' },
  { key: 'generali', name: 'Generali' },
  { key: 'unimed', name: 'Unimed' },
  { key: 'omint', name: 'Omint' },
  { key: 'notre dame', name: 'NotreDame' },
  { key: 'notredame', name: 'NotreDame' },
  { key: 'intermedica', name: 'Intermédica' },
  { key: 'bb seguros', name: 'BB Seguros' },
  { key: 'banco do brasil', name: 'BB Seguros' },
];

function canonicalInsurer(foldedText) {
  for (const item of KNOWN_INSURERS) {
    if (foldedText.includes(item.key)) return item.name;
  }
  return null;
}

const TYPE_RULES = [
  { type: 'Auto', re: /\bseguro\s+auto\b|\bautomovel\b|\bautomoveis\b|\bautomotivo\b|\bveicular\b|\bveiculo\b|\bmoto\b|\bmotocicleta\b|\bcarro\b|\bauto\b/ },
  { type: 'Residencial', re: /\bresidencial\b|\bhabitacional\b|\bresidencia\b|\bimovel\b|\bimoveis\b/ },
  { type: 'Dental PJ', re: /\bdental\s+pj\b|\bodonto(?:logico)?\s+pj\b|\b(?:dental|odonto(?:logico)?)\s+(?:empresarial|corporativo|cnpj)\b|\bplano\s+(?:dental|odonto(?:logico)?)\s+(?:empresarial|corporativo|cnpj)\b/ },
  { type: 'Dental PF', re: /\bdental\s+pf\b|\bodonto(?:logico)?\s+pf\b|\b(?:dental|odonto(?:logico)?)\s+(?:individual|pessoal|familiar)\b|\bplano\s+(?:dental|odonto(?:logico)?)\s+(?:individual|pessoal|familiar)\b/ },
  { type: 'Saúde', re: /\bsaude\b|\bplano\s+medico\b|\bmedico\b|\bhospitalar\b|\bodonto(?:logico)?\b|\bdental\b/ },
  { type: 'Empresarial', re: /\bempresarial\b|\bpatrimonial\b|\bempresa\b|\bempresas\b/ },
  { type: 'Viagem', re: /\bviagem\b|\bviagens\b/ },
  { type: 'Previdência', re: /\bprevidencia\b|\bpeculio\b|\bvgbl\b|\bpgbl\b/ },
  { type: 'Vida', re: /\bvida\b|\bsobrevivencia\b/ },
];

function mapTypeFromText(foldedText) {
  for (const rule of TYPE_RULES) {
    if (rule.re.test(foldedText)) return rule.type;
  }
  return null;
}

// Pistas indiretas do ramo quando o documento não traz o nome do seguro
// (ex.: seguradoras que só listam os dados do veículo).
const TYPE_HINTS = [
  { type: 'Auto', re: /\bplaca\b|\bchassi\b|\brenavam\b|\bpassageiros\b/ },
  { type: 'Residencial', re: /\bimovel\s+segurado\b|\bresidencia\s+segurada\b/ },
  { type: 'Saúde', re: /\bcarencia\b|\bacomodacao\b|\boperadora\s+de\s+saude\b/ },
];

function mapTypeFromHints(foldedText) {
  for (const rule of TYPE_HINTS) {
    if (rule.re.test(foldedText)) return rule.type;
  }
  return null;
}

function findRange(orig, down) {
  const rx = new RegExp(
    `\\b(?:vigencia|periodo\\s+de\\s+vigencia|periodo\\s+de\\s+cobertura|cobertura|validade)\\b\\s*(?:de\\s+|:\\s*)?(?:de\\s+)?(${DATE_SRC})\\s*(?:a|ate|e|-)\\s*(${DATE_SRC})`,
    'gd'
  );
  let m;
  let guard = 0;
  while ((m = rx.exec(down)) && guard++ < 50) {
    const s = parseDate(sliceGroup(orig, m, 1), false);
    const e = parseDate(sliceGroup(orig, m, 2), false);
    if (s && e) return { start: s, end: e };
    if (m[0].length === 0) rx.lastIndex++;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* 8) Interpretação do texto                                           */
/* ------------------------------------------------------------------ */

function parsePolicyData(rawText) {
  const orig = normalizeText(rawText);
  const down = foldText(orig).toLowerCase();
  const warnings = [];

  const name = runPatterns(orig, down, NAME_PATTERNS, (raw) => validateName(raw));
  const cpf = runPatterns(orig, down, CPF_PATTERNS, (raw) => formatCpfCnpj(raw));
  const email = runPatterns(orig, down, EMAIL_PATTERNS, (raw) => validateEmail(raw));
  const phone = runPatterns(orig, down, PHONE_PATTERNS, (raw) => validatePhone(raw));
  const birth_date = runPatterns(orig, down, BIRTH_PATTERNS, (raw) => validateBirthDate(raw));
  const policy_number = runPatterns(orig, down, POLICY_PATTERNS, (raw) => validatePolicyNumber(raw));

  // Seguradora: rótulo explícito, marca conhecida no documento ou rótulo genérico
  const insurerLabel = runPatterns(orig, down, INSURER_PATTERNS, (raw) => validateInsurer(raw));
  const canonicalFromLabel = insurerLabel ? canonicalInsurer(foldText(insurerLabel).toLowerCase()) : null;
  const canonicalFromDoc = canonicalInsurer(down);
  const insurer = canonicalFromLabel || canonicalFromDoc || insurerLabel || null;

  // Tipo de seguro: rótulo explícito ou palavras-chave no documento
  const typeLabel = runPatterns(orig, down, TYPE_PATTERNS, (raw) => {
    const v = cleanSpaces(cutAtLabels(raw));
    if (!v) return null;
    return mapTypeFromText(foldText(v).toLowerCase()) ? v : null;
  });
  let insurance_type = typeLabel ? mapTypeFromText(foldText(typeLabel).toLowerCase()) : null;
  if (!insurance_type) {
    let docForType = down;
    if (insurer) docForType = down.split(foldText(insurer).toLowerCase()).join(' ');
    insurance_type = mapTypeFromText(docForType) || mapTypeFromHints(docForType);
  }

  // Vigência: início e término/renovação
  let start_date = runPatterns(orig, down, START_PATTERNS, (raw) => validateDate(raw));
  let renewal_date = runPatterns(orig, down, END_PATTERNS, (raw) => validateDate(raw));
  if (!start_date || !renewal_date) {
    const range = findRange(orig, down);
    if (range) {
      if (!start_date) start_date = range.start;
      if (!renewal_date) renewal_date = range.end;
    }
  }
  if (start_date && !renewal_date) {
    renewal_date = addOneYear(start_date);
    warnings.push('Data de término não encontrada; consideramos vigência de 1 ano a partir do início.');
  }
  if (start_date && renewal_date && renewal_date < start_date) {
    warnings.push('A data de término ficou anterior à data de início. Confira as datas de vigência.');
  }

  // Prêmio
  const premium = runPatterns(orig, down, PREMIUM_PATTERNS, (raw, ctx) => validateMoney(raw, ctx));

  const fields = {
    name: name || null,
    cpf: cpf || null,
    phone: phone || null,
    email: email || null,
    birth_date: birth_date || null,
    policy_number: policy_number || null,
    insurer: insurer ? cleanSpaces(insurer) : null,
    insurance_type: insurance_type || null,
    start_date: start_date || null,
    renewal_date: renewal_date || null,
    premium: premium !== null && premium !== undefined ? premium : null,
  };

  const textLength = orig.replace(/\s+/g, ' ').trim().length;
  const required = [
    ['name', 'nome'],
    ['policy_number', 'número da apólice'],
    ['renewal_date', 'data de renovação'],
    ['start_date', 'início da vigência'],
    ['premium', 'valor do prêmio'],
    ['cpf', 'CPF/CNPJ'],
    ['phone', 'telefone'],
    ['birth_date', 'data de nascimento'],
  ];
  const missing = required.filter(([key]) => !fields[key]).map(([, label]) => label);

  if (textLength < 30) {
    warnings.unshift(
      'Não encontramos texto selecionável neste PDF (ele pode ser uma imagem digitalizada). Digite os dados manualmente conferindo o documento original.'
    );
  } else if (missing.length) {
    warnings.push(`Não foi possível identificar automaticamente: ${missing.join(', ')}. Complete os campos manualmente.`);
  }

  const extracted_fields = Object.keys(fields).filter((k) => fields[k] !== null && fields[k] !== '');

  return {
    fields,
    extracted_fields,
    warnings,
    text_length: textLength,
    preview: orig.slice(0, 1500),
  };
}

async function extractPolicyFromPdf(buffer) {
  const raw = await extractPdfText(buffer);
  return parsePolicyData(raw);
}

module.exports = { extractPolicyFromPdf, parsePolicyData, extractPdfText, parseDate, foldText };
