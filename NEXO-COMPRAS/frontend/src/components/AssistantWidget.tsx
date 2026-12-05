import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Bot, Send, X } from 'lucide-react';

type Msg = { from: 'user' | 'bot'; text: string; sugestaoChamado?: boolean };

export const AssistantWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ from: 'bot', text: 'Olá! Posso ajudar com importação de produtos, cotações, pedidos, serviços e relatórios. Como posso ajudar?' }]);
  const navigate = useNavigate();

  const enviar = async () => {
    const pergunta = input.trim(); if (!pergunta || loading) return;
    setMsgs(m => [...m, { from: 'user', text: pergunta }]); setInput(''); setLoading(true);
    try {
      const r = await api.post<{ resposta: string; requerChamado?: boolean }>('/assistente/perguntar', { pergunta });
      setMsgs(m => [...m, { from: 'bot', text: r.resposta, sugestaoChamado: !!r.requerChamado }]);
    } catch (e: any) {
      setMsgs(m => [...m, { from: 'bot', text: e.message || 'Não foi possível responder agora. Você pode abrir um chamado em Ajuda e Suporte.', sugestaoChamado: true }]);
    } finally { setLoading(false); }
  };

  return (
    <div style={{ position: 'fixed', right: 18, bottom: 18, zIndex: 1200 }}>
      {open && (
        <div style={{ width: 'min(360px, calc(100vw - 24px))', maxWidth: 'calc(100vw - 24px)', height: 420, background: '#fff', border: '1px solid var(--border)', borderRadius: 14, boxShadow: '0 10px 30px rgba(0,0,0,.12)', marginBottom: 10, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '12px 14px', background: 'var(--blue-primary)', color: '#fff', fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Bot size={18} /> Assistente Nexo</span>
            <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}><X size={18} /></button>
          </div>
          <div style={{ flex: 1, padding: 12, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, background: '#f8fafc' }}>
            {msgs.map((m, i) => (
              <div key={i} style={{ alignSelf: m.from === 'user' ? 'flex-end' : 'flex-start', maxWidth: '90%', padding: '8px 10px', borderRadius: 10, fontSize: 13, background: m.from === 'user' ? 'var(--blue-primary)' : '#fff', color: m.from === 'user' ? '#fff' : 'var(--text-main)', border: m.from === 'user' ? 'none' : '1px solid var(--border)' }}>
                <div style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
                {m.sugestaoChamado && <button onClick={() => { setOpen(false); navigate('ajuda'); }} style={{ marginTop: 8, background: 'none', border: 'none', color: 'var(--blue-primary)', fontWeight: 700, cursor: 'pointer', padding: 0 }}>Abrir Ajuda e Suporte</button>}
              </div>
            ))}
          </div>
          <div style={{ padding: 10, borderTop: '1px solid var(--border)', display: 'flex', gap: 8 }}>
            <input className="input" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && enviar()} placeholder="Digite sua dúvida..." style={{ flex: 1 }} />
            <button className="btn btn-primary" onClick={enviar} disabled={loading}><Send size={15} /></button>
          </div>
        </div>
      )}
      <button onClick={() => setOpen(v => !v)} aria-label="Abrir assistente" style={{ width: 54, height: 54, borderRadius: '50%', border: 'none', background: 'var(--blue-primary)', color: '#fff', boxShadow: '0 8px 20px rgba(37,99,235,.35)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Bot size={24} />
      </button>
    </div>
  );
};
