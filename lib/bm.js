// Leitura (SOMENTE LEITURA) do banco BM.FDB (Firebird) e cache local do snapshot.
const Firebird = require('node-firebird');
const fs = require('fs');
const path = require('path');
const config = require('./config');

const CACHE = path.join(config.dataDir, 'bm_cache.json');

function attach() {
  return new Promise((res, rej) => Firebird.attach({
    host: config.fb.host, port: config.fb.port, database: config.fb.database,
    user: config.fb.user, password: config.fb.password, lowercase_keys: true, encoding: process.env.FB_ENCODING || 'WIN1252',
  }, (e, db) => (e ? rej(e) : res(db))));
}
const query = (db, sql, p = []) => new Promise((res, rej) => db.query(sql, p, (e, r) => (e ? rej(e) : res(r))));
const num = (v) => (v == null ? 0 : Number(v));
const str = (v) => (v == null ? '' : String(v).trim());
const iso = (d) => (d instanceof Date && !isNaN(d) ? d.toISOString().slice(0, 10) : null);
const digits = (s) => str(s).replace(/\D/g, '');

let snapshot = null;
let syncing = null;

async function sync() {
  if (syncing) return syncing;
  syncing = (async () => {
    const t0 = Date.now();
    const db = await attach();
    try {
      const [prods, estoque, grupos, forn, ent, entItens, lastSale] = await Promise.all([
        query(db, `select id,codigo,nome,unidade,id_grupo,id_fornecedor,referencia,cst,codigonCM ncm,preco_compra,custo_liquido,custo_medio,
                   preco_venda,estoque_minimo,estoque_seguranca,dt_ultimacompra,quant_ultimacompra,icmscompra,ipicompra,embalagem,pedidopadrao,fora_de_linha,markup
                   from produto where coalesce(eliminado,'N')<>'S' and coalesce(ativo,'S')='S'`),
        query(db, `select id_produto, sum(coalesce(loja,0)+coalesce(deposito,0)+coalesce(industria,0)) q, sum(coalesce(pendencia,0)) pend from produto_estoque group by id_produto`),
        query(db, `select id, grupo from grupo`),
        query(db, `select id,nome,nome_fantasia,cnpj_cpf,insc_estadual,cidade,uf,fone,celular,whatsapp,email,contato,prazoentrega,prazo1,rua,numero,bairro,cep
                   from pessoa where fornecedor='S' and coalesce(eliminado,'N')<>'S' and coalesce(ativo,'S')='S'`),
        query(db, `select id,data,id_pessoa,numero,total,totalprodutos,frete,ipi,valoricmssubst from entrada where coalesce(eliminado,'N')<>'S'`),
        query(db, `select ep.id_entrada,ep.id_produto,ep.quant,ep.preco,ep.desconto,ep.total,ep.cst,ep.aliquotaicms,ep.valoripi,ep.valoricmssubst
                   from entrada_produto ep join entrada e on e.id=ep.id_entrada
                   where coalesce(e.eliminado,'N')<>'S' and coalesce(ep.cancelado,'N')<>'S' and ep.quant>0`),
        query(db, `select max(data) d from saida where coalesce(eliminado,'N')<>'S'`),
      ]);
      const nomesExtra = await query(db, `select id,nome,nome_fantasia from pessoa where id in (select distinct id_pessoa from entrada)`);
      const ref = lastSale[0].d instanceof Date ? lastSale[0].d : new Date();
      const since = (days) => new Date(ref.getTime() - days * 86400000);
      const salesQ = (days) => query(db, `select sp.id_produto, sum(sp.quant) q, sum(sp.total) v, count(distinct s.data) dias
          from saida_produto sp join saida s on s.id=sp.id_saida
          where s.data>=? and coalesce(s.eliminado,'N')<>'S' and coalesce(sp.cancelado,'N')<>'S' group by sp.id_produto`, [since(days)]);
      const s90 = await salesQ(90);
      const s30 = await salesQ(30);
      const monthly = await query(db, `select extract(year from s.data) a, extract(month from s.data) m, sum(sp.total) v
          from saida_produto sp join saida s on s.id=sp.id_saida
          where s.data>=? and coalesce(s.eliminado,'N')<>'S' and coalesce(sp.cancelado,'N')<>'S' group by 1,2`, [since(365)]);

      const stockMap = new Map(estoque.map((r) => [r.id_produto, r]));
      const m90 = new Map(s90.map((r) => [r.id_produto, r]));
      const m30 = new Map(s30.map((r) => [r.id_produto, r]));
      const groupMap = new Map(grupos.map((g) => [g.id, str(g.grupo)]));

      snapshot = {
        syncedAt: new Date().toISOString(),
        refDate: iso(ref),
        tookMs: Date.now() - t0,
        produtos: prods.map((p) => {
          const st = stockMap.get(p.id);
          const a = m90.get(p.id), b = m30.get(p.id);
          return {
            id: p.id, codigo: str(p.codigo), nome: str(p.nome), unidade: str(p.unidade), grupo: groupMap.get(p.id_grupo) || '',
            idFornecedor: p.id_fornecedor || 0, referencia: str(p.referencia), cst: str(p.cst), ncm: str(p.ncm),
            precoCompra: num(p.preco_compra), custoLiquido: num(p.custo_liquido), custoMedio: num(p.custo_medio),
            precoVenda: num(p.preco_venda), estoqueMinimo: num(p.estoque_minimo), estoqueSeguranca: num(p.estoque_seguranca),
            dtUltimaCompra: iso(p.dt_ultimacompra), qtdUltimaCompra: num(p.quant_ultimacompra), icmsCompra: num(p.icmscompra), ipiCompra: num(p.ipicompra),
            embalagem: num(p.embalagem), pedidoPadrao: num(p.pedidopadrao), foraDeLinha: p.fora_de_linha === 'S',
            estoque: st ? num(st.q) : 0, pendencia: st ? num(st.pend) : 0,
            venda90: a ? num(a.q) : 0, valorVenda90: a ? num(a.v) : 0, venda30: b ? num(b.q) : 0,
          };
        }),
        fornecedores: forn.map((f) => ({
          id: f.id, nome: str(f.nome), fantasia: str(f.nome_fantasia), cnpj: digits(f.cnpj_cpf), ie: str(f.insc_estadual),
          cidade: str(f.cidade), uf: str(f.uf), fone: digits(f.fone).length >= 8 ? str(f.fone) : '',
          celular: digits(f.celular).replace(/^0+$/, '').length >= 8 ? str(f.celular) : '',
          whatsapp: str(f.whatsapp), email: str(f.email), contato: str(f.contato), prazoEntrega: num(f.prazoentrega),
          endereco: [str(f.rua), str(f.numero), str(f.bairro)].filter(Boolean).join(', '), cep: str(f.cep), origem: 'bm',
        })),
        entradas: ent.map((e) => ({ id: e.id, data: iso(e.data), idPessoa: e.id_pessoa, numero: str(e.numero), total: num(e.total), totalProdutos: num(e.totalprodutos), frete: num(e.frete), ipi: num(e.ipi), st: num(e.valoricmssubst) })),
        entradaItens: entItens.map((i) => ({ e: i.id_entrada, p: i.id_produto, q: num(i.quant), preco: num(i.preco), desc: num(i.desconto), total: num(i.total), cst: str(i.cst), icms: num(i.aliquotaicms), ipi: num(i.valoripi), st: num(i.valoricmssubst) })),
        vendasMensais: monthly.map((m) => ({ ano: m.a, mes: m.m, valor: num(m.v) })),
        pessoasNomes: Object.fromEntries(nomesExtra.map((p) => [p.id, str(p.nome_fantasia) || str(p.nome)])),
      };
      fs.mkdirSync(config.dataDir, { recursive: true });
      fs.writeFileSync(CACHE, JSON.stringify(snapshot));
      return snapshot;
    } finally {
      db.detach(() => {});
    }
  })().finally(() => { syncing = null; });
  return syncing;
}

function load() {
  if (snapshot) return snapshot;
  try { snapshot = JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch { snapshot = null; }
  return snapshot;
}

module.exports = { sync, load };
