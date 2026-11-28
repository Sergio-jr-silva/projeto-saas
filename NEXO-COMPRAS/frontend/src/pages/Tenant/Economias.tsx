import React from 'react';
import { api } from '../../services/api';

type Saving = { kpis?: Record<string, number>; detalhes?: Array<Record<string, any>> };
const money = (n?: number) => `R$ ${(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

export const Economias: React.FC = () => {
  const [data, setData] = React.useState<Saving | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [inicio, setInicio] = React.useState('');
  const [fim, setFim] = React.useState('');
  const load = async () => {
    setLoading(true); setError('');
    try { const q = new URLSearchParams(); if (inicio) q.set('dataInicio', inicio); if (fim) q.set('dataFim', fim); setData(await api.get<Saving>(`/relatorios/economia${q.size ? `?${q}` : ''}`)); }
    catch (e: any) { setError(e.message || 'Não foi possível carregar a economia realizada.'); }
    finally { setLoading(false); }
  };
  React.useEffect(() => { void load(); }, []);
  const k = data?.kpis || {};
  return <main><p style={{color:'var(--text-muted)'}}>Nexo Compras › Gestão Financeira › Economias</p><h1>Painel de Economia e Saving Financeiro</h1><p>Acompanhe a economia real gerada em negociações concluídas em relação aos preços iniciais e orçados. Economia potencial fica separada.</p>
    <form onSubmit={e=>{e.preventDefault();void load();}} style={{display:'flex',gap:12,flexWrap:'wrap',margin:'18px 0'}}><label>De <input type="date" value={inicio} onChange={e=>setInicio(e.target.value)}/></label><label>Até <input type="date" value={fim} onChange={e=>setFim(e.target.value)}/></label><button className="btn btn-primary">Aplicar período</button></form>
    {error && <p role="alert">{error}</p>}{loading ? <p>Carregando dados reais da empresa…</p> : <><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:12}}>{[['Economia realizada',k.economiaRealizada],['Economia em serviços contratados',k.economiaServicosContratados],['Economia potencial',k.economiaPotencial],['Percentual realizado',k.percentualEconomia != null ? `${k.percentualEconomia}%` : '—'],['Cotações aprovadas',k.totalCotacoesAprovadas],['Serviços contratados',k.totalServicosContratados]].map(([label,value])=><section className="card" key={String(label)} style={{padding:18}}><small>{label}</small><h2>{typeof value==='number' && !String(label).includes('Cotações') && !String(label).includes('Serviços') ? money(value) : (value ?? '—')}</h2></section>)}</div>
      <h2 style={{marginTop:24}}>Histórico de negociações concluídas</h2><div className="table-container"><table><thead><tr><th>Cotação</th><th>Data</th><th>Fornecedor(es)</th><th>Referência</th><th>Negociado</th><th>Economia realizada</th></tr></thead><tbody>{(data?.detalhes || []).map((row:any)=><tr key={row.id}><td>{row.numero} — {row.titulo}</td><td>{row.data}</td><td>{row.fornecedores || '—'}</td><td>{money(row.totalReferencia)}</td><td>{money(row.totalAprovado)}</td><td>{money(row.economiaRealizada)}</td></tr>)}</tbody></table></div>{!data?.detalhes?.length && <p>Nenhuma cotação aprovada no período selecionado.</p>}</>}
  </main>;
};
