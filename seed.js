/* Dados de demonstração opcionais — execute com: npm run seed */

const { db } = require('./db');

const existing = db.prepare('SELECT COUNT(*) AS n FROM clients').get().n;
if (existing > 0) {
  console.log(`O banco já possui ${existing} cliente(s) cadastrado(s). Seed cancelado para não misturar dados de demonstração.`);
  process.exit(0);
}

function iso(date) {
  const p = (v) => String(v).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return iso(d);
}

function birthDateFor(daysAhead, year) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const p = (v) => String(v).padStart(2, '0');
  return `${year}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const demo = [
  {
    client: {
      name: 'Ana Beatriz Souza', cpf: '123.456.789-00', phone: '(11) 98888-1010', email: 'ana.souza@email.com',
      birth_date: birthDateFor(12, 1992), address: 'Rua das Flores, 120 — São Paulo/SP', notes: 'Cliente indicada pela irmã.',
    },
    policies: [
      { policy_number: '123456789', insurance_type: 'Auto', insurer: 'Porto Seguro', premium: 2450.9, payment_method: 'Boleto', installments: 12, start_date: addDays(-300), renewal_date: addDays(3), status: 'Ativa', notes: 'Cobertura completa + carro reserva.' },
    ],
  },
  {
    client: {
      name: 'Carlos Eduardo Lima', cpf: '987.654.321-00', phone: '(11) 97777-2020', email: 'carlos.lima@email.com',
      birth_date: birthDateFor(0, 1985), address: 'Av. Paulista, 900 — São Paulo/SP', notes: 'Aniversariante de hoje — enviar parabéns!',
    },
    policies: [
      { policy_number: '987654321', insurance_type: 'Vida', insurer: 'Bradesco Seguros', premium: 1890.0, payment_method: 'Boleto', installments: 6, start_date: addDays(-200), renewal_date: addDays(10), status: 'Ativa', notes: 'Seguro de vida individual.' },
    ],
  },
  {
    client: {
      name: 'Mariana Oliveira', cpf: '456.789.123-00', phone: '(21) 96666-3030', email: 'mariana.oliveira@email.com',
      birth_date: birthDateFor(20, 1990), address: 'Rua do Catete, 45 — Rio de Janeiro/RJ', notes: '',
    },
    policies: [
      { policy_number: '456123789', insurance_type: 'Residencial', insurer: 'Tokio Marine', premium: 1320.5, payment_method: 'Cartão de crédito', installments: 12, start_date: addDays(-350), renewal_date: addDays(14), status: 'Ativa', notes: 'Inclui cobertura para alagamento.' },
    ],
  },
  {
    client: {
      name: 'João Pedro Martins', cpf: '321.654.987-00', phone: '(31) 95555-4040', email: 'joao.martins@email.com',
      birth_date: birthDateFor(150, 1988), address: 'Rua da Bahia, 300 — Belo Horizonte/MG', notes: 'Renovação atrasada — ligar urgente.',
    },
    policies: [
      { policy_number: '777888999', insurance_type: 'Auto', insurer: 'Allianz', premium: 2980.0, payment_method: 'Débito automático', installments: 1, start_date: addDays(-370), renewal_date: addDays(-5), status: 'Ativa', notes: '' },
    ],
  },
  {
    client: {
      name: 'Fernanda Costa', cpf: '12.345.678/0001-00', phone: '(41) 94444-5050', email: 'fernanda@empresa.com.br',
      birth_date: birthDateFor(60, 1983), address: 'Av. Batel, 1500 — Curitiba/PR', notes: 'Empresa com frota de 4 veículos.',
    },
    policies: [
      { policy_number: '321654987', insurance_type: 'Empresarial', insurer: 'Sompo', premium: 5400.0, payment_method: 'Boleto', installments: 4, start_date: addDays(-100), renewal_date: addDays(25), status: 'Ativa', notes: 'Apólice empresarial completa.' },
    ],
  },
  {
    client: {
      name: 'Roberto Alves', cpf: '555.444.333-00', phone: '(51) 93333-6060', email: 'roberto.alves@email.com',
      birth_date: birthDateFor(210, 1975), address: 'Rua dos Andradas, 55 — Porto Alegre/RS', notes: '',
    },
    policies: [
      { policy_number: '555444333', insurance_type: 'Saúde', insurer: 'Amil', premium: 890.0, payment_method: 'Boleto', installments: 12, start_date: addDays(-60), renewal_date: addDays(180), status: 'Ativa', notes: 'Plano familiar.' },
      { policy_number: '555444334', insurance_type: 'Auto', insurer: 'Azul Seguros', premium: 1650.0, payment_method: 'Cartão de crédito', installments: 6, start_date: addDays(-400), renewal_date: addDays(2), status: 'Cancelada', notes: 'Cancelada a pedido do cliente.' },
    ],
  },
];

db.exec('BEGIN');
try {
  const insertClient = db.prepare(
    `INSERT INTO clients (name, cpf, phone, email, birth_date, address, notes) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const insertPolicy = db.prepare(
    `INSERT INTO policies (client_id, policy_number, insurance_type, insurer, premium, payment_method, installments, start_date, renewal_date, status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const item of demo) {
    const c = item.client;
    const info = insertClient.run(c.name, c.cpf || null, c.phone || null, c.email || null, c.birth_date || null, c.address || null, c.notes || null);
    const clientId = Number(info.lastInsertRowid);
    for (const p of item.policies) {
      insertPolicy.run(
        clientId,
        p.policy_number,
        p.insurance_type,
        p.insurer,
        p.premium,
        p.payment_method || null,
        p.installments || null,
        p.start_date,
        p.renewal_date,
        p.status,
        p.notes || null
      );
    }
  }
  db.exec('COMMIT');
} catch (err) {
  db.exec('ROLLBACK');
  throw err;
}

console.log(`Seed concluído: ${demo.length} clientes de demonstração cadastrados.`);
