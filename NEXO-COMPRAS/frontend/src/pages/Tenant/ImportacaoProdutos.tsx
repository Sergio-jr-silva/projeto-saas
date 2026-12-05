import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Upload, FileDown, CheckCircle2, AlertTriangle, History } from 'lucide-react';

type Erro = { line: number; Line?: number; column: string; Column?: string; value: string; Value?: string; message: string; Message?: string };
type Previa = { id: string; status: string; totalLinhas: number; linhasComSucesso: number; linhasComErro: number; atualizacoes?: number; erros: Erro[] };
type Hist = { id: string; nomeArquivo: string; tipoArquivo: string; status: string; totalLinhas: number; linhasComSucesso: number; linhasComErro: number; mensagem: string; dataCriacao: string };

export const ImportacaoProdutos: React.FC = () => {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState<Previa | null>(null);
  const [historico, setHistorico] = useState<Hist[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');

  const carregarHistorico = async () => { try { setHistorico(await api.get<Hist[]>('/produtos/importacoes')); } catch {} };
  useEffect(() => { carregarHistorico(); }, []);

  const baixarModelo = async () => {
    const base = api.getBaseUrl();
    const token = localStorage.getItem('nexo_token');
    const res = await fetch(`${base}/produtos/importacoes/modelo`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) { setErro('Não foi possível baixar o modelo.'); return; }
    const blob = await res.blob(); const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'modelo-importacao-produtos.csv'; a.click(); URL.revokeObjectURL(url);
  };

  const enviarPrevia = async () => {
    if (!arquivo) return; setErro(''); setOk(''); setLoading(true);
    try {
      const fd = new FormData(); fd.append('arquivo', arquivo);
      setPrevia(await api.postForm<Previa>('/produtos/importacoes/previa', fd));
    } catch (e: any) { setErro(e.message || 'Falha ao gerar prévia.'); }
    finally { setLoading(false); }
  };

  const confirmar = async () => {
    if (!previa) return; setErro(''); setOk(''); setLoading(true);
    try {
      const r: any = await api.post(`/produtos/importacoes/${previa.id}/confirmar`, {});
      setOk(`Importação concluída: ${r.inserted ?? 0} criados, ${r.updated ?? 0} atualizados, ${r.linhasComErro ?? 0} com erro.`);
      setPrevia(null); setArquivo(null); await carregarHistorico();
    } catch (e: any) { setErro(e.message || 'Falha ao confirmar importação.'); }
    finally { setLoading(false); }
  };

  const normalizaErro = (e: Erro) => ({ line: e.line ?? e.Line ?? 0, column: e.column ?? e.Column ?? '', value: e.value ?? e.Value ?? '', message: e.message ?? e.Message ?? '' });

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Importação de produtos (Excel/CSV)</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>Baixe o modelo, preencha sua planilha e envie para prévia. Nada é importado sem sua confirmação.</p>
      {erro && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: 12, borderRadius: 8, marginBottom: 12 }}>{erro}</div>}
      {ok && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', padding: 12, borderRadius: 8, marginBottom: 12 }}>{ok}</div>}

      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}><FileDown size={16} /> 1. Baixar modelo</h2>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>Colunas: codigo; descricao; codigo_barras; categoria; unidade; custo; preco_venda; estoque_atual; estoque_minimo; fornecedor; ativo. Campos obrigatórios: código e descrição.</p>
        <button className="btn btn-secondary" onClick={baixarModelo}><FileDown size={15} /> Baixar modelo (.csv)</button>
      </div>

      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}><Upload size={16} /> 2. Enviar arquivo para prévia</h2>
        <input type="file" accept=".csv,.xlsx" style={{ maxWidth: '100%' }} onChange={e => { setArquivo(e.target.files?.[0] || null); setPrevia(null); }} />
        <div style={{ marginTop: 12 }}>
          <button className="btn btn-primary" onClick={enviarPrevia} disabled={!arquivo || loading}>{loading ? 'Processando...' : 'Gerar prévia'}</button>
        </div>
      </div>

      {previa && (
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>3. Prévia da importação</h2>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="badge badge-blue">Total: {previa.totalLinhas}</span>
            <span className="badge badge-green">Válidas: {previa.linhasComSucesso}</span>
            <span className="badge badge-red">Com erro: {previa.linhasComErro}</span>
            <span className="badge badge-yellow">Atualizações: {previa.atualizacoes ?? 0}</span>
          </div>
          {previa.erros?.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 6, display: 'flex', gap: 6, alignItems: 'center' }}><AlertTriangle size={15} color="#b45309" /> Linhas com erro (corrija no arquivo e reenvie; as válidas podem ser confirmadas)</div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead><tr><th style={{ textAlign: 'left', padding: 8 }}>Linha</th><th style={{ textAlign: 'left', padding: 8 }}>Coluna</th><th style={{ textAlign: 'left', padding: 8 }}>Valor</th><th style={{ textAlign: 'left', padding: 8 }}>Motivo</th></tr></thead>
                  <tbody>
                    {previa.erros.map((e, i) => { const n = normalizaErro(e); return <tr key={i}><td style={{ padding: 8 }}>{n.line}</td><td style={{ padding: 8 }}>{n.column}</td><td style={{ padding: 8 }}>{n.value}</td><td style={{ padding: 8 }}>{n.message}</td></tr>; })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <button className="btn btn-primary" onClick={confirmar} disabled={loading || previa.linhasComSucesso === 0}><CheckCircle2 size={15} /> Confirmar importação das linhas válidas</button>
        </div>
      )}

      <div className="card" style={{ padding: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}><History size={16} /> Histórico de importações</h2>
        {historico.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>Nenhuma importação ainda.</p> : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead><tr><th style={{ textAlign: 'left', padding: 8 }}>Data</th><th style={{ textAlign: 'left', padding: 8 }}>Arquivo</th><th style={{ textAlign: 'left', padding: 8 }}>Status</th><th style={{ textAlign: 'left', padding: 8 }}>Resultado</th></tr></thead>
              <tbody>
                {historico.map(h => (
                  <tr key={h.id}><td style={{ padding: 8 }}>{new Date(h.dataCriacao).toLocaleString('pt-BR')}</td><td style={{ padding: 8 }}>{h.nomeArquivo}</td><td style={{ padding: 8 }}>{h.status}</td><td style={{ padding: 8 }}>{h.linhasComSucesso}/{h.totalLinhas} válidas, {h.linhasComErro} erros. {h.mensagem}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
