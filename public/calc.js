// Cálculo de impostos/custos de uma proposta. Compartilhado entre servidor (Node) e navegador (fornecedor).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Calc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const n = (v) => { const x = Number(String(v ?? '').replace(',', '.')); return isFinite(x) ? x : 0; };
  const r2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
  // CSTs de ICMS que geram crédito para o comprador (regime normal)
  const CST_CREDITO = ['00', '10', '20', '70', '90'];

  // item: { disponivel, qtd, preco, descPerc, cst, icmsPerc, ipiPerc, mva, stPerc, stValor }
  function calcItem(it, opts) {
    opts = opts || {};
    const qtd = n(it.qtd), preco = n(it.preco);
    const bruto = qtd * preco;
    const desconto = bruto * n(it.descPerc) / 100;
    const liquido = bruto - desconto;
    const icmsPerc = n(it.icmsPerc);
    const icms = liquido * icmsPerc / 100;                 // ICMS próprio (já embutido no preço)
    const ipi = liquido * n(it.ipiPerc) / 100;             // IPI somado ao total da nota
    let st = 0;
    if (n(it.stValor) > 0) st = n(it.stValor);
    else if (n(it.stPerc) > 0) {
      const baseSt = (liquido + ipi) * (1 + n(it.mva) / 100);
      st = Math.max(0, baseSt * n(it.stPerc) / 100 - icms);
    }
    const total = liquido + ipi + st;                      // valor a pagar do item
    const cst = String(it.cst || '').slice(-2);
    const credito = opts.creditoIcms && CST_CREDITO.includes(cst) ? icms : 0;
    const custo = total - credito;                         // custo efetivo do item
    return {
      bruto: r2(bruto), desconto: r2(desconto), liquido: r2(liquido), icms: r2(icms), ipi: r2(ipi), st: r2(st),
      total: r2(total), credito: r2(credito), custo: r2(custo), custoUnit: qtd > 0 ? Math.round(custo / qtd * 10000) / 10000 : 0,
    };
  }

  function calcProposta(resp, opts) {
    const itens = (resp.itens || []).map((i) => ({ ...i, calc: i.disponivel === false ? null : calcItem(i, opts) }));
    const sum = (k) => r2(itens.reduce((s, i) => s + (i.calc ? i.calc[k] : 0), 0));
    const frete = n(resp.frete);
    const totais = { liquido: sum('liquido'), icms: sum('icms'), ipi: sum('ipi'), st: sum('st'), total: sum('total'), credito: sum('credito'), custo: sum('custo'), frete };
    totais.totalNota = r2(totais.total + frete);
    totais.custoFinal = r2(totais.custo + frete);
    return { itens, totais };
  }

  return { n, r2, calcItem, calcProposta, CST_CREDITO };
});

