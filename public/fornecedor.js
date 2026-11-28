(function () {
  const root = document.getElementById('root');
  const pid = location.pathname.split('/').pop();
  let code = (location.hash.match(/c=([A-Za-z0-9-]+)/) || [])[1] || '';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmtDt = (d) => (d ? new Date(d).toLocaleDateString('pt-BR') : '');
  const STATUS = { enviado: 'Aguardando sua proposta', visualizado: 'Aguardando sua proposta', respondido: 'Proposta enviada', aprovado: 'Pedido aprovado ✔', recusado: 'Proposta não selecionada', confirmado: 'Pedido confirmado', faturado: 'Faturado', transporte: 'Em transporte', recebido: 'Recebido', cancelado: 'Cancelado', expirado: 'Link expirado' };

  async function post(path, body) {
    const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || 'Erro');
    return j;
  }

  function askCode(msg) {
    root.innerHTML = `<div class="card" style="max-width:460px;margin:40px auto"><h2>🔑 Informe o código de acesso</h2>
      <p class="muted">Este pedido é protegido. Digite o código recebido junto com o link.</p>
      ${msg ? `<div class="note warn" style="margin-bottom:10px">${esc(msg)}</div>` : ''}
      <label class="f">Código<input id="cod" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" style="font:700 16px Consolas,monospace;letter-spacing:1px"></label>
      <button class="btn primary" id="go">Acessar pedido</button></div>`;
    const go = () => { code = document.getElementById('cod').value; open(); };
    document.getElementById('go').onclick = go;
    document.getElementById('cod').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }

  async function open() {
    if (!code) return askCode();
    try { render(await post(`/api/f/${pid}/abrir`, { codigo: code })); }
    catch (e) { askCode(e.message); }
  }

  function render(d) {
    document.getElementById('h-emp').textContent = `${d.empresa.nome} — Pedido ${d.numero}`;
    document.getElementById('h-sub').textContent = `Para: ${d.fornecedor} • Conexão protegida por código • válido até ${fmtDt(d.expiraEm)}`;
    const r = d.resposta || {};
    const ri = (idx) => (r.itens || []).find((x) => x.idx === idx) || {};
    const st = d.status;
    const ro = !d.editavel;
    const rows = d.itens.map((it) => {
      const x = ri(it.idx);
      const v = (k, def = '') => esc(x[k] != null && x[k] !== 0 ? x[k] : def);
      return `<tr data-i="${it.idx}"><td><input type="checkbox" class="disp" ${x.disponivel === false ? '' : 'checked'} ${ro ? 'disabled' : ''}></td>
        <td style="min-width:220px"><b>${esc(it.nome)}</b><div class="muted" style="font-size:12px">Cód. ${esc(it.codigo)} ${it.referencia ? '• Ref. ' + esc(it.referencia) : ''}</div></td>
        <td>${esc(it.unidade)}</td><td class="n"><b>${esc(it.qtd)}</b></td>
        <td><input class="qtd" type="number" step="any" min="0" value="${x.qtd != null && x.qtd !== 0 ? esc(x.qtd) : esc(it.qtd)}" ${ro ? 'disabled' : ''}></td>
        <td><input class="preco" type="number" step="any" min="0" value="${v('preco')}" ${ro ? 'disabled' : ''}></td>
        <td><input class="descPerc" type="number" step="any" min="0" value="${v('descPerc')}" ${ro ? 'disabled' : ''}></td>
        <td><input class="cst" maxlength="3" value="${v('cst')}" placeholder="000" style="min-width:56px" ${ro ? 'disabled' : ''}></td>
        <td><input class="icmsPerc" type="number" step="any" min="0" value="${v('icmsPerc')}" ${ro ? 'disabled' : ''}></td>
        <td><input class="ipiPerc" type="number" step="any" min="0" value="${v('ipiPerc')}" ${ro ? 'disabled' : ''}></td>
        <td><input class="mva" type="number" step="any" min="0" value="${v('mva')}" ${ro ? 'disabled' : ''}></td>
        <td><input class="stPerc" type="number" step="any" min="0" value="${v('stPerc')}" ${ro ? 'disabled' : ''}></td>
        <td><input class="stValor" type="number" step="any" min="0" value="${v('stValor')}" ${ro ? 'disabled' : ''}></td>
        <td class="n tot"><b>—</b></td></tr>`;
    }).join('');
    const banner = st === 'aprovado' || ['confirmado', 'faturado', 'transporte', 'recebido'].includes(st)
      ? `<div class="note good">✅ <b>${STATUS[st]}</b>. Itens aprovados: ${d.itensAprovados.length}.${d.previsaoEntrega ? ' Previsão de entrega: ' + esc(d.previsaoEntrega) : ''}</div>`
      : st === 'recusado' ? `<div class="note">Obrigado pela proposta. Desta vez ela não foi selecionada.</div>`
      : st === 'expirado' ? `<div class="note warn">O prazo expirou. Solicite um novo link ao comprador.</div>`
      : st === 'cancelado' ? `<div class="note warn">Este pedido foi cancelado.</div>`
      : st === 'respondido' ? `<div class="note good">Proposta enviada em ${fmtDt(r.respondidoEm)}. Você pode atualizá-la até o comprador decidir.</div>`
      : `<div class="note">Preencha preços, quantidades e impostos de cada item e envie a proposta.</div>`;
    root.innerHTML = `${banner}
      ${d.observacoes ? `<p class="muted"><b>Observações do comprador:</b> ${esc(d.observacoes)}</p>` : ''}
      <div class="card" style="margin-top:14px"><div class="tbl itbl"><table>
        <thead><tr><th title="Desmarque se não tiver o item">Tem</th><th>Produto</th><th>Un</th><th class="n">Qtd pedida</th><th>Qtd ofertada</th><th>Preço unit. (R$)</th><th>Desc. %</th><th>CST</th><th>ICMS %</th><th>IPI %</th><th>MVA %</th><th>ICMS ST %</th><th title="Opcional: substitui o cálculo">ICMS ST R$</th><th class="n">Total c/ impostos</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
        <p class="muted" style="font-size:12px">ICMS próprio já está incluso no preço. IPI e ICMS ST são somados ao total. ICMS ST = (base + IPI) × (1 + MVA) × alíquota ST − ICMS próprio, ou informe o valor direto.</p></div>
      <div class="card" style="margin-top:14px"><div class="form-grid">
        <label class="f">Frete total (R$)<input id="frete" type="number" step="any" min="0" value="${esc(r.frete || '')}" ${ro ? 'disabled' : ''}></label>
        <label class="f">Condição / prazo de pagamento<input id="prazoPagamento" placeholder="Ex.: 28 dias, boleto" value="${esc(r.prazoPagamento || '')}" ${ro ? 'disabled' : ''}></label>
        <label class="f">Prazo de entrega (dias)<input id="prazoEntrega" type="number" min="0" value="${esc(r.prazoEntrega || '')}" ${ro ? 'disabled' : ''}></label>
        <label class="f">Validade da proposta<input id="validade" type="date" value="${esc(r.validade || '')}" ${ro ? 'disabled' : ''}></label>
        <label class="f">Seu contato<input id="contato" placeholder="Nome / telefone" value="${esc(r.contato || '')}" ${ro ? 'disabled' : ''}></label></div>
        <label class="f">Observações<textarea id="observacoes" rows="2" ${ro ? 'disabled' : ''}>${esc(r.observacoes || '')}</textarea></label>
        <div class="row" style="justify-content:space-between"><div><div class="muted">Total da proposta</div><div style="font-size:24px;font-weight:700" id="grand">R$ 0,00</div></div>
        ${ro ? '' : '<button class="btn green" id="send" style="padding:12px 26px;font-size:15px">Enviar proposta</button>'}</div>
        <div id="msg" style="margin-top:10px"></div></div>`;

    const calc = () => {
      const resp = collect();
      const c = Calc.calcProposta(resp, {});
      let any = false;
      c.itens.forEach((i) => { const tr = root.querySelector(`tr[data-i="${i.idx}"]`); tr.querySelector('.tot b').textContent = i.calc ? money(i.calc.total) : '—'; any = any || !!i.calc; });
      document.getElementById('grand').textContent = money(c.totais.totalNota);
    };
    function collect() {
      const itens = [...root.querySelectorAll('tbody tr')].map((tr) => {
        const g = (c) => tr.querySelector('.' + c).value;
        return { idx: Number(tr.dataset.i), disponivel: tr.querySelector('.disp').checked, qtd: g('qtd'), preco: g('preco'), descPerc: g('descPerc'), cst: g('cst'), icmsPerc: g('icmsPerc'), ipiPerc: g('ipiPerc'), mva: g('mva'), stPerc: g('stPerc'), stValor: g('stValor') };
      });
      const val = (id) => document.getElementById(id).value;
      return { itens, frete: val('frete'), prazoPagamento: val('prazoPagamento'), prazoEntrega: val('prazoEntrega'), validade: val('validade'), contato: val('contato'), observacoes: val('observacoes') };
    }
    root.addEventListener('input', calc); root.addEventListener('change', calc); calc();
    const send = document.getElementById('send');
    if (send) send.onclick = async () => {
      const msg = document.getElementById('msg'); send.disabled = true;
      try { await post(`/api/f/${pid}/responder`, { codigo: code, resposta: collect() }); window.scrollTo(0, 0); open(); }
      catch (e) { msg.innerHTML = `<div class="note warn">${esc(e.message)}</div>`; send.disabled = false; }
    };
  }
  open();
})();
