// Teste de ponta a ponta usando uma pasta de dados temporária e o cache do BM (sem alterar dados reais).
const fs = require('fs'); const path = require('path'); const os = require('os');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-'));
const cache = path.join(__dirname, '..', 'data', 'bm_cache.json');
if (!fs.existsSync(cache)) { console.error('Rode o app uma vez para criar data/bm_cache.json'); process.exit(1); }
fs.copyFileSync(cache, path.join(tmp, 'bm_cache.json'));
process.env.DATA_DIR = tmp;
const assert = require('assert');
const app = require('../server');
const Calc = require('../public/calc');

(async () => {
  // cálculo
  const c = Calc.calcItem({ qtd: 10, preco: 5, descPerc: 10, icmsPerc: 12, ipiPerc: 5, mva: 40, stPerc: 18, cst: '010' }, { creditoIcms: true });
  assert.strictEqual(c.liquido, 45); assert.strictEqual(c.icms, 5.4); assert.strictEqual(c.ipi, 2.25);
  assert.ok(c.st > 0 && c.total === Calc.r2(45 + 2.25 + c.st)); assert.strictEqual(c.credito, 5.4);

  const srv = app.listen(0); const base = `http://localhost:${srv.address().port}`;
  const j = async (p, m = 'GET', b) => { const r = await fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); return { s: r.status, d: await r.json().catch(() => ({})) }; };
  const al = (await j('/api/alertas')).d; assert.ok(al.length > 0, 'alertas'); console.log('alertas:', al.length, al[0].nome);
  const forn = (await j('/api/fornecedores')).d; console.log('fornecedores:', forn.length);
  const novo = (await j('/api/fornecedores', 'POST', { nome: 'Fornecedor Teste', email: 'a@b.c' })).d;
  const itens = al.slice(0, 2); const f1 = itens[0].fornecedorKey || forn[0].key;
  const r = await j('/api/cotacoes', 'POST', { titulo: 't', itens: itens.map((i) => ({ produtoId: i.produtoId, qtd: 5 })), envios: [{ fornecedorKey: f1, itens: [0, 1] }, { fornecedorKey: novo.key, itens: [0, 1] }] });
  assert.strictEqual(r.s, 200, JSON.stringify(r.d));
  let cot = (await j('/api/cotacoes/' + r.d.id)).d;
  assert.strictEqual(cot.pedidos.length, 2);
  const [pa, pb] = cot.pedidos;
  const pid = (l) => l.split('/f/')[1].split('#')[0]; const code = (l) => l.split('#c=')[1];
  // código errado
  assert.strictEqual((await j(`/api/f/${pid(pa.link)}/abrir`, 'POST', { codigo: 'AAAA-AAAA-AAAA-AAAA' })).s, 403);
  assert.strictEqual((await j(`/api/f/naoexiste/abrir`, 'POST', { codigo: code(pa.link) })).s, 404);
  // código do outro pedido não abre
  assert.strictEqual((await j(`/api/f/${pid(pa.link)}/abrir`, 'POST', { codigo: code(pb.link) })).s, 403);
  const ab = await j(`/api/f/${pid(pa.link)}/abrir`, 'POST', { codigo: code(pa.link) }); assert.strictEqual(ab.s, 200); assert.strictEqual(ab.d.itens.length, 2);
  const resp = (preco) => ({ itens: [0, 1].map((i) => ({ idx: i, disponivel: true, qtd: 5, preco, icmsPerc: 12, cst: '000' })), frete: 10, prazoEntrega: 2, prazoPagamento: '28d' });
  assert.strictEqual((await j(`/api/f/${pid(pa.link)}/responder`, 'POST', { codigo: code(pa.link), resposta: resp(10) })).s, 200);
  assert.strictEqual((await j(`/api/f/${pid(pb.link)}/responder`, 'POST', { codigo: code(pb.link), resposta: resp(8) })).s, 200);
  cot = (await j('/api/cotacoes/' + r.d.id)).d;
  assert.strictEqual(cot.comparacao.recomendacao.fk, novo.key, 'recomendação deve ser o mais barato');
  const ap = await j(`/api/cotacoes/${r.d.id}/aprovar`, 'POST', { escolhas: cot.comparacao.recomendacao.escolhas }); assert.strictEqual(ap.s, 200);
  assert.ok(ap.d.economia.vsMedia > 0, 'economia'); console.log('economia', ap.d.economia);
  assert.strictEqual((await j(`/api/cotacoes/${r.d.id}/pedidos/${encodeURIComponent(novo.key)}/status`, 'POST', { status: 'recebido' })).s, 200);
  assert.ok((await j('/api/dashboard')).d.economia.vsMedia > 0);
  assert.strictEqual((await j(`/api/fornecedores/${encodeURIComponent(f1)}/historico`)).s, 200);
  // acesso restrito: Host externo ou proxy não alcança a API do comprador
  const raw = await fetch(base + '/api/config', { headers: { 'X-Forwarded-For': '1.2.3.4' } }); assert.strictEqual(raw.status, 403);
  assert.strictEqual((await fetch(base + '/f/abc')).status, 200);
  // criptografia em disco
  const disk = fs.readFileSync(path.join(tmp, 'store.json'), 'utf8'); assert.ok(!disk.includes(code(pa.link)), 'código não pode estar em claro');
  console.log('OK — todos os testes passaram'); srv.close(); process.exit(0);
})().catch((e) => { console.error('FALHOU:', e); process.exit(1); });

