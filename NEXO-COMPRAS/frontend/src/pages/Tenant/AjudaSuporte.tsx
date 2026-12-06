import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { LifeBuoy, PlusCircle, Send, Paperclip, Clock, Mail } from 'lucide-react';

type Chamado = { id: string; protocolo: string; assunto: string; categoria: string; status: string; prioridade: string; dataCriacao: string; ultimaRespostaEm?: string };
type Mensagem = { id: string; autorNome: string; tipoAutor: string; mensagem: string; dataCriacao: string };
type ChamadoDetalhe = Chamado & { descricao: string; mensagens: Mensagem[]; anexos: { id: string; nomeArquivo: string }[] };

const CATEGORIAS = ['Dúvidas sobre o sistema', 'Cadastro e importação de produtos', 'Cotações', 'Pedidos de compra', 'Ordens de serviço', 'Pagamentos e assinaturas', 'Problemas técnicos', 'Sugestões de melhoria', 'Outros'];

export const AjudaSuporte: React.FC = () => {
  const [chamados, setChamados] = useState<Chamado[]>([]);
  const [selecionado, setSelecionado] = useState<ChamadoDetalhe | null>(null);
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [form, setForm] = useState({ assunto: '', categoria: CATEGORIAS[0], descricao: '' });
  const [anexo, setAnexo] = useState<File | null>(null);
  const [resposta, setResposta] = useState('');

  const carregar = async () => {
    setLoading(true);
    try { setChamados(await api.get<Chamado[]>('/suporte/chamados')); }
    catch (e: any) { setErro(e.message || 'Erro ao carregar chamados.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { carregar(); }, []);

  const abrir = async (e: React.FormEvent) => {
    e.preventDefault(); setErro(''); setOk(''); setEnviando(true);
    try {
      const fd = new FormData();
      fd.append('assunto', form.assunto); fd.append('categoria', form.categoria); fd.append('descricao', form.descricao);
      fd.append('paginaOrigem', window.location.pathname); fd.append('versaoApp', 'web-1.0');
      if (anexo) fd.append('anexos', anexo);
      const res = await api.postForm<any>('/suporte/chamados', fd);
      setOk(`Chamado aberto com protocolo ${res.protocolo || ''}. Você receberá atualizações por e-mail.`);
      setForm({ assunto: '', categoria: CATEGORIAS[0], descricao: '' }); setAnexo(null);
      await carregar();
    } catch (e: any) { setErro(e.message || 'Erro ao abrir chamado.'); }
    finally { setEnviando(false); }
  };

  const ver = async (id: string) => {
    setErro('');
    try { setSelecionado(await api.get<ChamadoDetalhe>(`/suporte/chamados/${id}`)); }
    catch (e: any) { setErro(e.message || 'Erro ao carregar chamado.'); }
  };

  const responder = async () => {
    if (!selecionado || !resposta.trim()) return;
    setEnviando(true); setErro('');
    try {
      await api.post(`/suporte/chamados/${selecionado.id}/mensagens`, { mensagem: resposta });
      setResposta(''); await ver(selecionado.id); await carregar();
    } catch (e: any) { setErro(e.message || 'Erro ao enviar mensagem.'); }
    finally { setEnviando(false); }
  };

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', display: 'flex', gap: 10, alignItems: 'center' }}><LifeBuoy size={26} color="var(--blue-primary)" /> Ajuda e Suporte</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Suporte oficial exclusivamente por e-mail: <strong>nexoscomprasoficial@gmail.com</strong>. Abra um chamado e acompanhe pelo protocolo.</p>
      </div>
      {erro && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: 12, borderRadius: 8, marginBottom: 12 }}>{erro}</div>}
      {ok && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', padding: 12, borderRadius: 8, marginBottom: 12 }}>{ok}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 20 }}>
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12, display: 'flex', gap: 8, alignItems: 'center' }}><PlusCircle size={18} /> Abrir chamado</h2>
          <form onSubmit={abrir}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Assunto *</label>
            <input className="input" value={form.assunto} onChange={e => setForm({ ...form, assunto: e.target.value })} required maxLength={200} style={{ marginBottom: 10, width: '100%' }} />
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Categoria *</label>
            <select className="input" value={form.categoria} onChange={e => setForm({ ...form, categoria: e.target.value })} style={{ marginBottom: 10, width: '100%' }}>
              {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Descrição *</label>
            <textarea className="input" value={form.descricao} onChange={e => setForm({ ...form, descricao: e.target.value })} required rows={5} maxLength={10000} style={{ marginBottom: 10, width: '100%', resize: 'vertical' }} />
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Anexo opcional (PDF, PNG, JPG, TXT, até 5 MB)</label>
            <input type="file" onChange={e => setAnexo(e.target.files?.[0] || null)} accept=".pdf,.png,.jpg,.jpeg,.txt" style={{ marginBottom: 12 }} />
            <button className="btn btn-primary" type="submit" disabled={enviando}><Send size={15} /> {enviando ? 'Enviando...' : 'Enviar chamado'}</button>
          </form>
          <div style={{ marginTop: 18, padding: 12, background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, fontSize: 12, color: '#1e40af' }}>
            <strong>FAQ rápido:</strong> importe produtos em Produtos &gt; Importar planilha; gere cotações em Compras; pedidos/OS ficam no menu de Compras/Serviços. Para pagamento/assinatura, use a tela Assinatura.
          </div>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12, display: 'flex', gap: 8, alignItems: 'center' }}><Clock size={18} /> Meus chamados</h2>
          {loading ? <p style={{ color: 'var(--text-muted)' }}>Carregando...</p> : chamados.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>Nenhum chamado aberto.</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {chamados.map(c => (
                <button key={c.id} onClick={() => ver(c.id)} style={{ textAlign: 'left', padding: 12, border: '1px solid var(--border)', borderRadius: 8, background: selecionado?.id === c.id ? '#eff6ff' : '#fff', cursor: 'pointer' }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{c.protocolo} — {c.assunto}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.categoria} • {c.status} • {new Date(c.dataCriacao).toLocaleString('pt-BR')}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {selecionado && (
        <div className="card" style={{ padding: 20, marginTop: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>{selecionado.protocolo} — {selecionado.assunto}</h2>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>Status: <strong>{selecionado.status}</strong> • Categoria: {selecionado.categoria}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
            {selecionado.mensagens?.map(m => (
              <div key={m.id} style={{ padding: 10, borderRadius: 8, background: m.tipoAutor === 'Cliente' ? '#f8fafc' : '#f0fdf4', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 12, fontWeight: 700 }}>{m.autorNome} ({m.tipoAutor}) <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>{new Date(m.dataCriacao).toLocaleString('pt-BR')}</span></div>
                <div style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>{m.mensagem}</div>
              </div>
            ))}
          </div>
          {selecionado.anexos?.length > 0 && <div style={{ marginBottom: 10, fontSize: 12 }}><Paperclip size={13} /> Anexos: {selecionado.anexos.map(a => a.nomeArquivo).join(', ')}</div>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input className="input" value={resposta} onChange={e => setResposta(e.target.value)} placeholder="Escreva uma mensagem..." style={{ flex: 1 }} />
            <button className="btn btn-primary" onClick={responder} disabled={enviando || !resposta.trim()}><Mail size={15} /> Enviar</button>
          </div>
        </div>
      )}
    </div>
  );
};
