import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { LifeBuoy, Search } from 'lucide-react';

type Chamado = { id: string; tenantId: string; protocolo: string; empresaNome: string; assunto: string; categoria: string; status: string; prioridade: string; dataCriacao: string };
type Msg = { id: string; autorNome: string; autorEmail: string; tipoAutor: string; mensagem: string; interna: boolean; dataCriacao: string };
type Detalhe = Chamado & { empresaCnpj: string; usuarioNome: string; usuarioEmail: string; descricao: string; observacoesInternas?: string; mensagens: Msg[]; anexos: { id: string; nomeArquivo: string }[] };

const STATUS = ['Aberto', 'Em análise', 'Aguardando informações do cliente', 'Respondido', 'Resolvido', 'Encerrado'];

export const AdminSuporte: React.FC = () => {
  const [items, setItems] = useState<Chamado[]>([]);
  const [sel, setSel] = useState<Detalhe | null>(null);
  const [filtro, setFiltro] = useState({ protocolo: '', status: '' });
  const [msg, setMsg] = useState(''); const [obs, setObs] = useState(''); const [novoStatus, setNovoStatus] = useState('Em análise');
  const [erro, setErro] = useState('');

  const carregar = async () => {
    try {
      const qs = new URLSearchParams();
      if (filtro.protocolo) qs.set('protocolo', filtro.protocolo);
      if (filtro.status) qs.set('status', filtro.status);
      setItems(await api.get<Chamado[]>(`/admin/suporte/chamados${qs.toString() ? `?${qs}` : ''}`));
    } catch (e: any) { setErro(e.message); }
  };
  useEffect(() => { carregar(); }, []);

  const abrir = async (id: string) => { try { const d = await api.get<Detalhe>(`/admin/suporte/chamados/${id}`); setSel(d); setNovoStatus(d.status); setObs(d.observacoesInternas || ''); } catch (e: any) { setErro(e.message); } };
  const salvarStatus = async () => { if (!sel) return; try { await api.put(`/admin/suporte/chamados/${sel.id}/status`, { status: novoStatus, observacoesInternas: obs }); await abrir(sel.id); await carregar(); } catch (e: any) { setErro(e.message); } };
  const responder = async () => { if (!sel || !msg.trim()) return; try { await api.post(`/admin/suporte/chamados/${sel.id}/mensagens`, { mensagem: msg }); setMsg(''); await abrir(sel.id); await carregar(); } catch (e: any) { setErro(e.message); } };

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 16, display: 'flex', gap: 8, alignItems: 'center' }}><LifeBuoy size={24} /> Gestão de Suporte</h1>
      {erro && <div style={{ background: '#fef2f2', color: '#991b1b', padding: 10, borderRadius: 8, marginBottom: 12 }}>{erro}</div>}
      <div className="card" style={{ padding: 16, marginBottom: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input className="input" placeholder="Protocolo" value={filtro.protocolo} onChange={e => setFiltro({ ...filtro, protocolo: e.target.value })} />
        <select className="input" value={filtro.status} onChange={e => setFiltro({ ...filtro, status: e.target.value })}><option value="">Todos status</option>{STATUS.map(s => <option key={s} value={s}>{s}</option>)}</select>
        <button className="btn btn-secondary" onClick={carregar}><Search size={14} /> Filtrar</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 16 }}>
        <div className="card" style={{ padding: 16 }}>
          {items.map(c => (
            <button key={c.id} onClick={() => abrir(c.id)} style={{ width: '100%', textAlign: 'left', padding: 10, marginBottom: 8, border: '1px solid var(--border)', borderRadius: 8, background: sel?.id === c.id ? '#eff6ff' : '#fff' }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{c.protocolo} — {c.empresaNome}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.assunto} • {c.status}</div>
            </button>
          ))}
          {items.length === 0 && <p style={{ color: 'var(--text-muted)' }}>Nenhum chamado.</p>}
        </div>
        <div className="card" style={{ padding: 16 }}>
          {!sel ? <p style={{ color: 'var(--text-muted)' }}>Selecione um chamado.</p> : (
            <>
              <div style={{ fontWeight: 800 }}>{sel.protocolo} — {sel.assunto}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>{sel.empresaNome} ({sel.empresaCnpj}) • {sel.usuarioNome} &lt;{sel.usuarioEmail}&gt;</div>
              <div style={{ fontSize: 13, whiteSpace: 'pre-wrap', marginBottom: 10 }}>{sel.descricao}</div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                <select className="input" value={novoStatus} onChange={e => setNovoStatus(e.target.value)}>{STATUS.map(s => <option key={s} value={s}>{s}</option>)}</select>
                <button className="btn btn-secondary" onClick={salvarStatus}>Atualizar status</button>
              </div>
              <textarea className="input" placeholder="Observações internas" value={obs} onChange={e => setObs(e.target.value)} style={{ width: '100%', marginBottom: 10 }} />
              <div style={{ maxHeight: 260, overflow: 'auto', marginBottom: 10 }}>
                {sel.mensagens?.map(m => (
                  <div key={m.id} style={{ padding: 8, borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                    <strong>{m.autorNome}</strong> <span style={{ color: 'var(--text-muted)' }}>({m.tipoAutor}{m.interna ? ', interna' : ''})</span>
                    <div style={{ whiteSpace: 'pre-wrap' }}>{m.mensagem}</div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input className="input" style={{ flex: '1 1 180px', minWidth: 0 }} value={msg} onChange={e => setMsg(e.target.value)} placeholder="Resposta ao cliente..." />
                <button className="btn btn-primary" onClick={responder}>Responder</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
