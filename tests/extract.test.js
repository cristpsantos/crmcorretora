/* Teste do extrator: gera PDFs com layouts diferentes e confere os campos lidos. */
const PDFDocument = require('pdfkit');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { extractPolicyFromPdf } = require('../extractor.js');

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'segurocrm-extract-'));

function makePdf(name, build) {
  return new Promise((resolve, reject) => {
    const file = path.join(TMP, name + '.pdf');
    const doc = new PDFDocument({ size: 'A4', margin: 50, autoFirstPage: true });
    const stream = fs.createWriteStream(file);
    stream.on('finish', () => resolve(file));
    stream.on('error', reject);
    doc.pipe(stream);
    build(doc);
    doc.end();
  });
}

function line(doc, text, x, y, opts) {
  doc.text(text, x, y, Object.assign({ lineBreak: false }, opts || {}));
}

const LAYOUTS = [
  {
    name: 'A — Porto Seguro (linhas simples)',
    build(doc) {
      doc.fontSize(16).text('SEGURO AUTO - PORTO SEGURO', 50, 50);
      doc.fontSize(11);
      doc.moveDown();
      doc.text('Apólice nº 123456789');
      doc.text('Segurado: Ana Beatriz Souza');
      doc.text('CPF: 123.456.789-00');
      doc.text('Data de nascimento: 29/12/1992');
      doc.text('Telefone: (11) 98888-1010');
      doc.text('E-mail: ana.souza@email.com');
      doc.text('Vigência: 20/12/2026 a 20/12/2027');
      doc.text('Prêmio Total: R$ 2.450,90');
    },
    expected: {
      name: 'Ana Beatriz Souza', cpf: '123.456.789-00', phone: '(11) 98888-1010', email: 'ana.souza@email.com',
      birth_date: '1992-12-29', policy_number: '123456789', insurer: 'Porto Seguro', insurance_type: 'Auto',
      start_date: '2026-12-20', renewal_date: '2027-12-20', premium: 2450.9,
    },
  },
  {
    name: 'B — Bradesco (duas colunas, rótulos compostos)',
    build(doc) {
      doc.fontSize(15).text('Bradesco Seguros', 50, 45);
      doc.fontSize(10);
      doc.text('Seguro Residencial', 50, 68);
      line(doc, 'Proposta: 987654321', 50, 110);
      line(doc, 'Apólice: 45.678.901', 330, 110);
      line(doc, 'Segurado(a): JOÃO PEDRO MARTINS', 50, 132);
      line(doc, 'CPF/CNPJ: 123.456.789-00', 50, 154);
      line(doc, 'Data de Nascimento: 05/03/1980', 330, 154);
      line(doc, 'Endereço: Rua das Flores, 100 - São Paulo/SP', 50, 176);
      line(doc, 'Telefone: (11) 95555-4040', 50, 198);
      line(doc, 'E-mail: joao.martins@email.com', 330, 198);
      line(doc, 'Início da Vigência: 01/01/2026', 50, 240);
      line(doc, 'Término da Vigência: 01/01/2027', 330, 240);
      line(doc, 'Prêmio Comercial: R$ 1.980,00', 50, 262);
      line(doc, 'Forma de pagamento: 4x de R$ 495,00', 50, 284);
    },
    expected: {
      name: 'JOÃO PEDRO MARTINS', cpf: '123.456.789-00', phone: '(11) 95555-4040', email: 'joao.martins@email.com',
      birth_date: '1980-03-05', policy_number: '45.678.901', insurer: 'Bradesco Seguros', insurance_type: 'Residencial',
      start_date: '2026-01-01', renewal_date: '2027-01-01', premium: 1980,
    },
  },
  {
    name: 'C — SulAmérica Saúde (beneficiário, certificado, texto corrido)',
    build(doc) {
      doc.fontSize(14).text('SulAmérica Saúde', 50, 50);
      doc.fontSize(10);
      doc.moveDown(2);
      doc.text('Certificado nº 1234567890');
      doc.text('Beneficiário: MARIA CLARA DOS SANTOS');
      doc.text('Nascimento: 15/07/1990');
      doc.text('Celular: 11 98765-4321');
      doc.text('Email: maria.santos@email.com');
      doc.text('Vigência de 01/05/2026 até 01/05/2027');
      doc.text('Valor Total: R$ 1.250,00');
    },
    expected: {
      name: 'MARIA CLARA DOS SANTOS', phone: '11 98765-4321', email: 'maria.santos@email.com',
      birth_date: '1990-07-15', policy_number: '1234567890', insurer: 'SulAmérica', insurance_type: 'Saúde',
      start_date: '2026-05-01', renewal_date: '2027-05-01', premium: 1250,
    },
  },
  {
    name: 'D — Allianz Auto (valor antes do rótulo em colunas, prêmio parcelado)',
    build(doc) {
      doc.fontSize(14).text('ALLIANZ SEGUROS', 50, 40);
      doc.fontSize(10);
      line(doc, 'Número da Apólice', 50, 100);
      line(doc, '778899001', 200, 100);
      line(doc, 'Segurado', 50, 120);
      line(doc, 'Carlos Eduardo Lima', 200, 120);
      line(doc, 'CPF', 50, 140);
      line(doc, '321.654.987-00', 200, 140);
      line(doc, 'Data de Nascimento', 50, 160);
      line(doc, '10/08/1975', 200, 160);
      line(doc, 'Telefone', 50, 180);
      line(doc, '(11) 97777-2020', 200, 180);
      line(doc, 'E-mail', 50, 200);
      line(doc, 'carlos.lima@email.com', 200, 200);
      line(doc, 'Início', 50, 240);
      line(doc, '10/08/2026', 200, 240);
      line(doc, 'Término', 50, 260);
      line(doc, '10/08/2027', 200, 260);
      line(doc, 'Prêmio', 50, 300);
      line(doc, 'R$ 3.200,00', 200, 300);
      line(doc, 'Veículo: Honda Civic EX 2022   Placa: ABC1D23   Chassi: 9BWZZZ377VT004251', 50, 330);
    },
    expected: {
      name: 'Carlos Eduardo Lima', cpf: '321.654.987-00', phone: '(11) 97777-2020', email: 'carlos.lima@email.com',
      birth_date: '1975-08-10', policy_number: '778899001', insurer: 'Allianz', insurance_type: 'Auto',
      start_date: '2026-08-10', renewal_date: '2027-08-10', premium: 3200,
    },
  },
  {
    name: 'E — Tokio Marine Vida (datas por extenso, sem nascimento)',
    build(doc) {
      doc.fontSize(14).text('TOKIO MARINE SEGUROS', 50, 50);
      doc.fontSize(10);
      doc.moveDown(2);
      doc.text('Seguro de Vida Individual');
      doc.text('Apólice Eletrônica nº 5566778899');
      doc.text('Segurado Principal: Fernanda Oliveira Costa');
      doc.text('Telefone celular: (21) 96666-3030');
      doc.text('E-mail: fernanda.costa@email.com');
      doc.text('Vigência: 15 de março de 2026 a 15 de março de 2027');
      doc.text('Prêmio Total: R$ 780,50');
      doc.text('Observações: cobertura de morte e invalidez.');
    },
    expected: {
      name: 'Fernanda Oliveira Costa', phone: '(21) 96666-3030', email: 'fernanda.costa@email.com',
      birth_date: null, policy_number: '5566778899', insurer: 'Tokio Marine', insurance_type: 'Vida',
      start_date: '2026-03-15', renewal_date: '2027-03-15', premium: 780.5,
    },
  },
  {
    name: 'F — Amil Dental PJ (plano odontológico empresarial)',
    build(doc) {
      doc.fontSize(14).text('AMIL DENTAL', 50, 50);
      doc.fontSize(10);
      doc.moveDown(2);
      doc.text('Plano Odontológico Empresarial');
      doc.text('Apólice nº 1122334455');
      doc.text('Beneficiário: Clínica Sorriso Ltda');
      doc.text('CNPJ: 12.345.678/0001-99');
      doc.text('Telefone: (11) 99999-1111');
      doc.text('E-mail: contato@clinicasorriso.com');
      doc.text('Vigência: 01/12/2026 a 01/12/2027');
      doc.text('Prêmio Total: R$ 1.290,50');
    },
    expected: {
      policy_number: '1122334455', insurer: 'Amil', insurance_type: 'Dental PJ',
      start_date: '2026-12-01', renewal_date: '2027-12-01', premium: 1290.5,
    },
  },
  {
    name: 'G — Odonto Company Dental PF (plano dental individual)',
    build(doc) {
      doc.fontSize(14).text('ODONTO COMPANY', 50, 50);
      doc.fontSize(10);
      doc.moveDown(2);
      doc.text('Plano Dental Individual');
      doc.text('Apólice nº 6677889900');
      doc.text('Segurado: Roberto Alves');
      doc.text('CPF: 555.444.333-00');
      doc.text('Telefone: (51) 93333-6060');
      doc.text('E-mail: roberto.alves@email.com');
      doc.text('Vigência: 15/01/2027 a 15/01/2028');
      doc.text('Prêmio Total: R$ 780,00');
    },
    expected: {
      name: 'Roberto Alves', phone: '(51) 93333-6060', policy_number: '6677889900', insurance_type: 'Dental PF',
      start_date: '2027-01-15', renewal_date: '2028-01-15', premium: 780,
    },
  },
];

(async () => {
  let failures = 0;
  for (const layout of LAYOUTS) {
    const file = await makePdf(layout.name.slice(0, 1), layout.build);
    const result = await extractPolicyFromPdf(fs.readFileSync(file));
    const got = { ...result.fields, text_length: undefined, preview: undefined };
    const diffs = [];
    for (const [k, v] of Object.entries(layout.expected)) {
      if (got[k] !== v) diffs.push(`${k}: esperado ${JSON.stringify(v)} | obtido ${JSON.stringify(got[k])}`);
    }
    if (diffs.length) {
      failures++;
      console.log(`FALHOU  ${layout.name}`);
      diffs.forEach((d) => console.log('   - ' + d));
      console.log('   texto:\n' + result.preview.split('\n').map((l) => '     | ' + l).join('\n'));
      console.log('   avisos:', result.warnings);
    } else {
      console.log(`OK      ${layout.name}`);
    }
  }
  fs.rmSync(TMP, { recursive: true, force: true });
  process.exit(failures ? 1 : 0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
