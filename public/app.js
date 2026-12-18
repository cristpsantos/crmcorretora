/* ==========================================================================
   SeguroCRM · Aplicação front-end (vanilla JS, SPA com hash routing)
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Ícones (SVG inline)                                                 */
  /* ------------------------------------------------------------------ */

  const IC = {
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    calendarClock: '<path d="M21 10V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><circle cx="18" cy="18" r="4"/><polyline points="18 16.5 18 18 19 19"/>',
    card: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
    gift: '<polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    paperclip: '<path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    whatsapp: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  };

  function icon(name, cls) {
    return `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[name] || ''}</svg>`;
  }

  /* ------------------------------------------------------------------ */
  /* Utilidades                                                          */
  /* ------------------------------------------------------------------ */

  const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const MONTHS_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const INSURANCE_TYPES = ['Auto', 'Residencial', 'Vida', 'Saúde', 'Dental PJ', 'Dental PF', 'Empresarial', 'Viagem', 'Previdência', 'Outros'];
  const PAYMENT_METHODS = ['Boleto', 'Cartão de crédito', 'Cartão de débito', 'Débito automático', 'Pix', 'Dinheiro', 'Outros'];
  const PAYMENT_METHOD_SLUGS = {
    Boleto: 'boleto',
    'Cartão de crédito': 'cartao-credito',
    'Cartão de débito': 'cartao-debito',
    'Débito automático': 'debito-automatico',
    Pix: 'pix',
    Dinheiro: 'dinheiro',
    Outros: 'outros',
  };
  const PAYMENT_SLUG_TO_METHOD = Object.fromEntries(
    Object.entries(PAYMENT_METHOD_SLUGS).map(([method, slug]) => [slug, method])
  );

  const esc = (s) =>
    String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

  async function api(url, options) {
    const opts = Object.assign({}, options || {});
    if (opts.body && !(opts.body instanceof FormData)) {
      opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
      opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch(url, opts);
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const err = new Error((data && data.error) || `Erro inesperado no servidor (${res.status}).`);
      err.status = res.status;
      err.data = data;
      if (res.status === 401) location.replace('/login.html');
      throw err;
    }
    return data;
  }

  function fmtDate(iso) {
    if (!iso || typeof iso !== 'string' || iso.length < 10) return '—';
    const p = iso.slice(0, 10).split('-');
    if (p.length !== 3) return '—';
    return `${p[2]}/${p[1]}/${p[0]}`;
  }

  function fmtDateTime(s) {
    if (!s) return '—';
    return fmtDate(s.slice(0, 10));
  }

  function fmtMoney(v) {
    if (v === null || v === undefined || v === '') return '—';
    const n = Number(v);
    if (!Number.isFinite(n)) return '—';
    return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function paymentMethodSlug(method) {
    return method === 'all' ? 'all' : PAYMENT_METHOD_SLUGS[method] || 'outros';
  }

  function paymentSlugToMethod(slug) {
    if (!slug || slug === 'all') return 'all';
    return PAYMENT_SLUG_TO_METHOD[String(slug).toLowerCase()] || 'all';
  }

  function matchesPaymentMethod(policy, method) {
    if (!method || method === 'all') return true;
    if (method === 'Outros') {
      return policy.payment_method === 'Outros' || (!!policy.payment_method && !PAYMENT_METHODS.includes(policy.payment_method));
    }
    return policy.payment_method === method;
  }

  function fmtInstallments(n) {
    const num = Number(n);
    return Number.isInteger(num) && num >= 1 ? `${num}x` : '';
  }

  function paymentBadgeHtml(policy) {
    const method = policy.payment_method;
    const inst = fmtInstallments(policy.installments);
    if (!method && !inst) return '<span class="muted small">—</span>';
    return `${method ? `<span class="badge ${method === 'Boleto' ? 'warning' : 'neutral'}">${esc(method)}</span>` : ''}${
      inst ? ` <span class="count-pill">${esc(inst)}</span>` : ''
    }`;
  }

  function fmtSize(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n)) return '';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  }

  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function avatarColor(name) {
    const s = String(name || '');
    let sum = 0;
    for (let i = 0; i < s.length; i++) sum += s.charCodeAt(i);
    return sum % 6;
  }

  function loadingHtml() {
    return `<div class="loading"><span class="spinner"></span> Carregando...</div>`;
  }

  function daysBadge(days) {
    const d = Number(days);
    if (d < 0) {
      const n = Math.abs(d);
      return `<span class="badge danger">Vencida há ${n} dia${n === 1 ? '' : 's'}</span>`;
    }
    if (d === 0) return `<span class="badge danger">Vence hoje</span>`;
    if (d === 1) return `<span class="badge warning">Amanhã</span>`;
    if (d <= 7) return `<span class="badge warning">Em ${d} dias</span>`;
    if (d <= 15) return `<span class="badge info">Em ${d} dias</span>`;
    return `<span class="badge neutral">Em ${d} dias</span>`;
  }

  function whatsappLink(phone, text) {
    if (!phone) return null;
    let digits = String(phone).replace(/\D/g, '');
    if (digits.length < 10) return null;
    if (digits.length <= 11) digits = '55' + digits;
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }

  function navigate(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  /* ------------------------------------------------------------------ */
  /* Estado global / roteador                                            */
  /* ------------------------------------------------------------------ */

  const App = {
    state: {
      renewalsTab: '15',
      birthdayMonth: new Date().getMonth() + 1,
      search: '',
      paymentMethod: 'all',
      paymentsActiveOnly: true,
    },
    user: null,
    _nav: 0,
    _renewalsPolicies: null,
    _birthdayClients: null,
    _paymentPolicies: null,
  };
  window.App = App;

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean);
    const view = parts[0] || 'dashboard';
    const second = parts[1] || null;
    return {
      view,
      sub: second,
      id: second && /^\d+$/.test(second) ? Number(second) : null,
    };
  }

  function setActiveNav(view) {
    const map = { dashboard: 'dashboard', clients: 'clients', payments: 'payments', renewals: 'renewals', birthdays: 'birthdays' };
    const target = map[view] || 'dashboard';
    document.querySelectorAll('.nav-link').forEach((a) => {
      a.classList.toggle('active', a.dataset.nav === target);
    });
  }

  let routeSeq = 0;

  async function route() {
    const { view, sub, id } = parseHash();
    const token = ++routeSeq;
    App._nav = token;
    setActiveNav(view);
    const main = document.getElementById('main');
    window.scrollTo(0, 0);

    try {
      if (view === 'dashboard') await renderDashboard(main, token);
      else if (view === 'clients' && id) await renderClientDetail(main, id, token);
      else if (view === 'clients') await renderClients(main, token);
      else if (view === 'payments') await renderPayments(main, sub, token);
      else if (view === 'renewals') await renderRenewals(main, sub, token);
      else if (view === 'birthdays') await renderBirthdays(main, token);
      else navigate('#/dashboard');
    } catch (err) {
      if (token !== routeSeq) return;
      main.innerHTML = `<div class="error-box">${icon('alert')}
          <span>${esc(err.message || 'Erro ao carregar a página.')}</span>
          <div class="error-actions">
            <a class="btn ghost sm" href="#/clients">Ir para clientes</a>
            <button class="btn primary sm" onclick="App.reload()">Tentar novamente</button>
          </div>
        </div>`;
    }
  }

  App.reload = () => route();

  /* ------------------------------------------------------------------ */
  /* Modal genérico                                                      */
  /* ------------------------------------------------------------------ */

  const activeModals = [];

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeModals.length) {
      activeModals[activeModals.length - 1].dismiss();
    }
  });

  function openModal({ title, bodyHtml, onMount, size }) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `<div class="modal ${size || ''}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${esc(title)}</h3>
          <button type="button" class="icon-btn" data-close aria-label="Fechar">${icon('x')}</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
      </div>`;

    document.body.appendChild(overlay);
    document.body.classList.add('modal-open');

    let closed = false;
    const handle = { dismiss: close, onDismiss: null };

    function close() {
      if (closed) return;
      closed = true;
      const idx = activeModals.indexOf(handle);
      if (idx >= 0) activeModals.splice(idx, 1);
      overlay.remove();
      if (!activeModals.length) document.body.classList.remove('modal-open');
      if (handle.onDismiss) handle.onDismiss();
    }

    overlay.addEventListener('mousedown', (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector('[data-close]').onclick = close;

    activeModals.push(handle);
    if (onMount) onMount(overlay.querySelector('.modal-body'), close);

    const first = overlay.querySelector('input:not([type="file"]), select, textarea');
    if (first) setTimeout(() => first.focus(), 40);

    return handle;
  }

  function confirmModal({ title, messageHtml, confirmText, danger }) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (value) => {
        if (done) return;
        done = true;
        resolve(value);
        handle.dismiss();
      };
      const handle = openModal({
        title,
        size: 'sm',
        bodyHtml: `<p class="confirm-text">${messageHtml}</p>
          <div class="form-actions">
            <button type="button" class="btn ghost" data-cancel>Cancelar</button>
            <button type="button" class="btn ${danger === false ? 'primary' : 'danger'}" data-confirm>${esc(confirmText || 'Confirmar')}</button>
          </div>`,
        onMount(body) {
          body.querySelector('[data-cancel]').onclick = () => finish(false);
          body.querySelector('[data-confirm]').onclick = () => finish(true);
        },
      });
      handle.onDismiss = () => {
        if (!done) {
          done = true;
          resolve(false);
        }
      };
    });
  }

  /* ------------------------------------------------------------------ */
  /* Toasts                                                              */
  /* ------------------------------------------------------------------ */

  function toast(message, type) {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = `toast ${type === 'error' ? 'error' : 'success'}`;
    el.innerHTML = `${icon(type === 'error' ? 'alert' : 'check')}<span>${esc(message)}</span>`;
    root.appendChild(el);
    setTimeout(() => {
      el.classList.add('hide');
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  /* ------------------------------------------------------------------ */
  /* Dashboard                                                           */
  /* ------------------------------------------------------------------ */

  function statCard({ cls, iconName, value, label, foot, href, highlight }) {
    return `<a class="stat-card ${cls}" href="${href}">
        <div class="stat-top">
          <span class="stat-label">${esc(label)}</span>
          <span class="stat-icon">${icon(iconName)}</span>
        </div>
        <div class="stat-value ${highlight ? 'accent' : ''}">${value}</div>
        <div class="stat-foot">${esc(foot)}</div>
      </a>`;
  }

  function miniRenewalsTable(rows) {
    return `<div class="table-wrap"><table class="table">
        <thead><tr><th>Cliente</th><th>Apólice</th><th>Renovação</th><th>Situação</th><th></th></tr></thead>
        <tbody>
          ${rows
            .map(
              (p) => `<tr class="row-click" onclick="location.hash='#/clients/${p.client_id}'">
                <td>
                  <span class="cell-main">${esc(p.client_name)}</span>
                  ${p.client_phone ? `<span class="cell-sub">${esc(p.client_phone)}</span>` : ''}
                </td>
                <td>
                  <span class="cell-main">${esc(p.policy_number)}</span>
                  <span class="cell-sub">${esc(p.insurer || p.insurance_type || '—')}</span>
                </td>
                <td><span class="cell-main">${fmtDate(p.renewal_date)}</span></td>
                <td>${daysBadge(p.days_until)}</td>
                <td class="td-actions"><span class="link">Ver →</span></td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table></div>`;
  }

  function boletoTableHtml(rows) {
    return `<div class="table-wrap"><table class="table">
        <thead><tr><th>Cliente</th><th>Seguradora / apólice</th><th>Tipo de seguro</th><th>Parcelas</th><th>Renovação</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (p) => `<tr class="row-click" onclick="location.hash='#/clients/${p.client_id}'">
                <td>
                  <span class="cell-main">${esc(p.client_name)}</span>
                  ${p.client_phone ? `<span class="cell-sub">${esc(p.client_phone)}</span>` : ''}
                </td>
                <td>
                  <span class="cell-main">${esc(p.insurer || '—')}</span>
                  <span class="cell-sub">Apólice ${esc(p.policy_number)}</span>
                </td>
                <td>${p.insurance_type ? `<span class="badge type">${esc(p.insurance_type)}</span>` : '—'}</td>
                <td><span class="cell-main">${p.installments ? `${esc(p.installments)}x` : '—'}</span><span class="cell-sub">Boleto</span></td>
                <td><span class="cell-main">${fmtDate(p.renewal_date)}</span><span class="cell-sub">${daysBadge(p.days_until)}</span></td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table></div>`;
  }

  function birthdayRowHtml(b) {
    const badge =
      b.days_until === 0
        ? '<span class="badge success">Hoje 🎉</span>'
        : b.days_until <= 15
          ? `<span class="badge info">Em ${b.days_until} dia${b.days_until === 1 ? '' : 's'}</span>`
          : '';
    return `<a class="birthday-row" href="#/clients/${b.id}">
        <span class="bday-date"><strong>${String(b.birth_day).padStart(2, '0')}</strong><span>${MONTHS_SHORT[b.birth_month - 1]}</span></span>
        <span class="bday-info">
          <span class="cell-main">${esc(b.name)}</span>
          <span class="cell-sub">Faz ${b.turning} anos${b.phone ? ' · ' + esc(b.phone) : ''}</span>
        </span>
        ${badge}
      </a>`;
  }

  async function renderDashboard(main, token) {
    main.innerHTML = loadingHtml();
    const d = await api('/api/dashboard');
    if (token !== routeSeq) return;

    const s = d.stats;
    const now = new Date();
    const dateLabel = capitalize(now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    const monthName = now.toLocaleDateString('pt-BR', { month: 'long' });
    const hasAnyClient = s.clients > 0;

    const upcomingPanel = d.upcoming_renewals.length
      ? miniRenewalsTable(d.upcoming_renewals)
      : `<div class="empty">${icon('calendarClock', 'empty-ic')}<h3>Nenhuma renovação nos próximos 15 dias</h3><p>Tudo em dia! Quando alguma apólice estiver perto de vencer, ela aparece aqui.</p></div>`;

    const boletoRows = d.boleto_policies || [];
    const boletoPanel = boletoRows.length
      ? `<section class="panel">
          <div class="panel-head">
            <h2>${icon('card')} Clientes no boleto <span class="count-pill">${boletoRows.length}</span></h2>
            <a class="link" href="#/payments/boleto">Ver todos →</a>
          </div>
          ${boletoTableHtml(boletoRows)}
        </section>`
      : '';

    const overduePanel = d.overdue_renewals.length
      ? `<section class="panel">
          <div class="panel-head">
            <h2>${icon('alert')} Renovações vencidas <span class="count-pill muted-pill">${d.overdue_renewals.length}</span></h2>
            <a class="link" href="#/renewals/overdue">Ver todas →</a>
          </div>
          ${miniRenewalsTable(d.overdue_renewals)}
        </section>`
      : '';

    const birthdaysPanel = d.birthdays_this_month.length
      ? `<div class="birthday-list">${d.birthdays_this_month.map(birthdayRowHtml).join('')}</div>`
      : `<div class="empty">${icon('gift', 'empty-ic')}<h3>Nenhum aniversariante em ${esc(monthName)}</h3><p>Cadastre a data de nascimento dos seus clientes para não esquecer de parabenizá-los.</p></div>`;

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Dashboard</h1>
          <p class="muted">${esc(dateLabel)} · Resumo da sua carteira de seguros</p>
        </div>
        <div class="head-actions">
          <button class="btn import" onclick="App.openImportModal()">${icon('sparkles')} Importar apólice (PDF)</button>
          <button class="btn primary" onclick="App.openClientModal()">${icon('plus')} Novo cliente</button>
        </div>
      </div>

      <div class="stats-grid">
        ${statCard({ cls: 'accent-warning', iconName: 'calendarClock', value: s.upcoming_renewals, label: 'Renovações próximas', foot: 'Vencem em até 15 dias', href: '#/renewals', highlight: s.upcoming_renewals > 0 })}
        ${statCard({ cls: 'accent-danger', iconName: 'alert', value: s.overdue_renewals, label: 'Renovações vencidas', foot: 'Precisam de atenção', href: '#/renewals/overdue', highlight: s.overdue_renewals > 0 })}
        ${statCard({ cls: 'accent-purple', iconName: 'gift', value: s.birthdays_this_month, label: 'Aniversariantes do mês', foot: capitalize(monthName), href: '#/birthdays', highlight: s.birthdays_this_month > 0 })}
        ${statCard({ cls: 'accent-primary', iconName: 'users', value: s.clients, label: 'Clientes', foot: 'Cadastrados no CRM', href: '#/clients' })}
        ${statCard({ cls: 'accent-success', iconName: 'shield', value: s.active_policies, label: 'Apólices ativas', foot: `de ${s.total_policies} apólice${s.total_policies === 1 ? '' : 's'} no total`, href: '#/renewals/all' })}
        ${statCard({
          cls: 'accent-teal',
          iconName: 'card',
          value: s.boleto_clients || 0,
          label: 'Clientes no boleto',
          foot: `${s.boleto_active_policies || 0} apólice${s.boleto_active_policies === 1 ? '' : 's'} ativa${s.boleto_active_policies === 1 ? '' : 's'} em boleto`,
          href: '#/payments/boleto',
          highlight: (s.boleto_clients || 0) > 0,
        })}
      </div>

      ${
        hasAnyClient
          ? `<div class="dash-grid">
              <section class="panel">
                <div class="panel-head">
                  <h2>${icon('calendarClock')} Renovações próximas <span class="count-pill">15 dias</span></h2>
                  <a class="link" href="#/renewals">Ver todas →</a>
                </div>
                ${upcomingPanel}
              </section>
              <section class="panel">
                <div class="panel-head">
                  <h2>${icon('gift')} Aniversariantes do mês</h2>
                  <a class="link" href="#/birthdays">Ver todos →</a>
                </div>
                ${birthdaysPanel}
              </section>
            </div>
            ${boletoPanel ? `<div style="height:20px"></div>${boletoPanel}` : ''}
            ${overduePanel ? `<div style="height:20px"></div>${overduePanel}` : ''}`
          : `<section class="panel">
              <div class="empty">
                ${icon('shield', 'empty-ic')}
                <h3>Bem-vindo ao SeguroCRM!</h3>
                <p>Comece enviando o PDF de uma apólice: o sistema lê os dados do cliente e da apólice automaticamente. Você também pode cadastrar tudo manualmente.</p>
                <div class="empty-actions">
                  <button class="btn import" onclick="App.openImportModal()">${icon('sparkles')} Importar apólice (PDF)</button>
                  <button class="btn ghost" onclick="App.openClientModal()">${icon('plus')} Cadastrar manualmente</button>
                </div>
              </div>
            </section>`
      }`;
  }

  /* ------------------------------------------------------------------ */
  /* Formulários de cliente e apólice                                    */
  /* ------------------------------------------------------------------ */

  function policyFieldsHtml(p, opts) {
    p = p || {};
    opts = opts || {};
    const installmentsValue =
      p.installments !== null && p.installments !== undefined && p.installments !== ''
        ? p.installments
        : p.id
          ? ''
          : '1';
    const statusField = opts.withStatus
      ? `<div class="field">
          <label>Status</label>
          <select name="status">
            <option value="Ativa" ${p.status !== 'Cancelada' ? 'selected' : ''}>Ativa</option>
            <option value="Cancelada" ${p.status === 'Cancelada' ? 'selected' : ''}>Cancelada</option>
          </select>
        </div>`
      : '';
    return `<div class="form-grid">
        <div class="field">
          <label>Número da apólice *</label>
          <input name="policy_number" value="${esc(p.policy_number)}" placeholder="Ex.: 123456789" autocomplete="off" />
        </div>
        <div class="field">
          <label>Seguradora</label>
          <input name="insurer" value="${esc(p.insurer)}" placeholder="Ex.: Porto Seguro" autocomplete="off" />
        </div>
        <div class="field">
          <label>Tipo de seguro</label>
          <select name="insurance_type">
            <option value="">Selecione...</option>
            ${INSURANCE_TYPES.map((t) => `<option value="${t}" ${p.insurance_type === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Valor do prêmio (R$)</label>
          <input name="premium" type="number" step="0.01" min="0" value="${p.premium !== null && p.premium !== undefined ? esc(p.premium) : ''}" placeholder="0,00" />
        </div>
        <div class="field">
          <label>Forma de pagamento</label>
          <select name="payment_method">
            <option value="">Selecione...</option>
            ${PAYMENT_METHODS.map((t) => `<option value="${t}" ${p.payment_method === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Parcelas</label>
          <input name="installments" type="number" min="1" max="360" step="1" value="${esc(installmentsValue)}" placeholder="Ex.: 12" inputmode="numeric" />
        </div>
        <div class="field">
          <label>Data de início</label>
          <input name="start_date" type="date" value="${esc(p.start_date)}" />
        </div>
        <div class="field">
          <label>Data de renovação *</label>
          <input name="renewal_date" type="date" value="${esc(p.renewal_date)}" />
        </div>
        ${statusField}
      </div>`;
  }

  function clientFormHtml(client) {
    const c = client || {};
    return `<form id="client-form" novalidate>
        <div class="form-grid">
          <div class="field full">
            <label>Nome completo *</label>
            <input name="name" value="${esc(c.name)}" placeholder="Ex.: Maria da Silva" autocomplete="off" />
          </div>
          <div class="field">
            <label>CPF / CNPJ</label>
            <input name="cpf" value="${esc(c.cpf)}" placeholder="000.000.000-00" autocomplete="off" />
          </div>
          <div class="field">
            <label>Telefone / WhatsApp</label>
            <input name="phone" value="${esc(c.phone)}" placeholder="(11) 99999-0000" autocomplete="off" />
          </div>
          <div class="field">
            <label>E-mail</label>
            <input name="email" type="email" value="${esc(c.email)}" placeholder="cliente@email.com" autocomplete="off" />
          </div>
          <div class="field">
            <label>Data de nascimento</label>
            <input name="birth_date" type="date" value="${esc(c.birth_date)}" />
          </div>
          <div class="field full">
            <label>Endereço</label>
            <input name="address" value="${esc(c.address)}" placeholder="Rua, número, bairro, cidade" autocomplete="off" />
          </div>
          <div class="field full">
            <label>Observações</label>
            <textarea name="notes" rows="2" placeholder="Informações adicionais sobre o cliente">${esc(c.notes)}</textarea>
          </div>
        </div>
        ${
          client
            ? ''
            : `<div class="form-section">
                <div class="form-section-title">Primeira apólice <small>(opcional — você também pode adicionar depois)</small></div>
                ${policyFieldsHtml(null, { withStatus: false })}
              </div>`
        }
        <div class="form-error" id="form-error" hidden></div>
        <div class="form-actions">
          <button type="button" class="btn ghost" data-cancel>Cancelar</button>
          <button type="submit" class="btn primary">${client ? 'Salvar alterações' : 'Cadastrar cliente'}</button>
        </div>
      </form>`;
  }

  App.openClientModal = async function (id) {
    let client = null;
    if (id) {
      try {
        client = await api(`/api/clients/${id}`);
      } catch (err) {
        return toast(err.message, 'error');
      }
    }

    openModal({
      title: client ? 'Editar cliente' : 'Novo cliente',
      size: '',
      bodyHtml: clientFormHtml(client),
      onMount(body, close) {
        const form = body.querySelector('#client-form');
        const errorEl = body.querySelector('#form-error');
        body.querySelector('[data-cancel]').onclick = close;

        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const val = (n) => String(fd.get(n) ?? '').trim();

          const payload = {
            name: val('name'),
            cpf: val('cpf'),
            phone: val('phone'),
            email: val('email'),
            birth_date: val('birth_date'),
            address: val('address'),
            notes: val('notes'),
          };

          if (!client) {
            const policy = {
              policy_number: val('policy_number'),
              insurer: val('insurer'),
              insurance_type: val('insurance_type'),
              premium: val('premium'),
              payment_method: val('payment_method'),
              installments: val('installments'),
              start_date: val('start_date'),
              renewal_date: val('renewal_date'),
              status: 'Ativa',
            };
            if (policy.policy_number || policy.renewal_date || policy.insurer) payload.policy = policy;
          }

          const btn = form.querySelector('button[type="submit"]');
          btn.disabled = true;
          errorEl.hidden = true;
          try {
            const saved = client
              ? await api(`/api/clients/${client.id}`, { method: 'PUT', body: payload })
              : await api('/api/clients', { method: 'POST', body: payload });
            close();
            if (client) {
              toast('Cliente atualizado com sucesso.');
              route();
            } else {
              toast('Cliente cadastrado com sucesso.');
              navigate(`#/clients/${saved.id}`);
            }
          } catch (err) {
            errorEl.textContent = err.message;
            errorEl.hidden = false;
            btn.disabled = false;
          }
        });
      },
    });
  };

  App.deleteClient = async function (id) {
    let client;
    try {
      client = await api(`/api/clients/${id}`);
    } catch (err) {
      return toast(err.message, 'error');
    }
    const ok = await confirmModal({
      title: 'Excluir cliente',
      messageHtml: `Tem certeza que deseja excluir <strong>${esc(client.name)}</strong>?<br>
        Todas as apólices deste cliente também serão removidas. Esta ação não pode ser desfeita.`,
      confirmText: 'Excluir cliente',
    });
    if (!ok) return;

    try {
      await api(`/api/clients/${id}`, { method: 'DELETE' });
      toast('Cliente excluído.');
      navigate('#/clients');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  App.openPolicyModal = async function (clientId, policyId) {
    let policy = null;
    if (policyId) {
      try {
        const client = await api(`/api/clients/${clientId}`);
        policy = client.policies.find((p) => p.id === policyId);
        if (!policy) throw new Error('Apólice não encontrada.');
      } catch (err) {
        return toast(err.message, 'error');
      }
    }

    openModal({
      title: policy ? 'Editar apólice' : 'Nova apólice',
      size: '',
      bodyHtml: `<form id="policy-form" novalidate>
          ${policyFieldsHtml(policy, { withStatus: true })}
          <div class="form-grid" style="margin-top:14px">
            <div class="field full">
              <label>Observações</label>
              <textarea name="notes" rows="2" placeholder="Coberturas, franquia, corretor, etc.">${esc(policy ? policy.notes : '')}</textarea>
            </div>
          </div>
          <div class="form-error" id="form-error" hidden></div>
          <div class="form-actions">
            <button type="button" class="btn ghost" data-cancel>Cancelar</button>
            <button type="submit" class="btn primary">${policy ? 'Salvar alterações' : 'Adicionar apólice'}</button>
          </div>
        </form>`,
      onMount(body, close) {
        const form = body.querySelector('#policy-form');
        const errorEl = body.querySelector('#form-error');
        body.querySelector('[data-cancel]').onclick = close;

        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const val = (n) => String(fd.get(n) ?? '').trim();
          const payload = {
            policy_number: val('policy_number'),
            insurance_type: val('insurance_type'),
            insurer: val('insurer'),
            premium: val('premium'),
            payment_method: val('payment_method'),
            installments: val('installments'),
            start_date: val('start_date'),
            renewal_date: val('renewal_date'),
            status: val('status'),
            notes: val('notes'),
          };
          const btn = form.querySelector('button[type="submit"]');
          btn.disabled = true;
          errorEl.hidden = true;
          try {
            if (policy) await api(`/api/policies/${policy.id}`, { method: 'PUT', body: payload });
            else await api(`/api/clients/${clientId}/policies`, { method: 'POST', body: payload });
            close();
            toast(policy ? 'Apólice atualizada com sucesso.' : 'Apólice adicionada com sucesso.');
            route();
          } catch (err) {
            errorEl.textContent = err.message;
            errorEl.hidden = false;
            btn.disabled = false;
          }
        });
      },
    });
  };

  App.renewPolicy = async function (id) {
    try {
      const updated = await api(`/api/policies/${id}/renew`, { method: 'POST' });
      toast(`Apólice renovada até ${fmtDate(updated.renewal_date)}.`);
      route();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  App.deletePolicy = async function (id) {
    const ok = await confirmModal({
      title: 'Excluir apólice',
      messageHtml: 'Tem certeza que deseja excluir esta apólice?<br>Esta ação não pode ser desfeita.',
      confirmText: 'Excluir apólice',
    });
    if (!ok) return;

    try {
      await api(`/api/policies/${id}`, { method: 'DELETE' });
      toast('Apólice excluída.');
      route();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  /* ------------------------------------------------------------------ */
  /* Importação de apólice por PDF                                       */
  /* ------------------------------------------------------------------ */

  const IMPORT_FIELDS = ['name', 'cpf', 'phone', 'email', 'birth_date', 'policy_number', 'insurer', 'insurance_type', 'start_date', 'renewal_date', 'premium'];
  const IMPORT_FORM_FIELDS = IMPORT_FIELDS.concat(['payment_method', 'installments']);

  function importLabel(text, key, extracted, required) {
    return `<label>${esc(text)}${required ? ' *' : ''}${extracted.includes(key) ? ' <span class="ai-tag" title="Identificado automaticamente no PDF">PDF</span>' : ''}</label>`;
  }

  function importInput(key, value, extracted, attrs) {
    const ai = extracted.includes(key);
    const val = value === null || value === undefined ? '' : value;
    return `<input name="${key}" value="${esc(val)}" class="${ai ? 'ai-filled' : ''}" autocomplete="off" ${attrs || ''} />`;
  }

  App.openImportModal = async function (opts) {
    opts = opts || {};
    let fixedClient = null;
    if (opts.clientId) {
      try {
        fixedClient = await api(`/api/clients/${opts.clientId}`);
      } catch (err) {
        return toast(err.message, 'error');
      }
    }
    const fixedEntry = fixedClient
      ? { id: fixedClient.id, name: fixedClient.name, cpf: fixedClient.cpf, phone: fixedClient.phone, email: fixedClient.email }
      : null;

    let pendingImportId = null;
    let committed = false;
    const state = { data: null, extracted: [], existing: fixedEntry, candidates: [], draft: null };

    const discardPending = () => {
      if (!pendingImportId) return;
      const id = pendingImportId;
      pendingImportId = null;
      fetch(`/api/imports/${id}`, { method: 'DELETE' }).catch(() => {});
    };

    const handle = openModal({
      title: fixedClient ? `Importar apólice para ${fixedClient.name}` : 'Importar apólice do PDF',
      size: 'lg',
      bodyHtml: `<div id="import-root"></div>`,
      onMount(body, close) {
        const root = body.querySelector('#import-root');

        root.addEventListener('click', (e) => {
          const go = e.target.closest('[data-goto]');
          if (go) {
            e.preventDefault();
            close();
            navigate(`#/clients/${go.dataset.goto}`);
          }
        });

        /* ---------- Etapa 1: envio do PDF ---------- */

        function showUpload(errorMsg) {
          pendingImportId = null;
          state.data = null;
          state.draft = null;
          state.candidates = [];
          state.existing = fixedEntry;

          root.innerHTML = `
            <div class="import-drop" id="import-drop" tabindex="0" role="button" aria-label="Selecionar o PDF da apólice">
              <span class="import-drop-ic">${icon('upload')}</span>
              <strong>Arraste o PDF da apólice aqui ou clique para selecionar</strong>
              <span class="muted small">Somente arquivos PDF · até 15 MB</span>
              <input type="file" id="import-file" accept=".pdf,application/pdf" hidden />
            </div>
            ${errorMsg ? `<div class="import-error">${icon('alert')}<span>${esc(errorMsg)}</span></div>` : ''}
            <div class="import-hints">
              <div class="import-hint">${icon('sparkles')}<span><strong>Leitura automática:</strong> nome, telefone, e-mail, data de nascimento, nº da apólice, seguradora, tipo de seguro, vigência e prêmio.</span></div>
              <div class="import-hint">${icon('card')}<span><strong>Pagamento:</strong> forma de pagamento e parcelas são preenchidas manualmente para acompanhar boletos e renovações.</span></div>
              <div class="import-hint">${icon('paperclip')}<span><strong>O PDF não é armazenado:</strong> usamos o arquivo apenas para ler os dados; ele continua disponível nas plataformas da seguradora.</span></div>
              <div class="import-hint">${icon('eye')}<span><strong>Você confere antes:</strong> os dados aparecem em um formulário editável e nada é salvo sem a sua confirmação.</span></div>
            </div>
            <div class="form-actions">
              <button type="button" class="btn ghost" data-cancel>Cancelar</button>
            </div>`;

          const drop = root.querySelector('#import-drop');
          const input = root.querySelector('#import-file');

          drop.addEventListener('click', () => input.click());
          drop.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              input.click();
            }
          });
          drop.addEventListener('dragover', (e) => {
            e.preventDefault();
            drop.classList.add('dragover');
          });
          drop.addEventListener('dragleave', () => drop.classList.remove('dragover'));
          drop.addEventListener('drop', (e) => {
            e.preventDefault();
            drop.classList.remove('dragover');
            const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
            handleFile(file);
          });
          input.addEventListener('change', () => handleFile(input.files && input.files[0]));
          root.querySelector('[data-cancel]').onclick = close;
        }

        function showLoading(fileName) {
          root.innerHTML = `<div class="import-loading">
              <div class="loading"><span class="spinner"></span> Lendo o PDF e identificando os dados...</div>
              <p class="muted small">${esc(fileName)}</p>
            </div>`;
        }

        async function handleFile(file) {
          if (!file) return;
          const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
          if (!isPdf) return showUpload('Selecione um arquivo em PDF da apólice.');
          if (file.size > 15 * 1024 * 1024) return showUpload('O PDF é muito grande. O limite é de 15 MB por arquivo.');

          showLoading(file.name);
          const fd = new FormData();
          fd.append('file', file);
          try {
            const data = await api('/api/imports', { method: 'POST', body: fd });
            pendingImportId = data.id;
            state.data = data;
            state.extracted = data.extracted_fields || [];
            state.draft = null;
            state.candidates = (data.duplicates && data.duplicates.clients) || [];
            state.existing = fixedEntry;
            showReview();
          } catch (err) {
            showUpload(err.message || 'Não foi possível ler o PDF.');
          }
        }

        /* ---------- Etapa 2: revisão dos dados ---------- */

        function captureDraft() {
          const form = root.querySelector('#import-form');
          if (!form) return state.draft;
          const fd = new FormData(form);
          const out = Object.assign({}, state.draft || {});
          for (const k of IMPORT_FORM_FIELDS) {
            if (fd.has(k)) out[k] = String(fd.get(k) ?? '');
          }
          return out;
        }

        function showReview() {
          const d = state.data;
          const f = d.fields || {};
          const ex = state.extracted;
          const v = Object.assign({}, f, state.draft || {});
          const extractedCount = IMPORT_FIELDS.filter((k) => ex.includes(k)).length;
          const isExisting = !!state.existing;
          const dupClients = state.candidates;
          const dupPolicy = d.duplicates && d.duplicates.policy;

          const warningsHtml = (d.warnings || []).map((w) => `<div class="import-warn">${icon('alert')}<span>${esc(w)}</span></div>`).join('');

          const dupClientsHtml =
            !isExisting && dupClients.length
              ? `<div class="import-dup">
                  <div class="import-dup-title">${icon('users')}<span>Já existe cliente cadastrado com esses dados:</span></div>
                  ${dupClients
                    .map(
                      (c) => `<div class="import-dup-row">
                        <span class="import-dup-name">${esc(c.name)} <small class="muted">${esc(c.matched_by === 'CPF' ? 'mesmo CPF' : 'mesmo nome')}${c.phone ? ' · ' + esc(c.phone) : ''}${c.email ? ' · ' + esc(c.email) : ''}</small></span>
                        <button type="button" class="btn ghost sm" data-use-client="${c.id}">Adicionar apólice a este cliente</button>
                      </div>`
                    )
                    .join('')}
                  <p class="muted small" style="margin:6px 0 0">Se for outra pessoa (homônimo), continue e cadastre como novo cliente.</p>
                </div>`
              : '';

          const dupPolicyHtml = dupPolicy
            ? `<div class="import-dup">
                <div class="import-dup-title">${icon('alert')}<span>A apólice nº ${esc(dupPolicy.policy_number)} já está cadastrada para ${esc(dupPolicy.client_name)}.</span></div>
                <div class="import-dup-row">
                  <span class="muted small">Se for uma apólice diferente, ajuste o número abaixo antes de salvar.</span>
                  <a class="btn ghost sm" href="#/clients/${dupPolicy.client_id}" data-goto="${dupPolicy.client_id}">Ver cliente</a>
                </div>
              </div>`
            : '';

          const clientFieldsHtml = `<div class="form-grid">
              <div class="field full">${importLabel('Nome completo', 'name', ex, true)}${importInput('name', v.name, ex, 'placeholder="Ex.: Maria da Silva"')}</div>
              <div class="field">${importLabel('CPF / CNPJ', 'cpf', ex)}${importInput('cpf', v.cpf, ex, 'placeholder="000.000.000-00"')}</div>
              <div class="field">${importLabel('Telefone / WhatsApp', 'phone', ex)}${importInput('phone', v.phone, ex, 'placeholder="(11) 99999-0000"')}</div>
              <div class="field">${importLabel('E-mail', 'email', ex)}${importInput('email', v.email, ex, 'type="email" placeholder="cliente@email.com"')}</div>
              <div class="field">${importLabel('Data de nascimento', 'birth_date', ex)}${importInput('birth_date', v.birth_date, ex, 'type="date"')}</div>
            </div>`;

          const existingHtml = isExisting
            ? `<div class="import-existing-box">
                <div class="import-existing-info">
                  <span class="avatar av-${avatarColor(state.existing.name)}">${esc(initials(state.existing.name))}</span>
                  <span class="import-existing-text">
                    <span class="cell-main">${esc(state.existing.name)}</span>
                    <span class="cell-sub">${esc([state.existing.cpf, state.existing.phone, state.existing.email].filter(Boolean).join(' · ') || 'Cliente já cadastrado')}</span>
                  </span>
                </div>
                <span class="badge info">Cliente existente</span>
              </div>
              <p class="muted small import-existing-note">A apólice será adicionada a este cliente. Campos em branco no cadastro (CPF, telefone, e-mail, nascimento) serão completados com os dados lidos do PDF.</p>
              ${fixedClient ? '' : `<button type="button" class="btn ghost sm" data-new-client>${icon('plus')} Cadastrar como novo cliente</button>`}`
            : '';

          root.innerHTML = `
            <div class="import-filebar">
              <span class="file-ext pdf">PDF</span>
              <div class="att-meta">
                <strong>${esc(d.file.name)}</strong>
                <span class="cell-sub">${fmtSize(d.file.size)} · ${extractedCount} de ${IMPORT_FIELDS.length} campos identificados automaticamente</span>
              </div>
            </div>
            ${warningsHtml}
            ${dupPolicyHtml}
            ${dupClientsHtml}
            <form id="import-form" novalidate>
              <div class="import-section">
                <div class="form-section-title">${icon('users')} Dados do cliente</div>
                ${isExisting ? existingHtml : clientFieldsHtml}
              </div>
              <div class="import-section">
                <div class="form-section-title">${icon('shield')} Dados da apólice</div>
                <div class="form-grid">
                  <div class="field">${importLabel('Número da apólice', 'policy_number', ex, true)}${importInput('policy_number', v.policy_number, ex, 'placeholder="Ex.: 123456789"')}</div>
                  <div class="field">${importLabel('Seguradora', 'insurer', ex)}${importInput('insurer', v.insurer, ex, 'placeholder="Ex.: Porto Seguro"')}</div>
                  <div class="field">${importLabel('Tipo de seguro', 'insurance_type', ex)}
                    <select name="insurance_type" class="${ex.includes('insurance_type') ? 'ai-filled' : ''}">
                      <option value="">Selecione...</option>
                      ${INSURANCE_TYPES.map((t) => `<option value="${t}" ${v.insurance_type === t ? 'selected' : ''}>${t}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field">${importLabel('Valor do prêmio (R$)', 'premium', ex)}${importInput('premium', v.premium, ex, 'type="number" step="0.01" min="0" placeholder="0,00"')}</div>
                  <div class="field">${importLabel('Forma de pagamento', 'payment_method', ex)}
                    <select name="payment_method" class="${ex.includes('payment_method') ? 'ai-filled' : ''}">
                      <option value="">Selecione...</option>
                      ${PAYMENT_METHODS.map((t) => `<option value="${t}" ${v.payment_method === t ? 'selected' : ''}>${t}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field">${importLabel('Parcelas', 'installments', ex)}${importInput('installments', v.installments !== null && v.installments !== undefined && v.installments !== '' ? v.installments : '1', ex, 'type="number" min="1" max="360" step="1" placeholder="Ex.: 12" inputmode="numeric"')}</div>
                  <div class="field">${importLabel('Data de início', 'start_date', ex)}${importInput('start_date', v.start_date, ex, 'type="date"')}</div>
                  <div class="field">${importLabel('Data de renovação', 'renewal_date', ex, true)}${importInput('renewal_date', v.renewal_date, ex, 'type="date"')}</div>
                </div>
              </div>
              <details class="import-preview">
                <summary>${icon('fileText')} Ver texto extraído do PDF</summary>
                <pre>${esc(d.preview || 'Sem texto extraído.')}</pre>
              </details>
              <div class="form-error" id="import-error-box" hidden></div>
              <div class="form-actions import-actions">
                <button type="button" class="btn ghost" data-back>${icon('upload')} Escolher outro PDF</button>
                <span class="import-actions-grow"></span>
                <button type="button" class="btn ghost" data-cancel>Cancelar</button>
                <button type="submit" class="btn primary">${icon('check')} ${isExisting ? 'Salvar apólice no cliente' : 'Salvar cliente e apólice'}</button>
              </div>
            </form>`;

          const form = root.querySelector('#import-form');
          const errBox = root.querySelector('#import-error-box');

          root.querySelectorAll('[data-use-client]').forEach((btn) => {
            btn.onclick = () => {
              const id = Number(btn.dataset.useClient);
              const cand = state.candidates.find((c) => c.id === id);
              if (!cand) return;
              state.draft = captureDraft();
              state.existing = cand;
              showReview();
            };
          });

          const newBtn = root.querySelector('[data-new-client]');
          if (newBtn) {
            newBtn.onclick = () => {
              state.draft = captureDraft();
              state.existing = null;
              showReview();
            };
          }

          root.querySelector('[data-back]').onclick = () => {
            discardPending();
            showUpload();
          };
          root.querySelector('[data-cancel]').onclick = close;

          form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(form);
            const val = (n) => String(fd.get(n) ?? '').trim();
            const policy = {
              policy_number: val('policy_number'),
              insurer: val('insurer'),
              insurance_type: val('insurance_type'),
              premium: val('premium'),
              payment_method: val('payment_method'),
              installments: val('installments'),
              start_date: val('start_date'),
              renewal_date: val('renewal_date'),
              status: 'Ativa',
            };
            const payload = isExisting
              ? {
                  mode: 'existing',
                  client_id: state.existing.id,
                  client: {
                    cpf: f.cpf || '',
                    phone: f.phone || '',
                    email: f.email || '',
                    birth_date: f.birth_date || '',
                  },
                  policy,
                }
              : {
                  mode: 'new',
                  client: {
                    name: val('name'),
                    cpf: val('cpf'),
                    phone: val('phone'),
                    email: val('email'),
                    birth_date: val('birth_date'),
                  },
                  policy,
                };

            const btn = form.querySelector('button[type="submit"]');
            btn.disabled = true;
            errBox.hidden = true;
            try {
              const res = await api(`/api/imports/${d.id}/commit`, { method: 'POST', body: payload });
              committed = true;
              pendingImportId = null;
              close();
              toast(isExisting ? 'Apólice importada para o cliente.' : 'Cliente e apólice salvos a partir do PDF.');
              if (location.hash === `#/clients/${res.client_id}`) route();
              else navigate(`#/clients/${res.client_id}`);
            } catch (err) {
              const existing = err.data && err.data.code === 'DUPLICATE_POLICY' && err.data.existing;
              errBox.innerHTML =
                esc(err.message || 'Não foi possível salvar.') +
                (existing ? ` <a href="#/clients/${existing.client_id}" data-goto="${existing.client_id}">Ver cliente</a>` : '');
              errBox.hidden = false;
              btn.disabled = false;
            }
          });
        }

        showUpload();
      },
    });

    handle.onDismiss = () => {
      if (!committed) discardPending();
    };
  };

  /* ------------------------------------------------------------------ */
  /* Clientes                                                            */
  /* ------------------------------------------------------------------ */

  function clientRowHtml(c) {
    const nr = c.next_renewal;
    const b = c.birthday;
    let bdayHtml = '—';
    if (c.birth_date) {
      bdayHtml = fmtDate(c.birth_date);
      if (b) {
        if (b.days_until === 0) bdayHtml += ' <span class="badge success">Hoje 🎉</span>';
        else if (b.days_until <= 15 && b.turning >= 1) bdayHtml += ` <span class="badge info">Em ${b.days_until}d</span>`;
      }
    }
    let policiesHtml = '—';
    if (c.active_policy_count > 0) {
      policiesHtml = `<span class="count-pill">${c.active_policy_count} ativa${c.active_policy_count === 1 ? '' : 's'}</span>`;
    } else if (c.policy_count > 0) {
      policiesHtml = `<span class="count-pill muted-pill">${c.policy_count} cancelada${c.policy_count === 1 ? '' : 's'}</span>`;
    }
    const nrPay =
      nr && (nr.payment_method || nr.installments)
        ? `<span class="cell-sub">${esc(nr.payment_method || 'Pagamento')}${nr.installments ? ` · ${esc(nr.installments)}x` : ''}</span>`
        : '';
    const renewalHtml = nr
      ? `<span class="cell-main">${fmtDate(nr.renewal_date)}</span><span class="cell-sub">${esc(nr.policy_number)} ${daysBadge(nr.days_until)}</span>${nrPay}`
      : `<span class="muted small">Sem apólice ativa</span>`;

    return `<tr>
        <td>
          <a class="person" href="#/clients/${c.id}" title="${esc(c.name)}">
            <span class="avatar av-${avatarColor(c.name)}">${esc(initials(c.name))}</span>
            <span>
              <span class="cell-main">${esc(c.name)}</span>
              ${c.email ? `<span class="cell-sub">${esc(c.email)}</span>` : ''}
            </span>
          </a>
        </td>
        <td class="nowrap-cell col-optional">${esc(c.phone) || '—'}</td>
        <td>${bdayHtml}</td>
        <td class="col-optional">${policiesHtml}</td>
        <td>${renewalHtml}</td>
        <td class="td-actions">
          <button class="icon-btn" title="Editar cliente" onclick="App.openClientModal(${c.id})">${icon('edit')}</button>
          <button class="icon-btn danger" title="Excluir cliente" onclick="App.deleteClient(${c.id})">${icon('trash')}</button>
        </td>
      </tr>`;
  }

  let clientsLoadSeq = 0;

  async function loadClientsList() {
    const seq = ++clientsLoadSeq;
    const list = document.getElementById('clients-list');
    if (!list) return;
    try {
      const search = App.state.search;
      const clients = await api('/api/clients' + (search ? `?search=${encodeURIComponent(search)}` : ''));
      if (seq !== clientsLoadSeq) return;
      const list2 = document.getElementById('clients-list');
      if (!list2) return;

      const countEl = document.getElementById('clients-count');
      if (countEl) {
        countEl.textContent = `${clients.length} cliente${clients.length === 1 ? '' : 's'} encontrado${clients.length === 1 ? '' : 's'}`;
      }

      if (!clients.length) {
        list2.innerHTML = search
          ? `<div class="empty">${icon('search', 'empty-ic')}<h3>Nenhum cliente encontrado</h3><p>Não encontramos resultados para “${esc(search)}”. Tente outro nome, apólice, telefone ou e-mail.</p></div>`
          : `<div class="empty">${icon('users', 'empty-ic')}<h3>Nenhum cliente cadastrado</h3><p>Envie o PDF de uma apólice para cadastrar cliente e apólice automaticamente, ou cadastre manualmente.</p><div class="empty-actions"><button class="btn import" onclick="App.openImportModal()">${icon('sparkles')} Importar apólice (PDF)</button><button class="btn ghost" onclick="App.openClientModal()">${icon('plus')} Cadastrar manualmente</button></div></div>`;
        return;
      }

      list2.innerHTML = `<div class="table-wrap"><table class="table clients-table">
          <thead>
            <tr>
              <th>Cliente</th><th class="col-optional">Telefone</th><th>Aniversário</th><th class="col-optional">Apólices</th><th>Próxima renovação</th><th class="td-actions">Ações</th>
            </tr>
          </thead>
          <tbody>${clients.map(clientRowHtml).join('')}</tbody>
        </table></div>`;
    } catch (err) {
      if (seq !== clientsLoadSeq) return;
      list.innerHTML = `<div class="error-box">${icon('alert')} <span>${esc(err.message)}</span></div>`;
    }
  }

  async function renderClients(main, token) {
    if (token !== routeSeq) return;
    clientsLoadSeq++; // invalida buscas pendentes de renderizações anteriores
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Clientes</h1>
          <p class="muted" id="clients-count">Carregando...</p>
        </div>
        <div class="head-actions">
          <button class="btn import" onclick="App.openImportModal()">${icon('sparkles')} Importar apólice (PDF)</button>
          <button class="btn primary" onclick="App.openClientModal()">${icon('plus')} Novo cliente</button>
        </div>
      </div>
      <div class="panel">
        <div class="panel-toolbar">
          <div class="search-box">
            ${icon('search')}
            <input id="client-search" type="search" placeholder="Buscar por nome, apólice, telefone, e-mail, seguradora..." value="${esc(App.state.search)}" autocomplete="off" />
          </div>
        </div>
        <div id="clients-list">${loadingHtml()}</div>
      </div>`;

    const input = document.getElementById('client-search');
    let timer = null;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        App.state.search = input.value.trim();
        loadClientsList();
      }, 250);
    });
    input.addEventListener('search', () => {
      clearTimeout(timer);
      App.state.search = input.value.trim();
      loadClientsList();
    });

    await loadClientsList();
  }

  /* ------------------------------------------------------------------ */
  /* Detalhe do cliente                                                  */
  /* ------------------------------------------------------------------ */

  function infoItem(label, valueHtml) {
    return `<div class="info-item"><span class="label">${esc(label)}</span><span class="info-value">${valueHtml}</span></div>`;
  }

  function policyCardHtml(p) {
    const cancelled = p.status === 'Cancelada';
    return `<article class="policy-card ${cancelled ? 'cancelled' : ''}">
        <div class="policy-top">
          <div>
            <div class="policy-title">
              <span class="policy-number">${esc(p.policy_number)}</span>
              ${p.insurance_type ? `<span class="badge type">${esc(p.insurance_type)}</span>` : ''}
              <span class="badge ${cancelled ? 'neutral' : 'success'}">${esc(p.status)}</span>
            </div>
            <div class="muted small" style="margin-top:3px">${esc(p.insurer || 'Seguradora não informada')}</div>
          </div>
          <div class="policy-actions">
            ${!cancelled ? `<button class="btn ghost sm" title="Avança a data de renovação em 1 ano" onclick="App.renewPolicy(${p.id})">${icon('refresh')} Renovar +1 ano</button>` : ''}
            <button class="btn ghost sm" onclick="App.openPolicyModal(${p.client_id}, ${p.id})">${icon('edit')} Editar</button>
            <button class="btn danger-ghost sm" onclick="App.deletePolicy(${p.id})">${icon('trash')} Excluir</button>
          </div>
        </div>
        <div class="policy-info">
          <div><span class="label">Prêmio</span><span>${fmtMoney(p.premium)}</span></div>
          <div><span class="label">Pagamento</span><span>${paymentBadgeHtml(p)}</span></div>
          <div><span class="label">Início</span><span>${fmtDate(p.start_date)}</span></div>
          <div><span class="label">Renovação</span><span>${fmtDate(p.renewal_date)} ${cancelled ? '' : daysBadge(p.days_until)}</span></div>
          <div><span class="label">Observações</span><span>${esc(p.notes) || '—'}</span></div>
        </div>
      </article>`;
  }

  async function renderClientDetail(main, id, token) {
    main.innerHTML = loadingHtml();
    const c = await api(`/api/clients/${id}`);
    if (token !== routeSeq) return;

    const b = c.birthday;
    const activeCount = c.policies.filter((p) => p.status === 'Ativa').length;
    const telHref = c.phone ? 'tel:' + c.phone.replace(/[^\d+]/g, '') : null;

    let birthHtml = '—';
    if (c.birth_date) {
      birthHtml = fmtDate(c.birth_date);
      if (b) {
        let extra = `Faz ${b.turning} anos`;
        if (b.days_until === 0) extra += ' · 🎂 Hoje!';
        else if (b.days_until <= 30) extra += ` · em ${b.days_until} dia${b.days_until === 1 ? '' : 's'}`;
        birthHtml += `<span class="cell-sub">${esc(extra)}</span>`;
      }
    }

    main.innerHTML = `
      <a class="back-link" href="#/clients">${icon('back')} Voltar para clientes</a>
      <div class="page-head">
        <div class="detail-title">
          <span class="avatar avatar-lg av-${avatarColor(c.name)}">${esc(initials(c.name))}</span>
          <div>
            <h1>${esc(c.name)}</h1>
            <p class="muted">${c.policies.length} apólice${c.policies.length === 1 ? '' : 's'} · ${activeCount} ativa${activeCount === 1 ? '' : 's'} · Cliente desde ${fmtDateTime(c.created_at)}</p>
          </div>
        </div>
        <div class="head-actions">
          <button class="btn import" onclick="App.openImportModal({ clientId: ${c.id}, clientName: ${esc(JSON.stringify(c.name))} })">${icon('sparkles')} Importar PDF</button>
          <button class="btn ghost" onclick="App.openClientModal(${c.id})">${icon('edit')} Editar</button>
          <button class="btn danger-ghost" onclick="App.deleteClient(${c.id})">${icon('trash')} Excluir</button>
          <button class="btn primary" onclick="App.openPolicyModal(${c.id})">${icon('plus')} Nova apólice</button>
        </div>
      </div>

      <section class="panel info-panel">
        <div class="info-grid">
          ${infoItem('CPF / CNPJ', c.cpf ? esc(c.cpf) : '—')}
          ${infoItem('Telefone', telHref ? `<a href="${esc(telHref)}">${esc(c.phone)}</a>` : '—')}
          ${infoItem('E-mail', c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : '—')}
          ${infoItem('Data de nascimento', birthHtml)}
          ${infoItem('Endereço', c.address ? esc(c.address) : '—')}
          ${infoItem('Observações', c.notes ? esc(c.notes) : '—')}
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2>${icon('shield')} Apólices <span class="count-pill">${c.policies.length}</span></h2>
          <button class="btn primary sm" onclick="App.openPolicyModal(${c.id})">${icon('plus')} Nova apólice</button>
        </div>
        <div class="policy-list">
          ${
            c.policies.length
              ? c.policies.map(policyCardHtml).join('')
              : `<div class="empty">${icon('shield', 'empty-ic')}<h3>Nenhuma apólice cadastrada</h3><p>Importe o PDF da apólice para preencher os dados automaticamente ou adicione manualmente.</p><button class="btn primary" onclick="App.openPolicyModal(${c.id})">${icon('plus')} Adicionar apólice</button></div>`
          }
        </div>
      </section>`;
  }

  /* ------------------------------------------------------------------ */
  /* Pagamentos e boletos                                                */
  /* ------------------------------------------------------------------ */

  function renderPaymentsView() {
    const policies = App._paymentPolicies || [];
    const method = App.state.paymentMethod;
    const base = App.state.paymentsActiveOnly ? policies.filter((p) => p.status === 'Ativa') : policies;

    const tabsEl = document.getElementById('payment-tabs');
    if (tabsEl) {
      const options = ['all'].concat(PAYMENT_METHODS);
      tabsEl.innerHTML = options
        .map((m) => {
          const label = m === 'all' ? 'Todos' : m;
          const count = base.filter((p) => matchesPaymentMethod(p, m)).length;
          const slug = paymentMethodSlug(m);
          return `<button type="button" class="tab ${method === m ? 'active' : ''}" data-method="${esc(m)}" onclick="App.setPaymentsMethod('${slug}')">${esc(label)} (${count})</button>`;
        })
        .join('');
    }

    const list = document.getElementById('payments-list');
    if (!list) return;

    const rows = base
      .filter((p) => matchesPaymentMethod(p, method))
      .sort(
        (a, b) =>
          String(a.renewal_date).localeCompare(String(b.renewal_date)) ||
          String(a.client_name).localeCompare(String(b.client_name), 'pt-BR')
      );

    if (!rows.length) {
      const activeLabel = App.state.paymentsActiveOnly ? ' ativa' : '';
      const title =
        method === 'all'
          ? `Nenhuma apólice${activeLabel} cadastrada`
          : `Nenhuma apólice${activeLabel} com pagamento via ${esc(method)}`;
      list.innerHTML = `<div class="empty">${icon('card', 'empty-ic')}<h3>${title}</h3><p>Cadastre a forma de pagamento e as parcelas nas apólices para acompanhar boletos, cartões e débitos aqui.</p></div>`;
      return;
    }

    list.innerHTML = `<div class="table-wrap"><table class="table">
        <thead>
          <tr>
            <th>Cliente</th><th>Apólice / seguradora</th><th>Tipo de seguro</th><th>Pagamento</th><th>Parcelas</th><th>Renovação</th><th class="td-actions">Ações</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map((p) => {
              const cancelled = p.status === 'Cancelada';
              const sub = [p.insurer || 'Seguradora não informada', p.premium !== null && p.premium !== undefined ? fmtMoney(p.premium) : null]
                .filter(Boolean)
                .join(' · ');
              const methodBadge = p.payment_method
                ? `<span class="badge ${p.payment_method === 'Boleto' ? 'warning' : 'neutral'}">${esc(p.payment_method)}</span>`
                : '<span class="muted small">—</span>';
              return `<tr>
                <td>
                  <a class="person" href="#/clients/${p.client_id}" title="${esc(p.client_name)}">
                    <span class="avatar av-${avatarColor(p.client_name)}">${esc(initials(p.client_name))}</span>
                    <span>
                      <span class="cell-main">${esc(p.client_name)}</span>
                      ${p.client_phone ? `<span class="cell-sub">${esc(p.client_phone)}</span>` : p.client_email ? `<span class="cell-sub">${esc(p.client_email)}</span>` : ''}
                    </span>
                  </a>
                </td>
                <td>
                  <span class="cell-main">${esc(p.policy_number)}</span>
                  <span class="cell-sub">${esc(sub)}</span>
                </td>
                <td>${p.insurance_type ? `<span class="badge type">${esc(p.insurance_type)}</span>` : '—'}</td>
                <td>${methodBadge}</td>
                <td>${p.installments ? `<span class="cell-main">${esc(p.installments)}x</span>` : '<span class="muted small">—</span>'}</td>
                <td>
                  <span class="cell-main">${fmtDate(p.renewal_date)}</span>
                  <span class="cell-sub">${cancelled ? '<span class="badge neutral">Cancelada</span>' : daysBadge(p.days_until)}</span>
                </td>
                <td class="td-actions">
                  <button class="icon-btn" title="Editar apólice" onclick="App.openPolicyModal(${p.client_id}, ${p.id})">${icon('edit')}</button>
                  <a class="link" href="#/clients/${p.client_id}">Ver cliente →</a>
                </td>
              </tr>`;
            })
            .join('')}
        </tbody>
      </table></div>`;
  }

  async function renderPayments(main, sub, token) {
    App.state.paymentMethod = sub ? paymentSlugToMethod(sub) : 'all';
    main.innerHTML = loadingHtml();
    const policies = await api('/api/policies');
    if (token !== routeSeq) return;

    App._paymentPolicies = policies;
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Pagamentos e boletos</h1>
          <p class="muted">Veja quem paga por boleto, cartão ou débito, o tipo de seguro e a seguradora para emitir cada boleto na plataforma correta.</p>
        </div>
      </div>
      <div class="panel">
        <div class="panel-toolbar">
          <div class="tabs" id="payment-tabs"></div>
          <label class="check-inline">
            <input type="checkbox" id="payments-active-only" ${App.state.paymentsActiveOnly ? 'checked' : ''} />
            Somente apólices ativas
          </label>
        </div>
        <div id="payments-list"></div>
      </div>`;

    const activeOnly = document.getElementById('payments-active-only');
    activeOnly.addEventListener('change', () => {
      App.state.paymentsActiveOnly = activeOnly.checked;
      renderPaymentsView();
    });

    renderPaymentsView();
  }

  App.setPaymentsMethod = function (slug) {
    App.state.paymentMethod = paymentSlugToMethod(slug);
    try {
      history.replaceState(null, '', slug && slug !== 'all' ? `#/payments/${slug}` : '#/payments');
    } catch (_) {
      /* ignore */
    }
    renderPaymentsView();
  };

  /* ------------------------------------------------------------------ */
  /* Renovações                                                          */
  /* ------------------------------------------------------------------ */

  const RENEWAL_TABS = [
    { key: '15', label: 'Próximos 15 dias' },
    { key: '30', label: 'Próximos 30 dias' },
    { key: 'overdue', label: 'Vencidas' },
    { key: 'all', label: 'Todas' },
  ];

  function filterRenewals(policies, tab) {
    if (tab === 'all') return policies.slice().sort((a, b) => String(a.renewal_date).localeCompare(String(b.renewal_date)));
    const active = policies.filter((p) => p.status === 'Ativa');
    if (tab === 'overdue') {
      return active.filter((p) => p.days_until < 0).sort((a, b) => a.days_until - b.days_until);
    }
    const max = Number(tab) || 15;
    return active.filter((p) => p.days_until >= 0 && p.days_until <= max).sort((a, b) => a.days_until - b.days_until);
  }

  function renderRenewalsList(all) {
    const list = document.getElementById('renewals-list');
    if (!list) return;
    const tab = App.state.renewalsTab;
    const rows = filterRenewals(all, tab);

    if (!rows.length) {
      const msgs = {
        '15': ['Nenhuma renovação nos próximos 15 dias', 'Tudo em dia por aqui! Quando uma apólice ativa estiver perto de vencer, ela aparece nesta lista.'],
        '30': ['Nenhuma renovação nos próximos 30 dias', 'Nenhuma apólice ativa vence neste período.'],
        overdue: ['Nenhuma renovação vencida', 'Nenhuma apólice ativa está com o vencimento em atraso.'],
        all: ['Nenhuma apólice cadastrada', 'Cadastre um cliente e adicione a primeira apólice.'],
      };
      const m = msgs[tab] || msgs['15'];
      list.innerHTML = `<div class="empty">${icon('shield', 'empty-ic')}<h3>${esc(m[0])}</h3><p>${esc(m[1])}</p></div>`;
      return;
    }

    list.innerHTML = `<div class="table-wrap"><table class="table">
        <thead>
          <tr>
            <th>Cliente</th><th>Apólice</th><th>Renovação</th><th class="td-actions">Ações</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map((p) => {
              const cancelled = p.status === 'Cancelada';
              const subParts = [p.insurer, p.insurance_type].filter(Boolean).join(' · ');
              const premium = p.premium !== null && p.premium !== undefined ? fmtMoney(p.premium) : null;
              return `<tr>
                <td>
                  <a class="person" href="#/clients/${p.client_id}" title="${esc(p.client_name)}">
                    <span class="avatar av-${avatarColor(p.client_name)}">${esc(initials(p.client_name))}</span>
                    <span>
                      <span class="cell-main">${esc(p.client_name)}</span>
                      ${p.client_phone ? `<span class="cell-sub">${esc(p.client_phone)}</span>` : ''}
                    </span>
                  </a>
                </td>
                <td>
                  <span class="cell-main">${esc(p.policy_number)}</span>
                  <span class="cell-sub">${esc(subParts) || '—'}${premium ? ' · ' + esc(premium) : ''}</span>
                </td>
                <td>
                  <span class="cell-main">${fmtDate(p.renewal_date)}</span>
                  <span class="cell-sub">${cancelled ? '<span class="badge neutral">Cancelada</span>' : daysBadge(p.days_until)}</span>
                </td>
                <td class="td-actions">
                  ${!cancelled ? `<button class="btn ghost sm" title="Avança a data de renovação em 1 ano" onclick="App.renewPolicy(${p.id})">${icon('refresh')} Renovar</button>` : ''}
                </td>
              </tr>`;
            })
            .join('')}
        </tbody>
      </table></div>`;
  }

  async function renderRenewals(main, sub, token) {
    if (['15', '30', 'overdue', 'all'].includes(sub)) App.state.renewalsTab = sub;
    main.innerHTML = loadingHtml();
    const policies = await api('/api/policies');
    if (token !== routeSeq) return;

    const active = policies.filter((p) => p.status === 'Ativa');
    const counts = {
      '15': active.filter((p) => p.days_until >= 0 && p.days_until <= 15).length,
      '30': active.filter((p) => p.days_until >= 0 && p.days_until <= 30).length,
      overdue: active.filter((p) => p.days_until < 0).length,
      all: policies.length,
    };

    const tabs = RENEWAL_TABS.map(
      (t) =>
        `<button type="button" class="tab ${App.state.renewalsTab === t.key ? 'active' : ''}" data-tab="${t.key}" onclick="App.setRenewalsTab('${t.key}')">${t.label} (${counts[t.key]})</button>`
    ).join('');

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Renovações</h1>
          <p class="muted">Acompanhe os vencimentos das apólices e renove com um clique.</p>
        </div>
      </div>
      <div class="panel">
        <div class="panel-toolbar">
          <div class="tabs" id="renewal-tabs">${tabs}</div>
        </div>
        <div id="renewals-list"></div>
      </div>`;

    App._renewalsPolicies = policies;
    renderRenewalsList(policies);
  }

  App.setRenewalsTab = function (key) {
    App.state.renewalsTab = key;
    try {
      history.replaceState(null, '', `#/renewals/${key}`);
    } catch (_) {
      /* ignore */
    }
    document.querySelectorAll('#renewal-tabs .tab').forEach((el) => {
      el.classList.toggle('active', el.dataset.tab === key);
    });
    if (App._renewalsPolicies) renderRenewalsList(App._renewalsPolicies);
  };

  /* ------------------------------------------------------------------ */
  /* Aniversariantes                                                     */
  /* ------------------------------------------------------------------ */

  function renderBirthdaysList() {
    const list = document.getElementById('birthdays-list');
    if (!list) return;
    const month = App.state.birthdayMonth;
    const rows = (App._birthdayClients || []).filter((c) => month === 'all' || c.birthday.birth_month === Number(month));

    if (month === 'all') {
      rows.sort((a, b) => a.birthday.days_until - b.birthday.days_until);
    } else {
      rows.sort((a, b) => a.birthday.birth_day - b.birthday.birth_day);
    }

    if (!rows.length) {
      list.innerHTML = `<div class="empty">${icon('gift', 'empty-ic')}<h3>Nenhum aniversariante${month === 'all' ? ' cadastrado' : ' neste mês'}</h3><p>Cadastre a data de nascimento dos seus clientes para acompanhar os aniversários aqui.</p></div>`;
      return;
    }

    list.innerHTML = `<div class="table-wrap"><table class="table">
        <thead>
          <tr><th>Cliente</th><th class="col-optional">Nascimento</th><th>Próximo aniversário</th><th>Situação</th><th class="td-actions">Ações</th></tr>
        </thead>
        <tbody>
          ${rows
            .map((c) => {
              const b = c.birthday;
              const wa = whatsappLink(c.phone, `Olá, ${c.name}! Feliz aniversário! 🎉`);
              const badge =
                b.days_until === 0
                  ? '<span class="badge success">🎉 Hoje!</span>'
                  : b.days_until <= 30
                    ? `<span class="badge info">Em ${b.days_until} dia${b.days_until === 1 ? '' : 's'}</span>`
                    : '<span class="muted small">—</span>';
              return `<tr>
                <td>
                  <a class="person" href="#/clients/${c.id}" title="${esc(c.name)}">
                    <span class="avatar av-${avatarColor(c.name)}">${esc(initials(c.name))}</span>
                    <span>
                      <span class="cell-main">${esc(c.name)}</span>
                      ${c.email ? `<span class="cell-sub">${esc(c.email)}</span>` : ''}
                    </span>
                  </a>
                </td>
                <td class="nowrap-cell col-optional">${fmtDate(c.birth_date)}</td>
                <td>
                  <span class="cell-main nowrap-cell">${fmtDate(b.next_birthday)}</span>
                  <span class="cell-sub">Faz ${b.turning} anos</span>
                </td>
                <td>${badge}</td>
                <td class="td-actions">
                  ${wa ? `<a class="btn ghost sm" href="${esc(wa)}" target="_blank" rel="noopener">${icon('whatsapp')} Parabenizar</a>` : '<span class="muted small">—</span>'}
                </td>
              </tr>`;
            })
            .join('')}
        </tbody>
      </table></div>`;
  }

  async function renderBirthdays(main, token) {
    main.innerHTML = loadingHtml();
    const clients = await api('/api/clients');
    if (token !== routeSeq) return;

    const withBday = clients.filter((c) => c.birth_date && c.birthday);
    const selected = App.state.birthdayMonth;
    const options = [
      `<option value="all" ${selected === 'all' ? 'selected' : ''}>Todos os meses</option>`,
      ...MONTHS.map((m, i) => `<option value="${i + 1}" ${Number(selected) === i + 1 ? 'selected' : ''}>${m}</option>`),
    ].join('');

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Aniversariantes</h1>
          <p class="muted">Nunca perca a chance de parabenizar seus clientes.</p>
        </div>
      </div>
      <div class="panel">
        <div class="panel-toolbar">
          <div class="filter-inline">
            <label for="bday-month">Mês:</label>
            <select id="bday-month">${options}</select>
          </div>
        </div>
        <div id="birthdays-list"></div>
      </div>`;

    document.getElementById('bday-month').addEventListener('change', (e) => {
      App.state.birthdayMonth = e.target.value;
      renderBirthdaysList();
    });

    App._birthdayClients = withBday;
    renderBirthdaysList();
  }

  /* ------------------------------------------------------------------ */
  /* Conta do usuário (sessão, senha e saída)                             */
  /* ------------------------------------------------------------------ */

  function renderUserBox() {
    const user = App.user;
    if (!user) return;
    const displayName = user.name || user.username;
    const avatar = document.getElementById('su-avatar');
    const name = document.getElementById('su-name');
    const role = document.getElementById('su-role');
    const warn = document.getElementById('su-warning');

    if (avatar) avatar.textContent = initials(displayName);
    if (name) name.textContent = displayName;
    if (role) role.textContent = `${user.username}${user.role === 'admin' ? ' · administrador' : ''}`;
    if (warn) warn.hidden = !user.must_change_password;
  }

  App.openPasswordModal = function () {
    openModal({
      title: 'Alterar senha',
      size: 'sm',
      bodyHtml: `<form id="password-form" novalidate>
          <p class="muted small" style="margin:0 0 14px;">Use pelo menos 8 caracteres, combinando letras e números.</p>
          <div class="field">
            <label for="pw-current">Senha atual</label>
            <input id="pw-current" name="current_password" type="password" autocomplete="current-password" required />
          </div>
          <div class="field" style="margin-top:12px;">
            <label for="pw-new">Nova senha</label>
            <input id="pw-new" name="new_password" type="password" autocomplete="new-password" required />
          </div>
          <div class="field" style="margin-top:12px;">
            <label for="pw-confirm">Confirmar nova senha</label>
            <input id="pw-confirm" name="confirm_password" type="password" autocomplete="new-password" required />
          </div>
          <div class="form-error" id="pw-error" hidden></div>
          <div class="form-actions">
            <button type="button" class="btn ghost" data-cancel>Cancelar</button>
            <button type="submit" class="btn primary">Salvar nova senha</button>
          </div>
        </form>`,
      onMount(body, close) {
        const form = body.querySelector('#password-form');
        const errorBox = body.querySelector('#pw-error');
        const submit = form.querySelector('button[type="submit"]');
        const showError = (msg) => {
          errorBox.textContent = msg;
          errorBox.hidden = false;
        };

        body.querySelector('[data-cancel]').onclick = close;
        form.addEventListener('input', () => {
          errorBox.hidden = true;
        });

        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          errorBox.hidden = true;

          const current = form.current_password.value;
          const next = form.new_password.value;
          const confirm = form.confirm_password.value;

          if (!current) return showError('Informe a senha atual.');
          if (next.length < 8) return showError('A nova senha deve ter pelo menos 8 caracteres.');
          if (!/[a-zA-Z]/.test(next) || !/\d/.test(next)) return showError('A nova senha deve combinar letras e números.');
          if (next !== confirm) return showError('As senhas novas não coincidem.');
          if (next === current) return showError('A nova senha deve ser diferente da atual.');

          submit.disabled = true;
          try {
            const res = await api('/api/auth/password', {
              method: 'POST',
              body: { current_password: current, new_password: next },
            });
            App.user = res.user || { ...App.user, must_change_password: false };
            renderUserBox();
            close();
            toast('Senha alterada com sucesso.');
          } catch (err) {
            showError(err.message || 'Não foi possível alterar a senha.');
            submit.disabled = false;
          }
        });
      },
    });
  };

  App.logout = async function () {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch (_) {
      /* segue para o login mesmo sem conexão */
    }
    location.replace('/login.html');
  };

  async function initAuth() {
    const pwdBtn = document.getElementById('btn-change-password');
    const warnBtn = document.getElementById('su-warning');
    const logoutBtn = document.getElementById('btn-logout');

    if (pwdBtn) pwdBtn.addEventListener('click', () => App.openPasswordModal());
    if (warnBtn) warnBtn.addEventListener('click', () => App.openPasswordModal());
    if (logoutBtn) logoutBtn.addEventListener('click', () => App.logout());

    try {
      const data = await api('/api/auth/session');
      App.user = data.user;
      renderUserBox();
    } catch (_) {
      /* em 401 o api() já redireciona para a tela de login */
    }
  }

  /* ------------------------------------------------------------------ */
  /* Inicialização                                                       */
  /* ------------------------------------------------------------------ */

  window.addEventListener('hashchange', route);
  window.addEventListener('DOMContentLoaded', () => {
    if (!location.hash) location.hash = '#/dashboard';
    initAuth();
    route();
  });
})();
