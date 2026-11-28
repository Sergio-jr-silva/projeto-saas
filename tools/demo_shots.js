// Gera capturas de tela de uma cotaÃ§Ã£o de demonstraÃ§Ã£o (dados temporÃ¡rios). Uso: node tools/demo_shots.js
const fs = require('fs'); const path = require('path'); const os = require('os'); const { execFile } = require('child_process'); const util = require('util'); const exec = util.promisify(execFile);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pcdemo-'));
fs.copyFileSync(path.join(__dirname, '..', 'data', 'bm_cache.json'), path.join(tmp, 'bm_cache.json'));
process.env.DATA_DIR = tmp;
const app = require('../server');
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
(async () => {
  const srv = app.listen(3055); const base = 'http://localhost:3055';
  const j = async (p, m = 'GET', b) => (await fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined })).json();
  const al = (await j('/api/alertas')).filter((a) => a.fornecedorKey).slice(0, 3);
  const forn = await j('/api/fornecedores');
  const [f1, f2] = [al[0].fornecedorKey, forn.find((f) => f.key !== al[0].fornecedorKey).key];
  await j('/api/config', 'PUT', { baseUrl: base });
  const r = await j('/api/cotacoes', 'POST', { titulo: 'ReposiÃ§Ã£o semanal', itens: al.map((i) => ({ produtoId: i.produtoId, qtd: 20 })), envios: [{ fornecedorKey: f1, itens: [0, 1, 2] }, { fornecedorKey: f2, itens: [0, 1, 2] }] });
  let c = await j('/api/cotacoes/' + r.id);
  const reply = (k) => ({ itens: [0, 1, 2].map((i) => ({ idx: i, disponivel: true, qtd: 20, preco: 8 + k + i, icmsPerc: 12, cst: '000', ipiPerc: k ? 5 : 0, stPerc: i === 2 && k ? 18 : 0, mva: 40 })), frete: 15 * k, prazoEntrega: 2 + k, prazoPagamento: '28 dias' });
  for (const [k, p] of c.pedidos.entries()) await j(`/api/f/${p.link.split('/f/')[1].split('#')[0]}/responder`, 'POST', { codigo: p.codigo, resposta: reply(k) });
  console.log('LINK', c.pedidos[0].link);
  const shot = async (name, url) => { try { await exec(edge, ['--headless', '--disable-gpu', '--window-size=1500,1100', '--virtual-time-budget=8000', `--screenshot=${path.join(__dirname, 'shot_' + name + '.png')}`, url], { timeout: 40000 }); } catch (e) { console.log('shot erro', name); } };
  await shot('cotacao', `${base}/#/cotacoes/${r.id}`);
  await shot('fornecedor', c.pedidos[0].link);
  await j(`/api/cotacoes/${r.id}/aprovar`, 'POST', { escolhas: Object.fromEntries([0, 1, 2].map((i) => [i, f1])) });
  await shot('acomp', `${base}/#/cotacoes/${r.id}`);
  await shot('forn_hist', `${base}/#/fornecedores/${encodeURIComponent(f1)}`);
  srv.close(); process.exit(0);
})();

