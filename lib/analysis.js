// Regras de negócio: alertas de estoque, fornecedores, histórico, comparação de propostas e dashboard.
const bm = require('./bm');
const store = require('./store');
const Calc = require('../public/calc');

const r2 = Calc.r2;
const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

// ---------- Índices do snapshot ----------
let idx = null;
function indexes() {
  const snap = bm.load();
  if (!snap) return null;
  if (idx && idx.stamp === snap.syncedAt) return idx;
  const entById = new Map(snap.entradas.map((e) => [e.id, e]));
  const lastCost = new Map();       // produtoId -> {custo, data, fornecedor}
  const prodForn = new Map();       // produtoId -> Map(idPessoa -> {n, ultimoPreco, data, total})
  const itensPorProduto = new Map();
  for (const it of snap.entradaItens) {
    const e = entById.get(it.e);
    if (!e) continue;
    const unit = it.q > 0 && it.total > 0 ? it.total / it.q : it.preco;
    const row = { data: e.data, idPessoa: e.idPessoa, q: it.q, unit, total: it.total, numero: e.numero };
    if (!itensPorProduto.has(it.p)) itensPorProduto.set(it.p, []);
    itensPorProduto.get(it.p).push(row);
    const lc = lastCost.get(it.p);
    if (unit > 0 && (!lc || e.data >= lc.data)) lastCost.set(it.p, { custo: unit, data: e.data, idPessoa: e.idPessoa });
    if (!prodForn.has(it.p)) prodForn.set(it.p, new Map());
    const m = prodForn.get(it.p);
    const cur = m.get(e.idPessoa) || { n: 0, ultimoPreco: 0, data: '', total: 0 };
    cur.n++; cur.total += it.total;
    if (e.data >= cur.data) { cur.data = e.data; cur.ultimoPreco = unit; }
    m.set(e.idPessoa, cur);
  }
  idx = { stamp: snap.syncedAt, entById, lastCost, prodForn, itensPorProduto, prodById: new Map(snap.produtos.map((p) => [p.id, p])) };
  return idx;
}

// ---------- Fornecedores ----------
function allSuppliers() {
  const snap = bm.load();
  const st = store.get();
  const list = [];
  for (const f of snap ? snap.fornecedores : []) {
    const o = st.overrides[`bm:${f.id}`] || {};
    list.push({ ...f, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null)), key: `bm:${f.id}`, origem: 'bm' });
  }
  for (const f of st.fornecedores) list.push({ ...f, key: `app:${f.id}`, origem: 'app' });
  return list;
}
const supplierMap = () => new Map(allSuppliers().map((s) => [s.key, s]));
const supplierName = (s) => (s ? s.fantasia || s.nome : '(desconhecido)');

// ---------- Alertas de estoque ----------
function alertas({ incluirSemGiro = false } = {}) {
  const ix = indexes();
  if (!ix) return [];
  const snap = bm.load();
  const cfg = store.get().config;
  const sup = supplierMap();
  const out = [];
  for (const p of snap.produtos) {
    if (p.foraDeLinha) continue;
    const consumo = p.venda90 / 90;
    const temGiro = p.venda90 > 0;
    const semMin = !(p.estoqueMinimo > 0);
    if (!temGiro && semMin && !incluirSemGiro) continue;
    const fk = p.idFornecedor ? `bm:${p.idFornecedor}` : null;
    const s = fk ? sup.get(fk) : null;
    const lead = (s && s.prazoEntrega) || cfg.leadTimePadrao;
    const estoque = p.estoque;
    const disp = Math.max(estoque, 0) + Math.max(p.pendencia, 0);
    const cobertura = consumo > 0 ? Math.max(estoque, 0) / consumo : (estoque > 0 ? 999 : 0);
    let nivel = 'ok';
    if (estoque <= 0 && (temGiro || p.estoqueMinimo > 0)) nivel = 'zerado';
    else if (consumo > 0 && cobertura < lead) nivel = 'critico';
    else if ((consumo > 0 && cobertura < lead + cfg.diasSeguranca) || (p.estoqueMinimo > 0 && estoque <= p.estoqueMinimo)) nivel = 'baixo';
    if (nivel === 'ok') continue;
    let sugerida = consumo * (lead + cfg.diasCobertura) - disp;
    if (p.estoqueMinimo > 0) sugerida = Math.max(sugerida, p.estoqueMinimo * 2 - disp);
    if (p.pedidoPadrao > 0) sugerida = Math.max(sugerida, p.pedidoPadrao);
    sugerida = Math.max(0, sugerida);
    sugerida = ['KG', 'LT', 'L', 'MT'].includes(p.unidade.toUpperCase()) ? Math.ceil(sugerida * 10) / 10 : Math.ceil(sugerida);
    const lc = ix.lastCost.get(p.id);
    out.push({
      produtoId: p.id, codigo: p.codigo, nome: p.nome, unidade: p.unidade, grupo: p.grupo, estoque, nivel,
      consumoDia: r2(consumo), coberturaDias: cobertura >= 999 ? null : Math.round(cobertura * 10) / 10, leadTime: lead,
      sugerida, ultimoCusto: lc ? r2(lc.custo) : 0, precoVenda: p.precoVenda, fornecedorKey: fk, fornecedor: s ? supplierName(s) : '',
      estoqueNegativo: estoque < 0, venda90: p.venda90,
    });
  }
  const ord = { zerado: 0, critico: 1, baixo: 2 };
  out.sort((a, b) => ord[a.nivel] - ord[b.nivel] || b.venda90 - a.venda90);
  return out;
}

function candidatosProduto(produtoId) {
  const ix = indexes();
  const sup = supplierMap();
  const p = ix.prodById.get(produtoId);
  const res = new Map();
  if (p && p.idFornecedor && sup.has(`bm:${p.idFornecedor}`)) res.set(`bm:${p.idFornecedor}`, { key: `bm:${p.idFornecedor}`, principal: true, compras: 0, ultimoPreco: 0 });
  const hist = ix.prodForn.get(produtoId);
  if (hist) for (const [idPessoa, h] of hist) {
    const key = `bm:${idPessoa}`;
    if (!sup.has(key)) continue;
    const cur = res.get(key) || { key, principal: false };
    Object.assign(cur, { compras: h.n, ultimoPreco: r2(h.ultimoPreco), ultimaCompra: h.data });
    res.set(key, cur);
  }
  return [...res.values()].map((c) => ({ ...c, nome: supplierName(sup.get(c.key)) }));
}

function produtoDetalhe(id) {
  const ix = indexes();
  const p = ix && ix.prodById.get(id);
  if (!p) return null;
  const sup = supplierMap();
  const hist = (ix.itensPorProduto.get(id) || []).slice().sort((a, b) => (a.data < b.data ? 1 : -1)).slice(0, 30)
    .map((h) => ({ ...h, unit: r2(h.unit), fornecedor: supplierName(sup.get(`bm:${h.idPessoa}`)) || '' }));
  const lc = ix.lastCost.get(id);
  return { ...p, ultimoCusto: lc ? r2(lc.custo) : 0, candidatos: candidatosProduto(id), historico: hist };
}

function produtos({ q = '', grupo = '', page = 1, size = 50 }) {
  const snap = bm.load();
  const ix = indexes();
  if (!snap) return { total: 0, itens: [], grupos: [] };
  const t = q.trim().toLowerCase();
  let list = snap.produtos.filter((p) => (!grupo || p.grupo === grupo) && (!t || p.nome.toLowerCase().includes(t) || p.codigo.includes(t) || p.referencia.toLowerCase().includes(t)));
  const total = list.length;
  list = list.slice((page - 1) * size, page * size).map((p) => {
    const lc = ix.lastCost.get(p.id);
    const custo = lc ? lc.custo : 0;
    return { id: p.id, codigo: p.codigo, nome: p.nome, unidade: p.unidade, grupo: p.grupo, estoque: p.estoque, precoVenda: p.precoVenda, ultimoCusto: r2(custo), margem: p.precoVenda > 0 && custo > 0 ? r2((p.precoVenda - custo) / p.precoVenda * 100) : null, venda90: p.venda90 };
  });
  return { total, itens: list, grupos: [...new Set(snap.produtos.map((p) => p.grupo).filter(Boolean))].sort() };
}

// ---------- Histórico por fornecedor ----------
function historicoFornecedor(key) {
  const snap = bm.load();
  const st = store.get();
  const ix = indexes();
  const sup = supplierMap();
  const s = sup.get(key);
  if (!s) return null;
  const idPessoa = key.startsWith('bm:') ? Number(key.slice(3)) : null;
  const notas = idPessoa && snap ? snap.entradas.filter((e) => e.idPessoa === idPessoa).sort((a, b) => (a.data < b.data ? 1 : -1)) : [];
  const porProduto = new Map();
  if (idPessoa && snap) for (const it of snap.entradaItens) {
    const e = ix.entById.get(it.e);
    if (!e || e.idPessoa !== idPessoa) continue;
    const pr = ix.prodById.get(it.p);
    const cur = porProduto.get(it.p) || { produtoId: it.p, nome: pr ? pr.nome : `#${it.p}`, unidade: pr ? pr.unidade : '', qtd: 0, total: 0, compras: 0, ultimoPreco: 0, data: '' };
    cur.qtd += it.q; cur.total += it.total; cur.compras++;
    const unit = it.q > 0 ? it.total / it.q : it.preco;
    if (e.data >= cur.data) { cur.data = e.data; cur.ultimoPreco = unit; }
    porProduto.set(it.p, cur);
  }
  const porMes = {};
  for (const n of notas) { const k = (n.data || '').slice(0, 7); porMes[k] = (porMes[k] || 0) + n.total; }
  const pedidosApp = st.cotacoes.flatMap((c) => c.pedidos.filter((p) => p.fk === key && ['aprovado', 'confirmado', 'faturado', 'transporte', 'recebido'].includes(p.status)).map((p) => ({
    cotacaoId: c.id, numero: c.numero, titulo: c.titulo, status: p.status, data: (p.eventos.find((e) => e.status === 'aprovado') || {}).t, total: p.totalAprovado || 0,
  })));
  return {
    fornecedor: s,
    resumo: { notas: notas.length, total: r2(notas.reduce((a, n) => a + n.total, 0)), primeira: notas.length ? notas[notas.length - 1].data : null, ultima: notas.length ? notas[0].data : null,
      ticketMedio: notas.length ? r2(notas.reduce((a, n) => a + n.total, 0) / notas.length) : 0 },
    notas: notas.slice(0, 100), produtos: [...porProduto.values()].map((x) => ({ ...x, ultimoPreco: r2(x.ultimoPreco), total: r2(x.total) })).sort((a, b) => b.total - a.total),
    porMes: Object.entries(porMes).sort().slice(-24).map(([mes, total]) => ({ mes, total: r2(total) })), pedidosApp,
  };
}

// ---------- Comparação de propostas ----------
function compararCotacao(cot, respostas) {
  const cfg = store.get().config;
  const sup = supplierMap();
  const opts = { creditoIcms: cfg.creditoIcms };
  const fornecedores = [];
  for (const p of cot.pedidos) {
    const resp = respostas[p.fk];
    if (!resp) continue;
    const calc = Calc.calcProposta(resp, opts);
    const porIdx = {};
    calc.itens.forEach((i) => { porIdx[i.idx] = i; });
    const cobreTudo = p.itensIdx.every((ix) => porIdx[ix] && porIdx[ix].calc && Number(porIdx[ix].qtd) >= cot.itens[ix].qtd);
    fornecedores.push({ fk: p.fk, nome: supplierName(sup.get(p.fk)) || p.nomeFornecedor, totais: calc.totais, itens: porIdx, cobreTudo, prazoPagamento: resp.prazoPagamento, prazoEntrega: resp.prazoEntrega, validade: resp.validade, respondidoEm: p.respondidoEm });
  }
  const itens = cot.itens.map((it) => {
    const ofertas = fornecedores.filter((f) => f.itens[it.idx] && f.itens[it.idx].calc && Number(f.itens[it.idx].qtd) > 0)
      .map((f) => ({ fk: f.fk, nome: f.nome, custoUnit: f.itens[it.idx].calc.custoUnit, qtd: Number(f.itens[it.idx].qtd), total: f.itens[it.idx].calc.total }))
      .sort((a, b) => a.custoUnit - b.custoUnit);
    const media = ofertas.length ? ofertas.reduce((s, o) => s + o.custoUnit, 0) / ofertas.length : 0;
    return { idx: it.idx, melhor: ofertas[0] ? ofertas[0].fk : null, mediaCustoUnit: Math.round(media * 10000) / 10000, ofertas };
  });
  const completos = fornecedores.filter((f) => f.cobreTudo && f.totais.custoFinal > 0).sort((a, b) => a.totais.custoFinal - b.totais.custoFinal);
  const combinacao = {};
  const usados = new Set();
  let totalComb = 0;
  for (const it of itens) if (it.melhor) { combinacao[it.idx] = it.melhor; usados.add(it.melhor); totalComb += it.ofertas[0].custoUnit * cot.itens[it.idx].qtd; }
  for (const fk of usados) totalComb += Calc.n((respostas[fk] || {}).frete);
  const resultado = {
    fornecedores, itens,
    melhorFornecedor: completos[0] ? completos[0].fk : null,
    melhorCombinacao: { escolhas: combinacao, total: r2(totalComb), fornecedores: [...usados] },
  };
  // fornecedor mais vantajoso geral: compara cesta completa x combinação
  resultado.recomendacao = recomendar(resultado, completos);
  return resultado;
}
function recomendar(res, completos) {
  if (!res.fornecedores.length) return null;
  const comb = res.melhorCombinacao;
  if (completos[0] && (!comb.fornecedores.length || completos[0].totais.custoFinal <= comb.total + 0.005)) {
    return { tipo: 'fornecedor', fk: completos[0].fk, nome: completos[0].nome, total: completos[0].totais.custoFinal, escolhas: Object.fromEntries(Object.keys(res.itens).map((k) => [res.itens[k].idx, completos[0].fk])) };
  }
  if (comb.fornecedores.length) return { tipo: 'combinacao', total: comb.total, escolhas: comb.escolhas, fornecedores: comb.fornecedores };
  return null;
}

// Economia de uma seleção (idx -> fk)
function calcularEconomia(cot, cmp, escolhas) {
  let vsMedia = 0, vsUltimo = 0, total = 0, margemNum = 0, margemDen = 0;
  const detalhes = [];
  for (const it of cot.itens) {
    const fk = escolhas[it.idx];
    if (!fk) continue;
    const f = cmp.fornecedores.find((x) => x.fk === fk);
    const li = f && f.itens[it.idx];
    if (!li || !li.calc) continue;
    const qtd = Number(li.qtd) || it.qtd;
    const media = cmp.itens[it.idx].mediaCustoUnit;
    const eMedia = cmp.itens[it.idx].ofertas.length > 1 ? (media - li.calc.custoUnit) * qtd : 0;
    const eUlt = it.ultimoCusto > 0 ? (it.ultimoCusto - li.calc.custoUnit) * qtd : 0;
    vsMedia += eMedia; vsUltimo += eUlt; total += li.calc.total;
    if (it.precoVenda > 0) { margemNum += (it.precoVenda - li.calc.custoUnit) * qtd; margemDen += it.precoVenda * qtd; }
    detalhes.push({ idx: it.idx, fk, custoUnit: li.calc.custoUnit, qtd, margem: it.precoVenda > 0 ? r2((it.precoVenda - li.calc.custoUnit) / it.precoVenda * 100) : null });
  }
  return { vsMedia: r2(vsMedia), vsUltimo: r2(vsUltimo), total: r2(total), margem: margemDen > 0 ? r2(margemNum / margemDen * 100) : null, detalhes };
}

// ---------- Dashboard ----------
function dashboard() {
  const snap = bm.load();
  const ix = indexes();
  const st = store.get();
  const sup = supplierMap();
  if (!snap) return { semDados: true };
  const ref = new Date(snap.refDate + 'T00:00:00Z');
  const desde = new Date(ref.getTime() - 365 * 86400000).toISOString().slice(0, 10);
  const porForn = new Map();
  for (const e of snap.entradas) {
    if (e.data < desde) continue;
    const cur = porForn.get(e.idPessoa) || { total: 0, notas: 0 };
    cur.total += e.total; cur.notas++;
    porForn.set(e.idPessoa, cur);
  }
  // compras fechadas pelo app
  for (const c of st.cotacoes) for (const p of c.pedidos) if (['aprovado', 'confirmado', 'faturado', 'transporte', 'recebido'].includes(p.status)) {
    const m = /^bm:(\d+)$/.exec(p.fk);
    const key = m ? Number(m[1]) : p.fk;
    const cur = porForn.get(key) || { total: 0, notas: 0 };
    cur.total += p.totalAprovado || 0; cur.notas++;
    porForn.set(key, cur);
  }
  const nomeDe = (k) => {
    const key = typeof k === 'number' ? `bm:${k}` : k;
    return sup.has(key) ? supplierName(sup.get(key)) : (snap.pessoasNomes && snap.pessoasNomes[k]) || (typeof k === 'number' ? `Pessoa #${k}` : key);
  };
  const ranking = [...porForn.entries()].map(([k, v]) => ({ nome: nomeDe(k), total: r2(v.total), notas: v.notas })).filter((x) => x.total > 0).sort((a, b) => b.total - a.total);

  const meses = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth() - i, 1));
    meses.push({ key: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`, label: `${MONTHS[d.getUTCMonth()]}/${String(d.getUTCFullYear()).slice(2)}`, compras: 0, vendas: 0 });
  }
  const mm = new Map(meses.map((m) => [m.key, m]));
  for (const e of snap.entradas) { const m = mm.get((e.data || '').slice(0, 7)); if (m) m.compras += e.total; }
  for (const v of snap.vendasMensais) { const m = mm.get(`${v.ano}-${String(v.mes).padStart(2, '0')}`); if (m) m.vendas += v.valor; }
  meses.forEach((m) => { m.compras = r2(m.compras); m.vendas = r2(m.vendas); });

  // margem nos produtos vendidos (últimos 90 dias) usando o último custo de compra
  let rec = 0, custoTot = 0;
  const margens = [];
  for (const p of snap.produtos) {
    const lc = ix.lastCost.get(p.id);
    if (!lc || !(p.venda90 > 0) || !(p.precoVenda > 0)) continue;
    rec += p.valorVenda90; custoTot += lc.custo * p.venda90;
    margens.push({ nome: p.nome, margem: r2((p.precoVenda - lc.custo) / p.precoVenda * 100), venda: p.valorVenda90 });
  }
  const margemMedia = rec > 0 ? r2((rec - custoTot) / rec * 100) : null;

  // economia por meio do app
  let econMedia = 0, econUlt = 0, totalComprado = 0, margemApp = [];
  for (const c of st.cotacoes) if (c.economia) {
    econMedia += c.economia.vsMedia; econUlt += c.economia.vsUltimo; totalComprado += c.economia.total;
    if (c.economia.margem != null) margemApp.push(c.economia.margem);
  }
  const al = alertas();
  const status = {};
  for (const c of st.cotacoes) for (const p of c.pedidos) status[p.status] = (status[p.status] || 0) + 1;
  return {
    refDate: snap.refDate, syncedAt: snap.syncedAt,
    alertas: { zerado: al.filter((a) => a.nivel === 'zerado').length, critico: al.filter((a) => a.nivel === 'critico').length, baixo: al.filter((a) => a.nivel === 'baixo').length },
    economia: { vsMedia: r2(econMedia), vsUltimo: r2(econUlt), totalComprado: r2(totalComprado), cotacoes: st.cotacoes.filter((c) => c.economia).length, margemMedia: margemApp.length ? r2(margemApp.reduce((a, b) => a + b, 0) / margemApp.length) : null },
    cotacoes: { total: st.cotacoes.length, abertas: st.cotacoes.filter((c) => c.status === 'aberta').length, status },
    maisCompra: ranking[0] || null, menosCompra: ranking.length > 1 ? ranking[ranking.length - 1] : null, ranking: ranking.slice(0, 10), totalFornecedores: sup.size,
    meses, margemMedia, melhoresMargens: margens.sort((a, b) => b.margem - a.margem).slice(0, 5), pioresMargens: margens.sort((a, b) => a.margem - b.margem).slice(0, 5),
  };
}

module.exports = { indexes, allSuppliers, supplierMap, supplierName, alertas, candidatosProduto, produtoDetalhe, produtos, historicoFornecedor, compararCotacao, calcularEconomia, dashboard };
