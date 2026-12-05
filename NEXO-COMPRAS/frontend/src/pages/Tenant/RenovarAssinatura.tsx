import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { CheckCircle2, Copy, QrCode, RefreshCw, ShieldCheck } from 'lucide-react';

type Plano = { id: string; slug?: string; nome: string; descricao?: string; mensalidade: number; maxProdutos?: number; maxFornecedores?: number; produtosIlimitados?: boolean; fornecedoresIlimitados?: boolean; destaque?: boolean };
type Fatura = { id: string; numero: string; valor: number; status: string; pixQrCode?: string; pixCopiaECola?: string; urlBoleto?: string; dataVencimento?: string; aviso?: string; descricao?: string };

const limitLabel = (n?: number, unlimited?: boolean) => (unlimited || n === 0 ? 'Ilimitado' : (n ?? 0).toLocaleString('pt-BR'));

export const RenovarAssinatura: React.FC = () => {
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [planoId, setPlanoId] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [fatura, setFatura] = useState<Fatura | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [verificando, setVerificando] = useState(false);
  const [confirmada, setConfirmada] = useState(false);

  useEffect(() => {
    api.get<Plano[]>('/planos/publicos').then((res) => {
      const list = Array.isArray(res) ? res : [];
      setPlanos(list);
      const plus = list.find(p => (p.slug || p.nome).toLowerCase() === 'plus') || list[0];
      if (plus) setPlanoId(plus.id);
    }).catch(() => {});
  }, []);

  const gerarCobranca = async () => {
    if (!planoId) return;
    setErro(''); setLoading(true);
    try {
      const res = await api.post<Fatura>('/assinaturas/checkout', { planoId, ciclo: 'Mensal', formaPagamento: 'Pix' });
      setFatura(res);
      setConfirmada((res.status || '').toLowerCase() === 'paga');
    } catch (e: any) {
      setErro(e.message || 'Não foi possível gerar a cobrança Pix.');
    } finally { setLoading(false); }
  };

  const verificar = async () => {
    setVerificando(true); setErro('');
    try {
      const faturas = await api.get<Fatura[]>('/assinaturas/faturas');
      const atual = (faturas || []).find(f => f.id === fatura?.id) || (faturas || [])[0];
      if (atual) {
        setFatura(atual);
        if ((atual.status || '').toLowerCase() === 'paga') {
          setConfirmada(true);
        }
      }
      // também tenta recarregar assinatura/minha para destravar o app
      await api.get('/assinaturas/minha').catch(() => null);
    } catch (e: any) {
      setErro(e.message || 'Não foi possível verificar o status agora.');
    } finally { setVerificando(false); }
  };

  const copiar = async () => {
    if (!fatura?.pixCopiaECola) return;
    await navigator.clipboard.writeText(fatura.pixCopiaECola);
    setCopiado(true); setTimeout(() => setCopiado(false), 2000);
  };

  const planoSelecionado = planos.find(p => p.id === planoId);

  return (
    <div style={{ padding: '24px 16px', maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ background: 'linear-gradient(135deg,#0b244f,#1d4f91)', color: '#fff', borderRadius: 18, padding: '28px 24px', marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 'clamp(26px,4vw,38px)', fontWeight: 800 }}>Seu período gratuito chegou ao fim!</h1>
        <p style={{ margin: '10px 0 0', color: '#dbeafe', fontSize: 16, maxWidth: 760, lineHeight: 1.7 }}>
          Continue utilizando o Nexo Compras para organizar suas cotações, comparar fornecedores e economizar nas compras da sua empresa.
        </p>
        <div style={{ marginTop: 14, display: 'inline-flex', gap: 8, alignItems: 'center', background: 'rgba(255,255,255,.12)', padding: '8px 12px', borderRadius: 10, fontSize: 13 }}>
          <ShieldCheck size={16} color="#86efac" /> Seus dados estão preservados (produtos, fornecedores, cotações, pedidos e histórico).
        </div>
      </div>

      {erro && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: 12, borderRadius: 8, marginBottom: 16 }}>{erro}</div>}
      {confirmada && (
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', padding: 16, borderRadius: 10, marginBottom: 16, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <CheckCircle2 size={22} />
          <div>
            <div style={{ fontWeight: 800 }}>Pagamento confirmado! Seu acesso ao Nexo Compras foi liberado.</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>Você já pode voltar a usar o sistema normalmente.</div>
            <a href="/" style={{ display: 'inline-block', marginTop: 10, color: '#166534', fontWeight: 700 }}>Ir para o painel</a>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 24 }}>
        {planos.map((p) => {
          const destaque = !!p.destaque || (p.slug || p.nome).toLowerCase() === 'plus';
          const selected = planoId === p.id;
          return (
            <button key={p.id} onClick={() => setPlanoId(p.id)} style={{ textAlign: 'left', border: selected ? '2px solid #2563eb' : '1px solid #e5eaf2', borderRadius: 16, padding: 20, background: '#fff', cursor: 'pointer', position: 'relative', boxShadow: destaque ? '0 10px 24px rgba(37,99,235,.10)' : 'none' }}>
              {destaque && <span style={{ position: 'absolute', top: -10, right: 16, background: '#2563eb', color: '#fff', fontSize: 11, fontWeight: 800, padding: '4px 10px', borderRadius: 999 }}>Melhor custo-benefício</span>}
              <div style={{ fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', fontSize: 13 }}>{p.nome}</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#0b244f', margin: '8px 0' }}>R$ {Number(p.mensalidade).toFixed(2).replace('.', ',')}<span style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>/mês</span></div>
              <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.8 }}>
                <div>• {limitLabel(p.maxProdutos, p.produtosIlimitados)} produtos</div>
                <div>• {limitLabel(p.maxFornecedores, p.fornecedoresIlimitados)} fornecedores</div>
                <div>• Cotações, comparação e pedidos</div>
              </div>
              {selected && <div style={{ marginTop: 10, fontSize: 12, fontWeight: 700, color: '#2563eb' }}>Plano selecionado</div>}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
        <button className="btn btn-primary" onClick={gerarCobranca} disabled={loading || !planoId} style={{ padding: '12px 20px' }}>
          <QrCode size={16} /> {loading ? 'Gerando cobrança Pix...' : 'Escolher meu plano e renovar acesso'}
        </button>
        {fatura && <button className="btn btn-secondary" onClick={verificar} disabled={verificando}><RefreshCw size={15} /> {verificando ? 'Verificando...' : 'Atualizar status do pagamento'}</button>}
      </div>

      {fatura && !confirmada && (
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800, color: '#0b244f' }}>Pagamento Pix</h2>
          <p style={{ margin: '0 0 16px', color: '#64748b' }}>Aguardando pagamento Pix. O acesso será liberado automaticamente após a confirmação.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20 }}>
            <div style={{ textAlign: 'center' }}>
              {fatura.pixQrCode ? <img src={fatura.pixQrCode} alt="QR Code Pix" style={{ maxWidth: 240, width: '100%', border: '1px solid #e5eaf2', borderRadius: 10 }} /> : <div style={{ padding: 20, background: '#f8fafc', borderRadius: 8, color: '#64748b' }}>QR Code indisponível. Use o Pix Copia e Cola.</div>}
            </div>
            <div>
              <div style={{ fontSize: 13, color: '#64748b' }}>Plano</div>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>{planoSelecionado?.nome || fatura.descricao || 'Assinatura'}</div>
              <div style={{ fontSize: 13, color: '#64748b' }}>Valor</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#0b244f', marginBottom: 8 }}>R$ {Number(fatura.valor || 0).toFixed(2).replace('.', ',')}</div>
              <div style={{ fontSize: 13, color: '#64748b' }}>Vencimento</div>
              <div style={{ marginBottom: 10 }}>{fatura.dataVencimento ? new Date(fatura.dataVencimento).toLocaleDateString('pt-BR') : '—'}</div>
              <div style={{ fontSize: 13, color: '#64748b' }}>Status</div>
              <div style={{ fontWeight: 700, marginBottom: 12 }}>{fatura.status || 'Pendente'}</div>
              <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 6 }}>Pix Copia e Cola</label>
              <textarea readOnly value={fatura.pixCopiaECola || ''} style={{ width: '100%', minHeight: 90, padding: 10, borderRadius: 8, border: '1px solid #e5eaf2', fontSize: 12, boxSizing: 'border-box' }} />
              <button className="btn btn-secondary" onClick={copiar} style={{ marginTop: 10 }}><Copy size={15} /> {copiado ? 'Copiado!' : 'Copiar código Pix'}</button>
            </div>
          </div>
          {fatura.aviso && <div style={{ marginTop: 14, fontSize: 12, color: '#64748b' }}>{fatura.aviso}</div>}
        </div>
      )}
    </div>
  );
};
