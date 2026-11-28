/* Pedidos de Compra — interface do comprador (SPA sem dependências) */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const view = $('#view');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (v) => (v == null ? '—' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
  const money4 = (v) => (v == null ? '—' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 4 }));
  const nf = (v, d = 2) => (v == null ? '—' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: d }));
  const pct = (v) => (v == null ? '—' : `${nf(v, 1)}%`);
  const dt = (d) => (d ? new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-BR') : '—');
  const dtt = (d) => (d ? new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');

  async function api(path, method = 'GET', body) {
    const r = await fetch('/api' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || `Erro ${r.status}`);
    return j;
  }
  function toast(msg, type = '') { const t = document.createElement('div'); t.className = `toast ${type}`; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3800); }
  function modal(inner, onMount) {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal">${inner}</div>`;
    bg.addEventListener('mousedown', (e) => { if (e.target === bg) bg.remove(); });
    document.body.appendChild(bg); if (onMount) onMount(bg); return bg;
  }
  const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message, 'err'); } };

  const NIVEL = { zerado: ['Zerado', 'p-red'], critico: ['Crítico', 'p-red'], baixo: ['Baixo', 'p-yellow'] };
  const ST = {
    enviado: ['Enviado', 'p-blue'], visualizado: ['Visualizado', 'p-yellow'], respondido: ['Respondido', 'p-green'], aprovado: ['Aprovado', 'p-green'], recusado: ['Não selecionado', 'p-gray'],
    confirmado: ['Confirmado', 'p-green'], faturado: ['Faturado', 'p-blue'], transporte: ['Em transporte', 'p-blue'], recebido: ['Recebido', 'p-green'], cancelado: ['Cancelado', 'p-red'], expirado: ['Expirado', 'p-red'],
    aberta: ['Em cotação', 'p-yellow'], aprovada: ['Aprovada', 'p-green'], concluida: ['Concluída', 'p-green'],
  };
  const pill = (s) => { const [t, c] = ST[s] || [s, 'p-gray']; return `<span class="pill ${c}">${t}</span>`; };

  // ----- carrinho do novo pedido (persiste na sessão) -----
  let cart = JSON.parse(sessionStorage.getItem('cart') || '{"itens":[],"marcas":[],"extras":[]}');
  const saveCart = () => sessionStorage.setItem('cart', JSON.stringify(cart));

  // ===== Gráficos SVG =====
  function barChart(meses) {
    const W = 760, H = 250, pad = 44, max = Math.max(1, ...meses.flatMap((m) => [m.compras, m.vendas]));
    const bw = Math.min(70, (W - pad) / meses.length);
    const ax = (v) => (max >= 10000 ? nf(v / 1000, 0) + 'k' : nf(v, 0));
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img">`;
    for (let i = 0; i <= 4; i++) { const y = 10 + (H - 40) * (1 - i / 4); s += `<line x1="${pad}" x2="${W}" y1="${y}" y2="${y}" stroke="#e5edf5"/><text x="${pad - 4}" y="${y + 4}" font-size="10" text-anchor="end" fill="#6b7c8f">${ax(max * i / 4)}</text>`; }
    meses.forEach((m, i) => {
      const x = pad + i * bw, h1 = (H - 40) * m.compras / max, h2 = (H - 40) * m.vendas / max;
      s += `<rect x="${x + bw * 0.12}" y="${H - 30 - h1}" width="${bw * 0.34}" height="${h1}" rx="3" fill="#2563eb"><title>Compras ${m.label}: ${money(m.compras)}</title></rect>`;
      s += `<rect x="${x + bw * 0.5}" y="${H - 30 - h2}" width="${bw * 0.34}" height="${h2}" rx="3" fill="#16a34a"><title>Vendas ${m.label}: ${money(m.vendas)}</title></rect>`;
      s += `<text x="${x + bw / 2}" y="${H - 12}" font-size="10" text-anchor="middle" fill="#6b7c8f">${m.label}</text>`;
    });
    return s + '</svg>';
  }
  function hbars(rows, color = 'var(--blue)') {
    const max = Math.max(1, ...rows.map((r) => r.v));
    return rows.map((r) => `<div class="hbar"><div class="nm" title="${esc(r.n)}">${esc(r.n)}</div><div class="bar"><i style="width:${(r.v / max * 100).toFixed(1)}%;background:${r.c || color}"></i></div><div class="right">${r.t}</div></div>`).join('') || '<div class="empty">Sem dados</div>';
  }

  // ===== Páginas =====
  const pages = {};

  pages.dashboard = async () => {
    const d = await api('/dashboard');
    if (d.semDados) return view.innerHTML = `<div class="empty">Nenhum dado do BM.FDB. Vá em <a href="#/config">Configurações</a> e sincronize.</div>`;
    const e = d.economia;
    view.innerHTML = `
      <div class="topbar"><h1>Dashboard</h1><span class="muted">Dados do BM até ${dt(d.refDate)}</span><div class="sp"></div><a class="btn primary" href="#/alertas">Ver alertas de estoque</a></div>
      <div class="grid g4">
        <div class="card kpi green"><div class="label">Economia obtida pelo app</div><div class="value pos">${money(e.vsMedia)}</div><div class="sub">vs. média das propostas • ${money(e.vsUltimo)} vs. último custo</div></div>
        <div class="card kpi blue"><div class="label">Total comprado via app</div><div class="value">${money(e.totalComprado)}</div><div class="sub">${e.cotacoes} cotação(ões) aprovada(s)</div></div>
        <div class="card kpi yellow"><div class="label">Margem média (vendas 90 dias)</div><div class="value">${pct(d.margemMedia)}</div><div class="sub">preço de venda × último custo de compra${e.margemMedia != null ? ` • compras do app: ${pct(e.margemMedia)}` : ''}</div></div>
        <div class="card kpi red"><div class="label">Alertas de estoque</div><div class="value">${d.alertas.zerado + d.alertas.critico + d.alertas.baixo}</div><div class="sub">${d.alertas.zerado} zerados • ${d.alertas.critico} críticos • ${d.alertas.baixo} baixos</div></div>
      </div>
      <div class="grid g2" style="margin-top:14px">
        <div class="card"><h2>Compras × Vendas (12 meses)</h2><div class="legend"><span><i style="background:#2563eb"></i>Compras (entradas)</span><span><i style="background:#16a34a"></i>Vendas</span></div>${barChart(d.meses)}</div>
        <div class="card"><h2>Fornecedores por volume de compras (12 meses)</h2>
          ${hbars(d.ranking.map((r) => ({ n: r.nome, v: r.total, t: money(r.total) })))}
          <div class="row" style="margin-top:10px">
            <span class="pill p-green">Mais compra: ${esc(d.maisCompra ? d.maisCompra.nome : '—')}</span>
            <span class="pill p-yellow">Menos compra: ${esc(d.menosCompra ? d.menosCompra.nome : '—')}</span></div></div>
      </div>
      <div class="grid g2" style="margin-top:14px">
        <div class="card"><h2>Maiores margens</h2>${hbars(d.melhoresMargens.map((m) => ({ n: m.nome, v: Math.max(m.margem, 0), t: pct(m.margem), c: 'var(--green)' })))}</div>
        <div class="card"><h2>Menores margens</h2>${hbars(d.pioresMargens.map((m) => ({ n: m.nome, v: Math.max(Math.abs(m.margem), 1), t: pct(m.margem), c: m.margem < 0 ? 'var(--red)' : 'var(--yellow)' })))}</div>
      </div>
      <div class="card" style="margin-top:14px"><h2>Pedidos em andamento</h2><div class="row">${Object.entries(d.cotacoes.status).map(([k, v]) => `${pill(k)} <b>${v}</b>`).join('&nbsp;&nbsp;') || '<span class="muted">Nenhum pedido ainda.</span>'}</div></div>`;
  };

  pages.alertas = async () => {
    let semGiro = sessionStorage.getItem('semGiro') === '1';
    let filtro = ''; let busca = '';
    const dados = await api('/alertas' + (semGiro ? '?semGiro=1' : ''));
    const sel = new Map(cart.itens.map((i) => [i.produtoId, i]));
    const draw = () => {
      const list = dados.filter((a) => (!filtro || a.nivel === filtro) && (!busca || (a.nome + a.codigo).toLowerCase().includes(busca)));
      $('#tb').innerHTML = list.map((a) => `<tr>
        <td><input type="checkbox" data-id="${a.produtoId}" ${sel.has(a.produtoId) ? 'checked' : ''}></td>
        <td><span class="pill ${NIVEL[a.nivel][1]}">${NIVEL[a.nivel][0]}</span></td>
        <td><b>${esc(a.nome)}</b><div class="muted" style="font-size:12px">${esc(a.codigo)} • ${esc(a.grupo)}</div></td>
        <td class="n ${a.estoque <= 0 ? 'neg' : ''}">${nf(a.estoque, 3)} ${esc(a.unidade)}${a.estoqueNegativo ? ' ⚠️' : ''}</td>
        <td class="n">${nf(a.consumoDia, 2)}/dia</td><td class="n">${a.coberturaDias == null ? '—' : nf(a.coberturaDias, 1) + ' d'}</td>
        <td class="n"><input type="number" step="any" min="0" value="${a.sugerida}" data-q="${a.produtoId}" style="width:90px;text-align:right"></td>
        <td class="n">${a.ultimoCusto ? money(a.ultimoCusto) : '—'}</td><td>${esc(a.fornecedor) || '<span class="muted">—</span>'}</td></tr>`).join('') || `<tr><td colspan="9" class="empty">Nenhum alerta com estes filtros 🎉</td></tr>`;
      $('#cnt').textContent = `${$$('#tb input[type=checkbox]:checked').length} selecionado(s)`;
    };
    view.innerHTML = `
      <div class="topbar"><h1>Alertas de estoque</h1><div class="sp"></div>
        <select id="f-n" style="width:150px"><option value="">Todos os níveis</option><option value="zerado">Zerados</option><option value="critico">Críticos</option><option value="baixo">Baixos</option></select>
        <input id="f-q" placeholder="Buscar produto…" style="width:200px">
        <label class="row" style="font-size:13px"><input type="checkbox" id="f-g" ${semGiro ? 'checked' : ''}> incluir sem giro</label></div>
      <div class="note" style="margin-bottom:12px">Consumo médio calculado pelas vendas dos últimos 90 dias (contados até a última venda registrada no BM). <b>Zerado</b>: estoque ≤ 0. <b>Crítico</b>: cobertura menor que o prazo de entrega. <b>Baixo</b>: cobertura menor que prazo + dias de segurança. ⚠️ = estoque negativo no BM (provável falta de lançamento de entrada).</div>
      <div class="card"><div class="tbl"><table><thead><tr><th></th><th>Nível</th><th>Produto</th><th class="n">Estoque</th><th class="n">Consumo</th><th class="n">Cobertura</th><th class="n">Qtd sugerida</th><th class="n">Último custo</th><th>Fornecedor padrão</th></tr></thead><tbody id="tb"></tbody></table></div>
      <div class="sticky-actions"><span class="muted" id="cnt" style="margin-right:auto;align-self:center"></span><button class="btn" id="all">Selecionar todos visíveis</button><button class="btn primary" id="mk">Criar pedido de compra →</button></div></div>`;
    draw();
    $('#f-n').onchange = (e) => { filtro = e.target.value; draw(); };
    $('#f-q').oninput = (e) => { busca = e.target.value.toLowerCase(); draw(); };
    $('#f-g').onchange = (e) => { sessionStorage.setItem('semGiro', e.target.checked ? '1' : '0'); pages.alertas(); };
    $('#tb').onchange = (e) => {
      const id = Number(e.target.dataset.id); if (!id) return;
      const a = dados.find((x) => x.produtoId === id);
      if (e.target.checked) sel.set(id, { produtoId: id, nome: a.nome, codigo: a.codigo, unidade: a.unidade, ultimoCusto: a.ultimoCusto, qtd: Number($(`[data-q="${id}"]`).value) || a.sugerida || 1 }); else sel.delete(id);
      $('#cnt').textContent = `${$$('#tb input[type=checkbox]:checked').length} selecionado(s)`;
    };
    $('#all').onclick = () => { $$('#tb input[type=checkbox]').forEach((c) => { if (!c.checked) { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); } }); };
    $('#mk').onclick = () => {
      $$('#tb [data-q]').forEach((i) => { const s = sel.get(Number(i.dataset.q)); if (s) s.qtd = Number(i.value) || s.qtd; });
      if (!sel.size) return toast('Selecione ao menos um produto', 'err');
      cart = { itens: [...sel.values()], marcas: [], extras: [] }; saveCart(); location.hash = '#/novo';
    };
  };

  pages.novo = async () => {
    const todos = await api('/fornecedores');
    const byKey = new Map(todos.map((s) => [s.key, s]));
    let cands = {};
    const refresh = async () => { cands = cart.itens.length ? await api('/candidatos', 'POST', { produtos: cart.itens.map((i) => i.produtoId) }) : {}; };
    await refresh();
    // pré-marca: fornecedor principal + até 2 do histórico
    if (!cart.marcas.length && !cart.init) {
      cart.itens.forEach((it, i) => (cands[it.produtoId] || []).slice().sort((a, b) => (b.principal - a.principal) || (b.compras - a.compras)).slice(0, 3).forEach((c) => cart.marcas.push(`${i}|${c.key}`)));
      cart.init = true; saveCart();
    }
    const cols = () => { const s = new Set(cart.extras); cart.itens.forEach((it) => (cands[it.produtoId] || []).forEach((c) => s.add(c.key))); cart.marcas.forEach((m) => s.add(m.split('|')[1])); return [...s]; };
    const draw = () => {
      const fk = cols();
      view.innerHTML = `
        <div class="topbar"><h1>Novo pedido de compra</h1><div class="sp"></div><button class="btn" id="add-p">+ Produto</button><button class="btn" id="add-f">+ Fornecedor</button><button class="btn red" id="clr">Limpar</button></div>
        ${!cart.itens.length ? `<div class="card empty">Nenhum produto no pedido. Escolha nos <a href="#/alertas">alertas de estoque</a> ou adicione manualmente.</div>` : `
        <div class="card"><div class="note" style="margin-bottom:12px">Marque quais fornecedores devem receber cada item. Cada fornecedor recebe um <b>link com código exclusivo</b> e devolve preço, quantidade e impostos (ICMS, ICMS ST, CST, IPI).</div>
        <div class="tbl"><table><thead><tr><th>Produto</th><th class="n">Quantidade</th>${fk.map((k) => `<th title="${esc((byKey.get(k) || {}).nome || '')}">${esc((byKey.get(k) || {}).fantasia || (byKey.get(k) || {}).nome || k)}<div style="font-weight:400">${!(byKey.get(k) || {}).email && !(byKey.get(k) || {}).whatsapp && !(byKey.get(k) || {}).celular ? '<span class="muted">sem contato</span>' : ''}</div></th>`).join('')}<th></th></tr></thead><tbody>
        ${cart.itens.map((it, i) => `<tr><td><b>${esc(it.nome)}</b><div class="muted" style="font-size:12px">${esc(it.codigo)} • último custo ${it.ultimoCusto ? money(it.ultimoCusto) : '—'}</div></td>
          <td class="n"><input type="number" step="any" min="0" value="${it.qtd}" data-qi="${i}" style="width:90px;text-align:right"> ${esc(it.unidade)}</td>
          ${fk.map((k) => { const c = (cands[it.produtoId] || []).find((x) => x.key === k); return `<td class="n"><input type="checkbox" data-m="${i}|${esc(k)}" ${cart.marcas.includes(`${i}|${k}`) ? 'checked' : ''}>${c ? `<div class="muted" style="font-size:11px">${c.principal ? 'principal' : ''} ${c.ultimoPreco ? money(c.ultimoPreco) : ''}</div>` : ''}</td>`; }).join('')}
          <td><button class="btn sm red" data-rm="${i}">✕</button></td></tr>`).join('')}</tbody></table></div></div>
        <div class="card" style="margin-top:14px"><div class="form-grid">
          <label class="f">Título<input id="titulo" value="${esc(cart.titulo || '')}" placeholder="Ex.: Reposição semanal"></label>
          <label class="f">Validade do link (dias)<input id="validade" type="number" min="1" value="${cart.validade || 7}"></label></div>
          <label class="f">Observações para os fornecedores<textarea id="obs" rows="2">${esc(cart.obs || '')}</textarea></label>
          <div class="row"><span class="muted">🔒 Pedido criptografado (AES-256) com código aleatório de 16 caracteres por fornecedor.</span><div class="sp" style="flex:1"></div><button class="btn primary" id="send">Gerar links e enviar →</button></div></div>`}`;
      $('#add-p').onclick = addProduct; $('#add-f').onclick = addSupplier;
      $('#clr').onclick = () => { cart = { itens: [], marcas: [], extras: [] }; saveCart(); pages.novo(); };
      const keep = () => { const t = $('#titulo'); if (t) { cart.titulo = t.value; cart.obs = $('#obs').value; cart.validade = Number($('#validade').value) || 7; } saveCart(); };
      $$('[data-qi]').forEach((i) => { i.onchange = () => { cart.itens[Number(i.dataset.qi)].qtd = Number(i.value) || 1; saveCart(); }; });
      $$('[data-m]').forEach((c) => { c.onchange = () => { const v = c.dataset.m; cart.marcas = cart.marcas.filter((x) => x !== v); if (c.checked) cart.marcas.push(v); saveCart(); }; });
      $$('[data-rm]').forEach((b) => { b.onclick = async () => { keep(); const i = Number(b.dataset.rm); cart.itens.splice(i, 1); cart.marcas = cart.marcas.map((m) => m.split('|')).filter(([x]) => Number(x) !== i).map(([x, k]) => `${Number(x) > i ? x - 1 : x}|${k}`); saveCart(); await refresh(); draw(); }; });
      const send = $('#send');
      if (send) send.onclick = guard(async () => {
        keep();
        const envios = fk.map((k) => ({ fornecedorKey: k, itens: cart.marcas.filter((m) => m.endsWith('|' + k)).map((m) => Number(m.split('|')[0])) })).filter((e) => e.itens.length);
        const r = await api('/cotacoes', 'POST', { titulo: cart.titulo, observacoes: cart.obs, validadeDias: cart.validade, itens: cart.itens.map((i) => ({ produtoId: i.produtoId, qtd: i.qtd })), envios });
        cart = { itens: [], marcas: [], extras: [] }; saveCart(); toast('Pedido criado! Compartilhe os links.', 'ok'); location.hash = `#/cotacoes/${r.id}`;
      });
    };
    const addProduct = () => {
      const m = modal(`<h2>Adicionar produto</h2><input id="mq" placeholder="Buscar por nome ou código…" autofocus><div class="tbl" style="margin-top:10px;max-height:50vh"><table><tbody id="mr"></tbody></table></div>`, (bg) => {
        const run = guard(async () => {
          const r = await api('/produtos?q=' + encodeURIComponent($('#mq', bg).value));
          $('#mr', bg).innerHTML = r.itens.map((p) => `<tr><td><b>${esc(p.nome)}</b><div class="muted" style="font-size:12px">${esc(p.codigo)} • estoque ${nf(p.estoque, 2)}</div></td><td class="n"><button class="btn sm primary" data-p='${JSON.stringify({ produtoId: p.id, nome: p.nome, codigo: p.codigo, unidade: p.unidade, ultimoCusto: p.ultimoCusto }).replace(/'/g, '&#39;')}'>Adicionar</button></td></tr>`).join('');
        });
        $('#mq', bg).oninput = run; run();
        bg.onclick = guard(async (e) => {
          const b = e.target.closest('[data-p]'); if (!b) return;
          const p = JSON.parse(b.dataset.p); if (cart.itens.some((i) => i.produtoId === p.produtoId)) return toast('Produto já está no pedido');
          const i = cart.itens.length; cart.itens.push({ ...p, qtd: 1 });
          (await api('/candidatos', 'POST', { produtos: [p.produtoId] }))[p.produtoId].slice(0, 3).forEach((c) => cart.marcas.push(`${i}|${c.key}`));
          saveCart(); toast('Adicionado', 'ok'); bg.remove(); await refresh(); draw();
        });
      });
    };
    const addSupplier = () => {
      const opts = todos.filter((s) => !cols().includes(s.key)).sort((a, b) => (a.fantasia || a.nome).localeCompare(b.fantasia || b.nome));
      modal(`<h2>Adicionar fornecedor à cotação</h2><label class="f">Fornecedor cadastrado<select id="sf"><option value="">Selecione…</option>${opts.map((s) => `<option value="${esc(s.key)}">${esc(s.fantasia || s.nome)}</option>`).join('')}</select></label>
        <div class="row"><button class="btn primary" id="ok">Adicionar</button><button class="btn" id="new">Cadastrar novo fornecedor…</button></div>`, (bg) => {
        $('#ok', bg).onclick = () => { const v = $('#sf', bg).value; if (!v) return; cart.extras.push(v); cart.itens.forEach((_, i) => cart.marcas.push(`${i}|${v}`)); saveCart(); bg.remove(); draw(); };
        $('#new', bg).onclick = () => { bg.remove(); supplierForm(null, async (f) => { cart.extras.push(f.key); cart.itens.forEach((_, i) => cart.marcas.push(`${i}|${f.key}`)); saveCart(); pages.novo(); }); };
      });
    };
    draw();
  };

  // ----- fornecedores -----
  function supplierForm(s, done) {
    const bmS = s && s.origem === 'bm';
    const f = (k, label, extra = '') => `<label class="f">${label}<input id="sf-${k}" value="${esc(s ? s[k] : '')}" ${bmS && !['email', 'whatsapp', 'contato', 'prazoEntrega'].includes(k) ? 'disabled' : ''} ${extra}></label>`;
    modal(`<h2>${s ? 'Fornecedor' : 'Novo fornecedor'}</h2>${bmS ? '<div class="note" style="margin-bottom:10px">Dados cadastrais vêm do BM.FDB (somente leitura). Você pode complementar contatos para envio dos pedidos.</div>' : ''}
      <div class="form-grid">${f('nome', 'Razão social')}${f('fantasia', 'Nome fantasia')}${f('cnpj', 'CNPJ')}${f('email', 'E-mail', 'type="email"')}${f('whatsapp', 'WhatsApp (com DDD)')}${f('contato', 'Contato')}${f('cidade', 'Cidade')}${f('uf', 'UF')}${f('prazoEntrega', 'Prazo de entrega (dias)', 'type="number"')}</div>
      <div class="row" style="margin-top:8px"><button class="btn primary" id="sv">Salvar</button>${s && !bmS ? '<button class="btn red" id="dl">Excluir</button>' : ''}</div>`, (bg) => {
      $('#sv', bg).onclick = guard(async () => {
        const body = {}; ['nome', 'fantasia', 'cnpj', 'email', 'whatsapp', 'contato', 'cidade', 'uf', 'prazoEntrega'].forEach((k) => { body[k] = $(`#sf-${k}`, bg).value; });
        const r = s ? (await api(`/fornecedores/${encodeURIComponent(s.key)}`, 'PUT', body), s) : await api('/fornecedores', 'POST', body);
        bg.remove(); toast('Fornecedor salvo', 'ok'); if (done) done(r);
      });
      const dl = $('#dl', bg); if (dl) dl.onclick = guard(async () => { if (!confirm('Excluir este fornecedor?')) return; await api(`/fornecedores/${encodeURIComponent(s.key)}`, 'DELETE'); bg.remove(); if (done) done(null); });
    });
  }

  pages.fornecedores = async () => {
    const lista = await api('/fornecedores'); let q = '';
    const draw = () => {
      const l = lista.filter((s) => !q || (s.nome + s.fantasia + s.cnpj).toLowerCase().includes(q)).sort((a, b) => ((b.historico || {}).total || 0) - ((a.historico || {}).total || 0));
      $('#tb').innerHTML = l.map((s) => `<tr><td><b>${esc(s.fantasia || s.nome)}</b><div class="muted" style="font-size:12px">${esc(s.nome)}${s.cnpj ? ' • ' + esc(s.cnpj) : ''}</div></td>
        <td>${esc(s.cidade)}${s.uf ? '/' + esc(s.uf) : ''}</td><td>${esc(s.email) || ''}${s.whatsapp || s.celular ? '<div class="muted" style="font-size:12px">' + esc(s.whatsapp || s.celular) + '</div>' : ''}${!s.email && !s.whatsapp && !s.celular ? '<span class="pill p-yellow">sem contato</span>' : ''}</td>
        <td class="n">${s.historico ? s.historico.notas : '—'}</td><td class="n">${s.historico ? money(s.historico.total) : '—'}</td><td class="n">${s.historico ? dt(s.historico.ultima) : '—'}</td>
        <td><span class="pill ${s.origem === 'bm' ? 'p-blue' : 'p-green'}">${s.origem === 'bm' ? 'BM' : 'App'}</span></td>
        <td class="n"><a class="btn sm" href="#/fornecedores/${encodeURIComponent(s.key)}">Histórico</a> <button class="btn sm" data-e="${esc(s.key)}">Editar</button></td></tr>`).join('') || '<tr><td colspan="8" class="empty">Nenhum fornecedor</td></tr>';
      $$('[data-e]').forEach((b) => { b.onclick = () => supplierForm(lista.find((s) => s.key === b.dataset.e), () => pages.fornecedores()); });
    };
    view.innerHTML = `<div class="topbar"><h1>Fornecedores</h1><div class="sp"></div><input id="q" placeholder="Buscar…" style="width:220px"><button class="btn primary" id="nv">+ Novo fornecedor</button></div>
      <div class="card"><div class="tbl"><table><thead><tr><th>Fornecedor</th><th>Cidade</th><th>Contato</th><th class="n">Notas</th><th class="n">Total comprado</th><th class="n">Última compra</th><th>Origem</th><th></th></tr></thead><tbody id="tb"></tbody></table></div></div>`;
    draw(); $('#q').oninput = (e) => { q = e.target.value.toLowerCase(); draw(); }; $('#nv').onclick = () => supplierForm(null, () => pages.fornecedores());
  };

  pages.fornecedor = async (key) => {
    const h = await api(`/fornecedores/${encodeURIComponent(key)}/historico`); const s = h.fornecedor; let tab = 'notas';
    const draw = () => {
      $('#tab').innerHTML = tab === 'notas' ? `<div class="tbl"><table><thead><tr><th>Data</th><th>NF</th><th class="n">Produtos</th><th class="n">Frete</th><th class="n">IPI</th><th class="n">ICMS ST</th><th class="n">Total</th></tr></thead><tbody>${h.notas.map((n) => `<tr><td>${dt(n.data)}</td><td>${esc(n.numero)}</td><td class="n">${money(n.totalProdutos)}</td><td class="n">${money(n.frete)}</td><td class="n">${money(n.ipi)}</td><td class="n">${money(n.st)}</td><td class="n"><b>${money(n.total)}</b></td></tr>`).join('') || '<tr><td colspan="7" class="empty">Sem notas de entrada</td></tr>'}</tbody></table></div>`
        : tab === 'produtos' ? `<div class="tbl"><table><thead><tr><th>Produto</th><th class="n">Compras</th><th class="n">Qtd total</th><th class="n">Total gasto</th><th class="n">Último preço</th><th class="n">Última compra</th></tr></thead><tbody>${h.produtos.map((p) => `<tr><td>${esc(p.nome)}</td><td class="n">${p.compras}</td><td class="n">${nf(p.qtd, 2)} ${esc(p.unidade)}</td><td class="n">${money(p.total)}</td><td class="n">${money4(p.ultimoPreco)}</td><td class="n">${dt(p.data)}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">Sem itens</td></tr>'}</tbody></table></div>`
        : `<div class="tbl"><table><thead><tr><th>Pedido</th><th>Título</th><th>Aprovado em</th><th>Status</th><th class="n">Total</th></tr></thead><tbody>${h.pedidosApp.map((p) => `<tr><td><a href="#/cotacoes/${p.cotacaoId}">${esc(p.numero)}</a></td><td>${esc(p.titulo)}</td><td>${dtt(p.data)}</td><td>${pill(p.status)}</td><td class="n">${money(p.total)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Nenhum pedido feito pelo app</td></tr>'}</tbody></table></div>`;
      $$('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
    };
    view.innerHTML = `<div class="topbar"><a href="#/fornecedores">← Fornecedores</a><h1>${esc(s.fantasia || s.nome)}</h1><div class="sp"></div><button class="btn" id="ed">Editar contato</button></div>
      <div class="grid g4"><div class="card kpi blue"><div class="label">Total comprado</div><div class="value">${money(h.resumo.total)}</div><div class="sub">${h.resumo.notas} nota(s)</div></div>
      <div class="card kpi green"><div class="label">Ticket médio</div><div class="value">${money(h.resumo.ticketMedio)}</div></div>
      <div class="card kpi yellow"><div class="label">Primeira compra</div><div class="value" style="font-size:20px">${dt(h.resumo.primeira)}</div></div>
      <div class="card kpi blue"><div class="label">Última compra</div><div class="value" style="font-size:20px">${dt(h.resumo.ultima)}</div></div></div>
      <div class="card" style="margin-top:14px"><h2>Compras por mês</h2>${h.porMes.length ? barChart(h.porMes.map((m) => ({ label: m.mes.slice(5) + '/' + m.mes.slice(2, 4), compras: m.total, vendas: 0 }))) : '<div class="empty">Sem histórico</div>'}</div>
      <div class="card" style="margin-top:14px"><div class="tabs"><button data-t="notas">Notas de entrada</button><button data-t="produtos">Produtos comprados</button><button data-t="app">Pedidos pelo app</button></div><div id="tab"></div></div>`;
    $$('.tabs button').forEach((b) => { b.onclick = () => { tab = b.dataset.t; draw(); }; }); draw();
    $('#ed').onclick = () => supplierForm(s, () => pages.fornecedor(key));
  };

  // ----- produtos -----
  pages.produtos = async () => {
    let q = '', grupo = '', page = 1;
    view.innerHTML = `<div class="topbar"><h1>Produtos</h1><span class="muted">lidos do BM.FDB</span><div class="sp"></div><select id="g" style="width:180px"><option value="">Todos os grupos</option></select><input id="q" placeholder="Buscar nome, código…" style="width:240px"></div>
      <div class="card"><div class="tbl"><table><thead><tr><th>Código</th><th>Produto</th><th>Grupo</th><th class="n">Estoque</th><th class="n">Venda 90d</th><th class="n">Último custo</th><th class="n">Preço venda</th><th class="n">Margem</th></tr></thead><tbody id="tb"></tbody></table></div><div class="row" style="margin-top:10px"><button class="btn sm" id="pv">‹</button><span id="pg" class="muted"></span><button class="btn sm" id="nx">›</button></div></div>`;
    let loaded = false;
    const load = guard(async () => {
      const r = await api(`/produtos?q=${encodeURIComponent(q)}&grupo=${encodeURIComponent(grupo)}&page=${page}`);
      if (!loaded) { $('#g').innerHTML += r.grupos.map((g) => `<option>${esc(g)}</option>`).join(''); loaded = true; }
      $('#tb').innerHTML = r.itens.map((p) => `<tr style="cursor:pointer" data-id="${p.id}"><td>${esc(p.codigo)}</td><td><b>${esc(p.nome)}</b></td><td>${esc(p.grupo)}</td><td class="n ${p.estoque <= 0 ? 'neg' : ''}">${nf(p.estoque, 3)} ${esc(p.unidade)}</td><td class="n">${nf(p.venda90, 2)}</td><td class="n">${p.ultimoCusto ? money(p.ultimoCusto) : '—'}</td><td class="n">${money(p.precoVenda)}</td><td class="n ${p.margem != null && p.margem < 15 ? 'neg' : 'pos'}">${pct(p.margem)}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">Nada encontrado</td></tr>';
      $('#pg').textContent = `Página ${page} de ${Math.max(1, Math.ceil(r.total / 50))} • ${r.total} produtos`; $('#nx').disabled = page * 50 >= r.total; $('#pv').disabled = page <= 1;
    });
    $('#q').oninput = (e) => { q = e.target.value; page = 1; load(); }; $('#g').onchange = (e) => { grupo = e.target.value; page = 1; load(); };
    $('#nx').onclick = () => { page++; load(); }; $('#pv').onclick = () => { page--; load(); };
    $('#tb').onclick = guard(async (e) => {
      const tr = e.target.closest('tr[data-id]'); if (!tr) return;
      const p = await api('/produtos/' + tr.dataset.id);
      modal(`<h2>${esc(p.nome)}</h2><div class="muted">Cód. ${esc(p.codigo)} • NCM ${esc(p.ncm)} • CST ${esc(p.cst)} • ${esc(p.grupo)}</div>
        <div class="grid g4" style="margin:12px 0"><div><div class="muted">Estoque</div><b>${nf(p.estoque, 3)} ${esc(p.unidade)}</b></div><div><div class="muted">Venda 90d</div><b>${nf(p.venda90, 2)}</b></div><div><div class="muted">Último custo</div><b>${p.ultimoCusto ? money(p.ultimoCusto) : '—'}</b></div><div><div class="muted">Preço venda</div><b>${money(p.precoVenda)}</b></div></div>
        <h3>Fornecedores</h3>${p.candidatos.map((c) => `<span class="pill ${c.principal ? 'p-green' : 'p-blue'}">${esc(c.nome)}${c.principal ? ' (principal)' : ''}</span> `).join('') || '<span class="muted">Sem fornecedor vinculado</span>'}
        <h3 style="margin-top:12px">Últimas compras</h3><div class="tbl" style="max-height:220px"><table><tbody>${p.historico.map((h) => `<tr><td>${dt(h.data)}</td><td>${esc(h.fornecedor)}</td><td class="n">${nf(h.q, 2)}</td><td class="n">${money4(h.unit)}</td></tr>`).join('') || '<tr><td class="empty">Sem compras registradas</td></tr>'}</tbody></table></div>
        <div class="row" style="margin-top:12px"><button class="btn primary" id="ad">Adicionar ao pedido</button></div>`, (bg) => {
        $('#ad', bg).onclick = () => { if (!cart.itens.some((i) => i.produtoId === p.id)) cart.itens.push({ produtoId: p.id, nome: p.nome, codigo: p.codigo, unidade: p.unidade, ultimoCusto: p.ultimoCusto, qtd: 1 }); cart.init = false; saveCart(); bg.remove(); location.hash = '#/novo'; };
      });
    });
    load();
  };

  // ----- cotações -----
  pages.cotacoes = async () => {
    const l = await api('/cotacoes');
    view.innerHTML = `<div class="topbar"><h1>Pedidos e cotações</h1><div class="sp"></div><a class="btn primary" href="#/novo">+ Novo pedido</a></div>
      <div class="card"><div class="tbl"><table><thead><tr><th>Pedido</th><th>Criado</th><th>Itens</th><th>Fornecedores</th><th>Status</th><th class="n">Economia</th></tr></thead><tbody>
      ${l.map((c) => `<tr style="cursor:pointer" onclick="location.hash='#/cotacoes/${c.id}'"><td><b>${esc(c.numero)}</b><div class="muted" style="font-size:12px">${esc(c.titulo)}</div></td><td>${dtt(c.criadoEm)}</td><td>${c.itens}</td>
        <td>${c.pedidos.map((p) => `<div style="font-size:12px">${esc(p.nome)} ${pill(p.status)}</div>`).join('')}</td><td>${pill(c.status)}</td><td class="n pos">${c.economia ? money(c.economia.vsMedia) : '—'}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">Nenhum pedido criado ainda.</td></tr>'}</tbody></table></div></div>`;
  };

  const STEPS = [['aprovado', 'Aprovado'], ['confirmado', 'Confirmado'], ['faturado', 'Faturado'], ['transporte', 'Em transporte'], ['recebido', 'Recebido']];
  pages.cotacao = async (id) => {
    const c = await api('/cotacoes/' + id); let tab = c.status === 'aberta' ? (c.comparacao ? 'comparar' : 'links') : 'acompanhar';
    const sup = (fk) => (c.pedidos.find((p) => p.fk === fk) || {}).nome || fk;
    const msgFor = (p) => `Olá! Segue pedido de cotação ${c.numero} de ${'{empresa}'}. Acesse o link seguro e informe preços, quantidades e impostos:\n${p.link}\n\nCódigo de acesso: ${p.codigo}\nValidade: ${dt(p.expiraEm)}`;
    const drawLinks = () => `<div class="note" style="margin-bottom:12px">🔒 Cada link só abre com o código exclusivo (já incluso no link). O conteúdo do pedido é armazenado criptografado. Para fornecedores fora da sua rede, configure a <b>URL pública</b> em <a href="#/config">Configurações</a>.</div>
      <div class="tbl"><table><thead><tr><th>Fornecedor</th><th>Itens</th><th>Status</th><th>Código</th><th>Validade</th><th>Enviar</th></tr></thead><tbody>${c.pedidos.map((p) => `<tr><td><b>${esc(p.nome)}</b></td><td>${p.itensIdx.length}</td><td>${pill(p.expirado && ['enviado', 'visualizado'].includes(p.status) ? 'expirado' : p.status)}${p.bloqueado ? ' <span class="pill p-red">bloqueado</span>' : ''}</td><td><code class="cod">${esc(p.codigo)}</code></td><td>${dt(p.expiraEm)}</td>
        <td><div class="row"><button class="btn sm" data-cp="${esc(p.fk)}">Copiar link</button><button class="btn sm" data-wa="${esc(p.fk)}">WhatsApp</button><button class="btn sm" data-em="${esc(p.fk)}">E-mail</button>${c.status === 'aberta' ? `<button class="btn sm" data-rn="${esc(p.fk)}" title="Gera novo código e invalida o anterior">Novo código</button>` : ''}</div></td></tr>`).join('')}</tbody></table></div>
      <h3 style="margin-top:16px">Itens solicitados</h3><div class="tbl"><table><thead><tr><th>Produto</th><th class="n">Qtd</th><th class="n">Último custo</th><th class="n">Preço de venda</th></tr></thead><tbody>${c.itens.map((i) => `<tr><td>${esc(i.nome)}</td><td class="n">${nf(i.qtd, 3)} ${esc(i.unidade)}</td><td class="n">${i.ultimoCusto ? money4(i.ultimoCusto) : '—'}</td><td class="n">${money(i.precoVenda)}</td></tr>`).join('')}</tbody></table></div>`;

    const drawCompare = () => {
      const cmp = c.comparacao;
      if (!cmp) return `<div class="empty">Ainda não há propostas. Assim que um fornecedor responder, o comparativo aparece aqui.<br><button class="btn" id="rl" style="margin-top:10px">Atualizar</button></div>`;
      const aberta = c.status === 'aberta';
      const rec = cmp.recomendacao;
      const escolha = aberta ? (window.__esc && window.__esc.id === c.id ? window.__esc.v : { ...(rec ? rec.escolhas : {}) }) : c.escolhas;
      window.__esc = { id: c.id, v: escolha };
      const fornTot = cmp.fornecedores;
      const head = `<th>Produto</th>${fornTot.map((f) => `<th class="n">${esc(f.nome)}<div style="font-weight:400;text-transform:none">${pill(c.pedidos.find((p) => p.fk === f.fk).status)}</div></th>`).join('')}`;
      const rows = c.itens.map((it) => {
        const ci = cmp.itens[it.idx]; if (!ci) return '';
        return `<tr><td><b>${esc(it.nome)}</b><div class="muted" style="font-size:12px">pedido: ${nf(it.qtd, 3)} ${esc(it.unidade)} • último custo ${it.ultimoCusto ? money4(it.ultimoCusto) : '—'} • venda ${money(it.precoVenda)}</div></td>
          ${fornTot.map((f) => { const li = f.itens[it.idx]; if (!li) return '<td class="n muted">—</td>'; if (!li.calc) return '<td class="n muted">indisponível</td>';
            const best = ci.melhor === f.fk; const mar = it.precoVenda > 0 ? (it.precoVenda - li.calc.custoUnit) / it.precoVenda * 100 : null;
            return `<td class="n ${best ? 'best' : ''}"><label style="cursor:pointer">${aberta ? `<input type="radio" name="e${it.idx}" value="${esc(f.fk)}" ${escolha[it.idx] === f.fk ? 'checked' : ''}> ` : (escolha[it.idx] === f.fk ? '✔ ' : '')}<b>${money4(li.calc.custoUnit)}</b></label>${best ? ' <span class="best-tag">MELHOR</span>' : ''}
              <div class="muted" style="font-size:11px">${nf(li.qtd, 3)} un • total ${money(li.calc.total)}${Number(li.qtd) < it.qtd ? ' <span class="neg">qtd parcial</span>' : ''}</div>
              <div class="muted" style="font-size:11px">CST ${esc(li.cst || '—')} • ICMS ${money(li.calc.icms)} • ST ${money(li.calc.st)} • IPI ${money(li.calc.ipi)}</div>
              <div style="font-size:11px" class="${mar != null && mar < 15 ? 'neg' : 'pos'}">${mar != null ? 'margem ' + pct(mar) : ''}</div></td>`; }).join('')}</tr>`;
      }).join('');
      const foot = (label, fn) => `<tr><td><b>${label}</b></td>${fornTot.map((f) => `<td class="n">${fn(f)}</td>`).join('')}</tr>`;
      const best = cmp.melhorFornecedor;
      return `${rec ? `<div class="note good" style="margin-bottom:12px">🏆 <b>Mais vantajoso:</b> ${rec.tipo === 'fornecedor' ? `comprar tudo de <b>${esc(rec.nome)}</b> — custo final ${money(rec.total)}` : `combinar fornecedores (${rec.fornecedores.map((k) => esc(sup(k))).join(' + ')}) — custo final ${money(rec.total)}`}.
        ${cmp.melhorCombinacao.fornecedores.length > 1 && rec.tipo === 'fornecedor' ? ` Melhor item a item: ${money(cmp.melhorCombinacao.total)}.` : ''} Custo efetivo = valor líquido + IPI + ICMS ST + frete${c.creditoIcms ? ' − crédito de ICMS' : ''}.</div>` : ''}
        <div class="tbl"><table><thead><tr>${head}</tr></thead><tbody>${rows}
        ${foot('Frete', (f) => money(f.totais.frete))}${foot('Total da nota', (f) => `<b>${money(f.totais.totalNota)}</b>`)}${foot('Custo final', (f) => `<b class="${f.fk === best ? 'pos' : ''}">${money(f.totais.custoFinal)}</b>${f.fk === best ? ' 🏆' : ''}${f.cobreTudo ? '' : '<div class="neg" style="font-size:11px">não cobre todos os itens</div>'}`)}
        ${foot('Pagamento', (f) => esc(f.prazoPagamento || '—'))}${foot('Entrega', (f) => (f.prazoEntrega ? f.prazoEntrega + ' dias' : '—'))}${foot('Validade', (f) => dt(f.validade))}</tbody></table></div>
        ${aberta ? `<div class="sticky-actions"><span id="est" class="muted" style="margin-right:auto;align-self:center"></span><button class="btn" id="usar-rec">Usar recomendação</button><button class="btn green" id="apr">Aprovar compra →</button></div>` : c.economia ? `<div class="note good" style="margin-top:12px">Aprovado em ${dtt(c.aprovadoEm || '')}. Total ${money(c.economia.total)} • economia ${money(c.economia.vsMedia)} vs. média das propostas e ${money(c.economia.vsUltimo)} vs. último custo${c.economia.margem != null ? ' • margem ' + pct(c.economia.margem) : ''}.</div>` : ''}`;
    };

    const drawTrack = () => {
      const apr = c.pedidos.filter((p) => p.totalAprovado > 0 || ['aprovado', 'confirmado', 'faturado', 'transporte', 'recebido'].includes(p.status));
      return `${c.status === 'aberta' ? '<div class="note warn" style="margin-bottom:12px">Aprove a compra na aba Comparativo para acompanhar a entrega.</div>' : ''}
        <div class="grid g2">${c.pedidos.map((p) => { const ativo = apr.includes(p); const idx = STEPS.findIndex(([s]) => s === p.status);
          const reached = (s) => p.eventos.some((e) => e.status === s);
          return `<div class="card"><div class="row"><b>${esc(p.nome)}</b>${pill(p.status)}<span class="sp" style="flex:1"></span>${ativo ? `<b>${money(p.totalAprovado)}</b>` : ''}</div>
            ${ativo ? `<div class="steps">${STEPS.map(([s, l]) => `<span class="${reached(s) ? 'done' : ''}">${l}</span>`).join('')}</div>
              ${p.status !== 'recebido' && p.status !== 'cancelado' ? `<div class="row"><select data-ns="${esc(p.fk)}" style="width:160px">${STEPS.slice(Math.max(idx + 1, 1)).map(([s, l]) => `<option value="${s}">${l}</option>`).join('')}</select><input type="date" data-pv="${esc(p.fk)}" value="${esc(p.previsaoEntrega)}" style="width:150px" title="Previsão de entrega"><input data-nt="${esc(p.fk)}" placeholder="Observação" style="flex:1;min-width:120px"><button class="btn sm primary" data-up="${esc(p.fk)}">Atualizar</button><button class="btn sm red" data-cn="${esc(p.fk)}">Cancelar</button></div>` : ''}
              ${p.previsaoEntrega ? `<div class="muted">Previsão de entrega: ${dt(p.previsaoEntrega)}</div>` : ''}` : ''}
            <ul class="timeline" style="margin-top:10px">${p.eventos.slice().reverse().map((e) => `<li>${pill(e.status)} <span class="muted">${dtt(e.t)}</span>${e.nota ? `<div>${esc(e.nota)}</div>` : ''}</li>`).join('')}</ul></div>`; }).join('')}</div>`;
    };

    const render = () => {
      view.innerHTML = `<div class="topbar"><a href="#/cotacoes">← Pedidos</a><h1>${esc(c.numero)}</h1><span class="muted">${esc(c.titulo)}</span>${pill(c.status)}<div class="sp"></div>${c.status === 'aberta' ? '<button class="btn red" id="cx">Cancelar cotação</button>' : ''}</div>
        <div class="card"><div class="tabs"><button data-t="links">Links e envio</button><button data-t="comparar">Comparativo de propostas ${c.comparacao ? `(${c.comparacao.fornecedores.length})` : ''}</button><button data-t="acompanhar">Acompanhamento</button></div><div id="tab"></div></div>`;
      $('#tab').innerHTML = tab === 'links' ? drawLinks() : tab === 'comparar' ? drawCompare() : drawTrack();
      $$('.tabs button').forEach((b) => { b.classList.toggle('on', b.dataset.t === tab); b.onclick = () => { tab = b.dataset.t; render(); }; });
      bind();
    };
    const reload = async () => { Object.assign(c, await api('/cotacoes/' + id)); render(); };
    const pOf = (fk) => c.pedidos.find((p) => p.fk === fk);
    function bind() {
      const cx = $('#cx'); if (cx) cx.onclick = guard(async () => { if (!confirm('Cancelar esta cotação?')) return; Object.assign(c, await api(`/cotacoes/${id}/cancelar`, 'POST')); render(); });
      $$('[data-cp]').forEach((b) => { b.onclick = async () => { try { await navigator.clipboard.writeText(`${pOf(b.dataset.cp).link}\nCódigo: ${pOf(b.dataset.cp).codigo}`); toast('Link copiado', 'ok'); } catch { prompt('Copie o link:', pOf(b.dataset.cp).link); } }; });
      $$('[data-wa]').forEach((b) => { b.onclick = () => { const p = pOf(b.dataset.wa); const num = String(p.whatsapp || '').replace(/\D/g, ''); window.open(`https://wa.me/${num && num.length <= 11 ? '55' + num : num}?text=${encodeURIComponent(msgFor(p).replace('{empresa}', empresa))}`, '_blank', 'noopener'); }; });
      $$('[data-em]').forEach((b) => { b.onclick = () => { const p = pOf(b.dataset.em); location.href = `mailto:${p.email}?subject=${encodeURIComponent('Cotação ' + c.numero + ' - ' + empresa)}&body=${encodeURIComponent(msgFor(p).replace('{empresa}', empresa))}`; }; });
      $$('[data-rn]').forEach((b) => { b.onclick = guard(async () => { if (!confirm('Gerar novo código? O link anterior deixa de funcionar.')) return; Object.assign(c, await api(`/cotacoes/${id}/pedidos/${encodeURIComponent(b.dataset.rn)}/renovar`, 'POST')); toast('Novo código gerado', 'ok'); render(); }); });
      const rl = $('#rl'); if (rl) rl.onclick = reload;
      $$('[data-up]').forEach((b) => { b.onclick = guard(async () => { const fk = b.dataset.up; Object.assign(c, await api(`/cotacoes/${id}/pedidos/${encodeURIComponent(fk)}/status`, 'POST', { status: $(`[data-ns="${fk}"]`).value, nota: $(`[data-nt="${fk}"]`).value, previsao: $(`[data-pv="${fk}"]`).value })); toast('Atualizado', 'ok'); render(); }); });
      $$('[data-cn]').forEach((b) => { b.onclick = guard(async () => { if (!confirm('Cancelar este pedido?')) return; Object.assign(c, await api(`/cotacoes/${id}/pedidos/${encodeURIComponent(b.dataset.cn)}/status`, 'POST', { status: 'cancelado' })); render(); }); });
      if (tab === 'comparar' && c.comparacao && c.status === 'aberta') {
        const upd = () => {
          const e = window.__esc.v; let tot = 0, eco = 0; const used = new Set();
          for (const [i, fk] of Object.entries(e)) { const f = c.comparacao.fornecedores.find((x) => x.fk === fk); const li = f && f.itens[i]; if (!li || !li.calc) continue; tot += li.calc.total; used.add(fk); const ci = c.comparacao.itens[i]; if (ci.ofertas.length > 1) eco += (ci.mediaCustoUnit - li.calc.custoUnit) * li.qtd; }
          used.forEach((fk) => { tot += Number(c.comparacao.fornecedores.find((x) => x.fk === fk).totais.frete) || 0; });
          $('#est').innerHTML = `Seleção: <b>${money(tot)}</b> (c/ frete) • economia vs. média: <b class="${eco >= 0 ? 'pos' : 'neg'}">${money(eco)}</b>`;
        };
        $$('input[type=radio]', $('#tab')).forEach((r) => { r.onchange = () => { window.__esc.v[r.name.slice(1)] = r.value; upd(); }; }); upd();
        $('#usar-rec').onclick = () => { window.__esc.v = { ...(c.comparacao.recomendacao ? c.comparacao.recomendacao.escolhas : {}) }; render(); };
        $('#apr').onclick = guard(async () => {
          if (!confirm('Aprovar esta seleção? Os fornecedores serão notificados do status no link.')) return;
          Object.assign(c, await api(`/cotacoes/${id}/aprovar`, 'POST', { escolhas: window.__esc.v })); window.__esc = null; tab = 'acompanhar'; toast('Compra aprovada!', 'ok'); render();
        });
      }
    }
    const cfg = await api('/config'); const empresa = cfg.empresa;
    render();
  };

  pages.config = async () => {
    const c = await api('/config'); const s = await api('/sync');
    const f = (k, l, t = 'text', hint = '') => `<label class="f">${l}<input id="c-${k}" type="${t}" value="${esc(c[k])}">${hint ? `<span class="muted" style="font-weight:400">${hint}</span>` : ''}</label>`;
    view.innerHTML = `<div class="topbar"><h1>Configurações</h1></div>
      <div class="grid g2"><div class="card"><h2>Banco de dados BM.FDB</h2><p>Última sincronização: <b>${s.syncedAt ? dtt(s.syncedAt) : 'nunca'}</b></p>
        <p class="muted">O aplicativo apenas <b>lê</b> o BM.FDB (Firebird). Nada é gravado nele; pedidos e cotações ficam na pasta <code>data/</code>.</p><button class="btn primary" id="sy">🔄 Sincronizar agora</button></div>
        <div class="card"><h2>Empresa (aparece para o fornecedor)</h2><div class="form-grid">${f('empresa', 'Nome da empresa')}${f('cnpj', 'CNPJ')}${f('contato', 'Telefone / contato')}${f('email', 'E-mail')}</div></div>
        <div class="card"><h2>Envio dos links</h2>${f('baseUrl', 'URL pública do aplicativo', 'text', 'Endereço pelo qual o fornecedor acessa (ex.: https://pedidos.suaempresa.com.br ou IP da rede). Use HTTPS na internet.')}${f('validadeDias', 'Validade padrão do link (dias)', 'number')}</div>
        <div class="card"><h2>Regras de estoque e custo</h2><div class="form-grid">${f('leadTimePadrao', 'Prazo de entrega padrão (dias)', 'number')}${f('diasSeguranca', 'Dias de segurança', 'number')}${f('diasCobertura', 'Cobertura desejada ao sugerir (dias)', 'number')}</div>
        <label class="row" style="margin-top:6px"><input type="checkbox" id="c-creditoIcms" ${c.creditoIcms ? 'checked' : ''}> Considerar crédito de ICMS no custo efetivo (regime normal; CST 00/10/20/70/90)</label></div></div>
      <div class="row" style="margin-top:14px"><button class="btn green" id="sv">Salvar configurações</button></div>`;
    $('#sy').onclick = guard(async () => { $('#sy').disabled = true; $('#sy').textContent = 'Sincronizando…'; try { const r = await api('/sync', 'POST'); toast(`Sincronizado: ${r.produtos} produtos`, 'ok'); } finally { pages.config(); refreshChrome(); } });
    $('#sv').onclick = guard(async () => { const b = {}; Object.keys(c).forEach((k) => { const el = $('#c-' + k); if (el) b[k] = el.type === 'checkbox' ? el.checked : el.value; }); await api('/config', 'PUT', b); toast('Configurações salvas', 'ok'); });
  };

  // ===== Roteador =====
  async function refreshChrome() {
    try {
      const s = await api('/sync'); $('#sync-foot').innerHTML = s.syncedAt ? `BM.FDB sincronizado<br>${dtt(s.syncedAt)}` : 'BM.FDB não sincronizado';
      if (s.syncedAt) { const d = await api('/dashboard'); const n = d.alertas.zerado + d.alertas.critico; const b = $('#b-alert'); b.hidden = !n; b.textContent = n; const o = d.cotacoes.abertas; const b2 = $('#b-cot'); b2.hidden = !o; b2.textContent = o; }
    } catch { /* ignore */ }
  }
  async function route() {
    const [r, arg] = (location.hash.replace(/^#\//, '') || 'dashboard').split('/').map(decodeURIComponent);
    $$('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.r === r));
    view.innerHTML = '<div class="empty">Carregando…</div>';
    try {
      const snap = await api('/sync');
      if (!snap.syncedAt && r !== 'config') {
        view.innerHTML = '<div class="empty">Lendo o BM.FDB pela primeira vez…</div>';
        await api('/sync', 'POST'); refreshChrome();
      }
      const fn = r === 'cotacoes' && arg ? pages.cotacao : r === 'fornecedores' && arg ? pages.fornecedor : pages[r] || pages.dashboard;
      await fn(arg);
    } catch (e) { view.innerHTML = `<div class="card"><div class="note warn"><b>Erro:</b> ${esc(e.message)}</div><p><button class="btn" onclick="location.reload()">Tentar novamente</button></p></div>`; }
  }
  window.addEventListener('hashchange', route);
  refreshChrome(); route();
})();
