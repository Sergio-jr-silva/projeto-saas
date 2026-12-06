(() => {
  const cfg = window.NEXO_CONFIG || {};
  const menuButton = document.querySelector('.menu');
  const navigation = document.querySelector('.top nav');

  if (menuButton && navigation) {
    menuButton.addEventListener('click', () => {
      const open = navigation.classList.toggle('open');
      menuButton.setAttribute('aria-expanded', String(open));
    });
    navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
      navigation.classList.remove('open');
      menuButton.setAttribute('aria-expanded', 'false');
    }));
  }

  const year = document.querySelector('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  const supportEmail = cfg.SUPPORT_EMAIL || 'nexoscomprasoficial@gmail.com';
  document.querySelectorAll('[data-support-email]').forEach((el) => {
    el.textContent = supportEmail;
    if (el.tagName === 'A') el.setAttribute('href', `mailto:${supportEmail}`);
  });

  function resolveApiBase() {
    if (cfg.API_URL && String(cfg.API_URL).trim()) return String(cfg.API_URL).trim().replace(/\/+$/, '');
    const { protocol, hostname, origin } = window.location;
    if (hostname.includes('nexoscompras.com.br')) return 'https://api.nexoscompras.com.br';
    if (hostname.endsWith('.up.railway.app')) return origin;
    if (hostname && hostname !== 'localhost' && hostname !== '127.0.0.1') return `${protocol}//${hostname}:5000`;
    return 'http://localhost:5000';
  }

  function resolveAppBase() {
    if (cfg.APP_URL && String(cfg.APP_URL).trim()) return String(cfg.APP_URL).trim().replace(/\/+$/, '');
    const { protocol, hostname, origin } = window.location;
    if (hostname.includes('nexoscompras.com.br')) return 'https://app.nexoscompras.com.br';
    if (hostname.endsWith('.up.railway.app')) return origin;
    if (hostname === 'localhost' || hostname === '127.0.0.1') return 'http://localhost:5173';
    return origin;
  }

  const appBase = resolveAppBase();
  document.querySelectorAll('[data-signup-link]').forEach((el) => {
    const plan = el.getAttribute('data-plan') || '';
    const url = plan ? `${appBase}/cadastro?plano=${encodeURIComponent(plan)}` : `${appBase}/cadastro`;
    el.setAttribute('href', url);
  });
  document.querySelectorAll('[data-app-login]').forEach((el) => {
    el.setAttribute('href', `${appBase}/login`);
  });

  const plansGrid = document.querySelector('#plans-grid');
  const plansStatus = document.querySelector('#plans-status');

  function formatMoney(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return null;
    return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function normalizePlan(p) {
    const nome = p.nome || p.name || p.plano || 'Plano';
    const preco = p.precoMensal ?? p.valorMensal ?? p.mensalidade ?? p.price ?? p.valor;
    const precoFmt = formatMoney(preco);
    const descricao = p.descricao || p.description || 'Plano para gestão de compras.';
    const limites = [];
    if (p.maxUsuarios) limites.push(`Até ${p.maxUsuarios} usuários`);
    if (p.maxProdutos) limites.push(`Até ${Number(p.maxProdutos).toLocaleString('pt-BR')} produtos`);
    if (p.maxFornecedores) limites.push(`Até ${p.maxFornecedores} fornecedores`);
    if (p.maxCotacoesMes) limites.push(`Até ${p.maxCotacoesMes} cotações/mês`);
    if (Array.isArray(p.recursos)) limites.push(...p.recursos);
    if (Array.isArray(p.features)) limites.push(...p.features);
    if (limites.length === 0) limites.push('Recursos conforme contratação', 'Importação de produtos por planilha', 'Suporte por e-mail');
    return { nome, precoFmt, descricao, limites, destaque: !!(p.destaque || p.recomendado || /crescimento|profissional/i.test(nome)), cta: `Assinar ${nome}` };
  }

  function renderPlans(plans, fromApi) {
    if (!plansGrid) return;
    plansGrid.innerHTML = '';
    plans.forEach((p) => {
      const card = document.createElement('article');
      card.className = `plan-card ${p.destaque ? 'featured' : ''}`;
      const limitsHtml = (p.limites || []).map((l) => `<li>${String(l)}</li>`).join('');
      const priceHtml = p.precoFmt
        ? `<div class="plan-price">${p.precoFmt}<small>/mês</small></div>`
        : `<div class="plan-price plan-price-muted">Valor sob consulta<small>configurado no painel</small></div>`;
      const href = `${appBase}/cadastro?plano=${encodeURIComponent(p.nome)}`;
      card.innerHTML = `
        ${p.destaque ? '<div class="plan-badge">Mais escolhido</div>' : ''}
        <h3>${p.nome}</h3>
        <p class="plan-desc">${p.descricao || ''}</p>
        ${priceHtml}
        <ul class="plan-list">${limitsHtml}</ul>
        <a class="button ${p.destaque ? 'primary' : 'secondary'} plan-cta" href="${href}">${p.cta || 'Escolher plano'}</a>
      `;
      plansGrid.appendChild(card);
    });
    if (plansStatus) {
      plansStatus.textContent = fromApi
        ? 'Planos carregados do ambiente Nexo Compras. Valores e limites conforme configuração vigente.'
        : 'Planos exibidos em modo informativo. Os valores e limites finais são confirmados no momento da contratação.';
    }
  }

  async function loadPlans() {
    const fallback = (cfg.PLANS_FALLBACK || []).map((p) => ({ ...p, precoFmt: p.precoFmt || null }));
    try {
      const base = resolveApiBase();
      const res = await fetch(`${base}/api/planos/publicos`, { headers: { 'Accept': 'application/json' } });
      if (!res.ok) throw new Error('status ' + res.status);
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data.planos || data.items || data.data || []);
      if (!Array.isArray(list) || list.length === 0) throw new Error('empty');
      renderPlans(list.map(normalizePlan), true);
    } catch (e) {
      renderPlans(fallback, false);
    }
  }

  loadPlans();
})();
