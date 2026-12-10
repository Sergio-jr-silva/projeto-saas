import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { trackEvent } from '../../utils/tracking';
import { CheckCircle2, Copy, QrCode, RefreshCw, ShieldCheck, AlertTriangle, Clock, XCircle } from 'lucide-react';

type Plano = { id: string; slug?: string; nome: string; descricao?: string; mensalidade: number; maxProdutos?: number; maxFornecedores?: number; produtosIlimitados?: boolean; fornecedoresIlimitados?: boolean; destaque?: boolean };
type Fatura = { id: string; numero: string; valor: number; status: string; pixQrCode?: string; pixCopiaECola?: string; urlBoleto?: string; dataVencimento?: string; dataPagamento?: string; aviso?: string; descricao?: string };

const PLAN_STORAGE_KEY = 'nexo_selected_plan';
const limitLabel = (n?: number, unlimited?: boolean) => (unlimited || n === 0 ? 'Ilimitado' : (n ?? 0).toLocaleString('pt-BR'));

function normalizeQr(src?: string | null): string {
  const v = (src || '').trim();
  if (!v) return '';
  if (v.startsWith('data:')) return v;
  // base64 puro -> data URL
  if (/^[A-Za-z0-9+/=\r\n]+$/.test(v) && v.length > 100) return `data:image/png;base64,${v.replace(/\s+/g, '')}`;
  return v;
}

function statusKey(status?: string): 'pending' | 'paid' | 'expired' | 'canceled' | 'error' {
  const s = (status || '').toLowerCase();
  if (!s) return 'pending';
  if (s.includes('paga') || s.includes('paid') || s.includes('confirm')) return 'paid';
  if (s.includes('expir') || s.includes('vencid')) return 'expired';
  if (s.includes('cancel') || s.includes('estorn') || s.includes('refund') || s.includes('reembols')) return 'canceled';
  if (s.includes('erro') || s.includes('falha')) return 'error';
  return 'pending';
}

export const RenovarAssinatura: React.FC = () => {
  const { tenant } = useAuth();
  const [params] = useSearchParams();
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [planoId, setPlanoId] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [fatura, setFatura] = useState<Fatura | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [verificando, setVerificando] = useState(false);
  const [confirmada, setConfirmada] = useState(false);
  const [statusAssinatura, setStatusAssinatura] = useState<string>('');
  const pollRef = useRef<number | null>(null);
  const trackedPaidRef = useRef<string | null>(null);

  const wantedPlan = (params.get('plano') || sessionStorage.getItem(PLAN_STORAGE_KEY) || '').toLowerCase();

  useEffect(() => {
    api.get<any>('/assinaturas/minha').then((a) => {
      const st = String(a?.status || a?.statusAssinatura || '').toLowerCase();
      setStatusAssinatura(st);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    api.get<Plano[]>('/planos/publicos').then((res) => {
      const list = Array.isArray(res) ? res : [];
      setPlanos(list);
      const bySlug = list.find(p => String(p.slug || '').toLowerCase() === wantedPlan);
      const byName = list.find(p => p.nome.toLowerCase() === wantedPlan);
      const plus = list.find(p => (p.slug || p.nome).toLowerCase() === 'plus') || list[0];
      const chosen = bySlug || byName || plus;
      if (chosen) {
        setPlanoId(chosen.id);
        sessionStorage.setItem(PLAN_STORAGE_KEY, (chosen.slug || chosen.nome).toLowerCase());
      }
    }).catch(() => {});
  }, [wantedPlan]);

  const planoSelecionado = useMemo(() => planos.find(p => p.id === planoId) || null, [planos, planoId]);

  const aplicarFatura = (f: Fatura | null) => {
    if (f && statusKey(f.status) === 'pending' && !f.pixQrCode && !f.pixCopiaECola && f.aviso) {
      setErro(f.aviso);
      setFatura({ ...f, status: 'Erro' });
      setConfirmada(false);
      return;
    }
    setFatura(f);
    const k = statusKey(f?.status);
    setConfirmada(k === 'paid');
  };

  const verificar = async (silencioso = false) => {
    if (!silencioso) setVerificando(true);
    setErro('');
    try {
      const faturas = await api.get<Fatura[]>('/assinaturas/faturas');
      const atual = (faturas || []).find(f => f.id === fatura?.id) || (faturas || [])[0] || null;
      if (atual) aplicarFatura(atual);
      // Consulta assinatura para refletir liberacao real do backend (webhook).
      const a = await api.get<any>('/assinaturas/minha').catch(() => null);
      if (a) {
        const st = String(a?.status || a?.statusAssinatura || '').toLowerCase();
        setStatusAssinatura(st);
        if (['ativa', 'active', 'trialing', 'trial'].some(x => st.includes(x))) {
          // Só marca confirmada quando a fatura também indica paga/confirmada (ou não há fatura pendente).
          if (!fatura || statusKey(fatura.status) === 'paid') setConfirmada(true);
        }
      }
    } catch (e: any) {
      if (!silencioso) setErro(e.message || 'Não foi possível verificar o status agora.');
    } finally {
      if (!silencioso) setVerificando(false);
    }
  };

  // Polling automatico a cada 5s enquanto houver fatura pendente.
  useEffect(() => {
    const k = statusKey(fatura?.status);
    if (fatura && k === 'pending' && !confirmada) {
      pollRef.current = window.setInterval(() => { verificar(true); }, 5000);
      return () => { if (pollRef.current) window.clearInterval(pollRef.current); pollRef.current = null; };
    }
    if (pollRef.current) { window.clearInterval(pollRef.current); pollRef.current = null; }
    return undefined;
  }, [fatura?.id, fatura?.status, confirmada]);

  // Dispara evento de pagamento confirmado apenas quando o backend confirma o pagamento.
  useEffect(() => {
    if (confirmada && fatura?.id && trackedPaidRef.current !== fatura.id) {
      trackedPaidRef.current = fatura.id;
      trackEvent('payment_confirmed', { plan_slug: (planoSelecionado?.slug || planoSelecionado?.nome || '').toLowerCase(), value: fatura.valor });
      trackEvent('subscription_activated', { plan_slug: (planoSelecionado?.slug || planoSelecionado?.nome || '').toLowerCase(), value: fatura.valor });
    }
  }, [confirmada, fatura?.id, fatura?.valor, planoSelecionado]);

  const gerarCobranca = async () => {
    if (!planoId) return;
    setErro(''); setLoading(true); setConfirmada(false);
    try {
      const res = await api.post<Fatura>('/assinaturas/checkout', { planoId, ciclo: 'Mensal', formaPagamento: 'Pix' });
      aplicarFatura(res);
      trackEvent('checkout_started', { plan_slug: (planoSelecionado?.slug || planoSelecionado?.nome || '').toLowerCase(), value: res?.valor || planoSelecionado?.mensalidade });
    } catch (e: any) {
      const msg = e?.message || 'Não foi possível gerar a cobrança Pix.';
      setErro(msg);
      setFatura((prev) => prev ? { ...prev, status: 'Erro' } : { id: '', numero: '', valor: planoSelecionado?.mensalidade || 0, status: 'Erro', descricao: planoSelecionado?.nome } as Fatura);
    } finally { setLoading(false); }
  };

  const copiar = async () => {
    if (!fatura?.pixCopiaECola) return;
    try {
      await navigator.clipboard.writeText(fatura.pixCopiaECola);
      setCopiado(true); setTimeout(() => setCopiado(false), 2000);
    } catch {
      setErro('Não foi possível copiar automaticamente. Selecione e copie o código Pix.');
    }
  };

  const k = statusKey(fatura?.status);
  const trialExpired = ['trial_expired', 'expired', 'suspended', 'past_due', 'inadimplente'].some(s => statusAssinatura.includes(s));

  const statusBadge = () => {
    if (confirmada || k === 'paid') return { bg: '#f0fdf4', bd: '#bbf7d0', fg: '#166534', icon: <CheckCircle2 size={16} />, label: 'Pagamento confirmado' };
    if (k === 'expired') return { bg: '#fff7ed', bd: '#fed7aa', fg: '#9a3412', icon: <Clock size={16} />, label: 'Pagamento expirado' };
    if (k === 'canceled') return { bg: '#fef2f2', bd: '#fecaca', fg: '#991b1b', icon: <XCircle size={16} />, label: 'Pagamento cancelado/estornado' };
    if (k === 'error') return { bg: '#fef2f2', bd: '#fecaca', fg: '#991b1b', icon: <AlertTriangle size={16} />, label: 'Erro ao gerar cobrança' };
    return { bg: '#eff6ff', bd: '#bfdbfe', fg: '#1e40af', icon: <Clock size={16} />, label: 'Aguardando pagamento Pix' };
  };
  const badge = statusBadge();

  return (
    <div style={{ padding: '24px 16px', maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ background: 'linear-gradient(135deg,#0b244f,#1d4f91)', color: '#fff', borderRadius: 18, padding: '28px 24px', marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 'clamp(26px,4vw,38px)', fontWeight: 800 }}>Finalize sua assinatura do Nexo Compras</h1>
        {trialExpired ? (
          <p style={{ margin: '10px 0 0', color: '#dbeafe', fontSize: 16, maxWidth: 760, lineHeight: 1.7 }}>
            Seu período gratuito chegou ao fim. Continue utilizando o Nexo Compras para organizar suas cotações, comparar fornecedores e economizar nas compras da sua empresa.
          </p>
        ) : (
          <p style={{ margin: '10px 0 0', color: '#dbeafe', fontSize: 16, maxWidth: 760, lineHeight: 1.7 }}>
            Escolha seu plano, gere o Pix e tenha o acesso liberado automaticamente após a confirmação do pagamento.
          </p>
        )}
        <div style={{ marginTop: 14, display: 'inline-flex', gap: 8, alignItems: 'center', background: 'rgba(255,255,255,.12)', padding: '8px 12px', borderRadius: 10, fontSize: 13 }}>
          <ShieldCheck size={16} color="#86efac" /> Seus dados estão preservados (produtos, fornecedores, cotações, pedidos e histórico).
        </div>
      </div>

      {erro && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: 12, borderRadius: 8, marginBottom: 16 }}>{erro}</div>}

      {(confirmada || k === 'paid') && (
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', padding: 16, borderRadius: 10, marginBottom: 16, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <CheckCircle2 size={22} />
          <div>
            <div style={{ fontWeight: 800 }}>Pagamento confirmado! Seu acesso ao Nexo Compras está liberado.</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>A confirmação foi validada pelo sistema. Você já pode voltar a usar o painel normalmente.</div>
            <a href={tenant?.slug ? `/${tenant.slug}/dashboard` : '/app'} style={{ display: 'inline-block', marginTop: 10, color: '#166534', fontWeight: 700 }}>Ir para o painel</a>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 24 }}>
        {planos.map((p) => {
          const destaque = !!p.destaque || (p.slug || p.nome).toLowerCase() === 'plus';
          const selected = planoId === p.id;
          return (
            <button key={p.id} onClick={() => { setPlanoId(p.id); sessionStorage.setItem(PLAN_STORAGE_KEY, (p.slug || p.nome).toLowerCase()); }} style={{ textAlign: 'left', border: selected ? '2px solid #2563eb' : '1px solid #e5eaf2', borderRadius: 16, padding: 20, background: '#fff', cursor: 'pointer', position: 'relative', boxShadow: destaque ? '0 10px 24px rgba(37,99,235,.10)' : 'none' }}>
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
          <QrCode size={16} /> {loading ? 'Gerando cobrança Pix...' : (fatura && (k === 'expired' || k === 'canceled' || k === 'error') ? 'Gerar nova cobrança Pix' : 'Escolher meu plano e renovar acesso')}
        </button>
        {fatura && k !== 'paid' && !confirmada && <button className="btn btn-secondary" onClick={() => verificar(false)} disabled={verificando}><RefreshCw size={15} /> {verificando ? 'Verificando...' : 'Atualizar status do pagamento'}</button>}
      </div>

      {fatura && (
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800, color: '#0b244f' }}>Pagamento Pix</h2>
              <p style={{ margin: 0, color: '#64748b' }}>A confirmação é feita pelo sistema após a validação do pagamento (webhook). O acesso não é liberado pelo frontend.</p>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: badge.bg, border: `1px solid ${badge.bd}`, color: badge.fg, padding: '8px 12px', borderRadius: 999, fontSize: 13, fontWeight: 700 }}>
              {badge.icon} {badge.label}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20 }}>
            <div style={{ textAlign: 'center' }}>
              {normalizeQr(fatura.pixQrCode) && k !== 'paid' && k !== 'canceled' ? (
                <img src={normalizeQr(fatura.pixQrCode)} alt="QR Code Pix" style={{ maxWidth: 240, width: '100%', border: '1px solid #e5eaf2', borderRadius: 10 }} />
              ) : (
                <div style={{ padding: 20, background: '#f8fafc', borderRadius: 8, color: '#64748b', minHeight: 180, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {k === 'paid' || confirmada ? 'Pagamento confirmado.' : k === 'expired' ? 'Cobrança expirada. Gere uma nova cobrança.' : k === 'canceled' ? 'Cobrança cancelada/estornada.' : 'QR Code indisponível. Use o Pix Copia e Cola.'}
                </div>
              )}
              {k === 'pending' && <div style={{ marginTop: 8, fontSize: 12, color: '#64748b' }}>Aguardando confirmação (atualização automática a cada 5s).</div>}
            </div>
            <div>
              <div style={{ fontSize: 13, color: '#64748b' }}>Empresa</div>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>{tenant?.nomeFantasia || tenant?.razaoSocial || 'Sua empresa'}</div>
              <div style={{ fontSize: 13, color: '#64748b' }}>Plano selecionado</div>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>{planoSelecionado?.nome || fatura.descricao || 'Assinatura'}</div>
              <div style={{ fontSize: 13, color: '#64748b' }}>Valor</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#0b244f', marginBottom: 8 }}>R$ {Number(fatura.valor || planoSelecionado?.mensalidade || 0).toFixed(2).replace('.', ',')}</div>
              <div style={{ fontSize: 13, color: '#64748b' }}>Validade / vencimento da cobrança</div>
              <div style={{ marginBottom: 10 }}>{fatura.dataVencimento ? new Date(fatura.dataVencimento).toLocaleString('pt-BR') : '—'}</div>
              <div style={{ fontSize: 13, color: '#64748b' }}>Status</div>
              <div style={{ fontWeight: 700, marginBottom: 12 }}>{k === 'pending' ? 'Aguardando pagamento' : k === 'paid' ? 'Confirmado' : k === 'expired' ? 'Expirado' : k === 'canceled' ? 'Cancelado/estornado' : 'Erro'}</div>

              {fatura.pixCopiaECola && k !== 'paid' && !confirmada && (
                <>
                  <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 6 }}>Pix Copia e Cola</label>
                  <textarea readOnly value={fatura.pixCopiaECola || ''} style={{ width: '100%', minHeight: 90, padding: 10, borderRadius: 8, border: '1px solid #e5eaf2', fontSize: 12, boxSizing: 'border-box' }} />
                  <button className="btn btn-secondary" onClick={copiar} style={{ marginTop: 10 }}><Copy size={15} /> {copiado ? 'Copiado!' : 'Copiar código Pix'}</button>
                </>
              )}
            </div>
          </div>
          {fatura.aviso && <div style={{ marginTop: 14, fontSize: 12, color: '#64748b' }}>{fatura.aviso}</div>}
          {k === 'expired' && <div style={{ marginTop: 14, fontSize: 13, color: '#9a3412' }}>Esta cobrança expirou. Gere uma nova cobrança para continuar.</div>}
          {k === 'canceled' && <div style={{ marginTop: 14, fontSize: 13, color: '#991b1b' }}>Esta cobrança foi cancelada ou estornada. Gere uma nova cobrança se desejar prosseguir.</div>}
        </div>
      )}
    </div>
  );
};
