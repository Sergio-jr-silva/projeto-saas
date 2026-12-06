import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { CnpjInput } from '../../components/CnpjInput';
import { cleanCnpj, validarCnpj } from '../../utils/cnpj';
import { Check, ArrowRight, ShieldCheck, CalendarDays } from 'lucide-react';

const PLAN_STORAGE_KEY = 'nexo_selected_plan';

type Plano = { id: string; slug?: string; nome: string; descricao?: string; mensalidade: number; maxUsuarios?: number; maxFiliais?: number; maxFornecedores?: number; maxProdutos?: number; maxCotacoesMes?: number; produtosIlimitados?: boolean; fornecedoresIlimitados?: boolean; destaque?: boolean };
type TrialInfo = { status: string; planoId: string; planoNome: string; trialStartedAt: string; trialEndsAt: string; diasRestantes: number; avisoFimTeste: boolean };
type RegisterResponse = { token: string; usuario: any; tenant: any; refreshToken?: string; trial?: TrialInfo };

const limitLabel = (n?: number, unlimited?: boolean) => (unlimited || n === 0 ? 'Ilimitado' : (n ?? 0).toLocaleString('pt-BR'));

export const RegisterTenant: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setSession, tenant } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [razaoSocial, setRazaoSocial] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [emailEmpresa, setEmailEmpresa] = useState('');
  const [telefone, setTelefone] = useState('');
  const [adminNome, setAdminNome] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminSenha, setAdminSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [planoId, setPlanoId] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [trial, setTrial] = useState<TrialInfo | null>(null);

  useEffect(() => {
    api.get<Plano[]>('/planos/publicos').then((res) => {
      const list = Array.isArray(res) ? res : [];
      setPlanos(list);
      const wanted = (params.get('plano') || sessionStorage.getItem(PLAN_STORAGE_KEY) || '').toLowerCase();
      const bySlug = list.find(p => String(p.slug || '').toLowerCase() === wanted);
      const byName = list.find(p => p.nome.toLowerCase() === wanted);
      const plus = list.find(p => (p.slug || p.nome).toLowerCase() === 'plus') || list[0];
      const chosen = bySlug || byName || plus || list[0];
      if (chosen) {
        setPlanoId(chosen.id);
        sessionStorage.setItem(PLAN_STORAGE_KEY, (chosen.slug || chosen.nome).toLowerCase());
      }
    }).catch(() => {
      api.get<Plano[]>('/plans').then((res) => { const list = Array.isArray(res) ? res : []; setPlanos(list); const wanted = (params.get('plano') || sessionStorage.getItem(PLAN_STORAGE_KEY) || '').toLowerCase(); const chosen = list.find(p => (p.slug||p.nome).toLowerCase()===wanted) || list[0]; if (chosen) { setPlanoId(chosen.id); sessionStorage.setItem(PLAN_STORAGE_KEY, (chosen.slug||chosen.nome).toLowerCase()); } }).catch(() => {});
    });
  }, [params]);

  const validarEtapa1 = () => {
    if (!razaoSocial.trim()) return 'Informe a razão social.';
    if (!validarCnpj(cnpj)) return 'O CNPJ informado é inválido. Verifique os números e dígitos verificadores.';
    if (!emailEmpresa.trim()) return 'Informe o e-mail empresarial.';
    if (!telefone.trim()) return 'Informe o telefone.';
    if (!adminNome.trim()) return 'Informe o nome do responsável/administrador.';
    if (!adminEmail.trim()) return 'Informe o e-mail do administrador.';
    if (adminSenha.length < 8) return 'A senha deve ter pelo menos 8 caracteres.';
    if (adminSenha !== confirmarSenha) return 'A confirmação de senha não confere.';
    return '';
  };

  const irParaPlanos = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = validarEtapa1();
    if (msg) { setErro(msg); return; }
    setErro(''); setStep(2);
  };

  const handleSubmit = async () => {
    setErro('');
    const msg = validarEtapa1();
    if (msg) { setErro(msg); setStep(1); return; }
    if (!planoId) { setErro('Selecione um plano.'); return; }
    setLoading(true);
    try {
      const res = await api.post<RegisterResponse>('/auth/register-tenant', {
        razaoSocial: razaoSocial.trim(),
        nomeFantasia: nomeFantasia.trim(),
        cnpj: cleanCnpj(cnpj),
        email: emailEmpresa.trim(),
        telefone: telefone.trim(),
        adminNome: adminNome.trim(),
        adminEmail: adminEmail.trim(),
        adminSenha,
        confirmacaoSenha: confirmarSenha,
        planoId,
      });
      // Persiste plano selecionado e atualiza sessao no AuthContext antes de navegar.
      const chosen = planos.find(p => p.id === planoId);
      if (chosen) sessionStorage.setItem(PLAN_STORAGE_KEY, (chosen.slug || chosen.nome).toLowerCase());
      if (res?.token && res?.usuario) {
        setSession(res.token, res.usuario, res.tenant ?? null);
      } else {
        api.setToken(res.token);
      }
      setTrial(res.trial || null);
      setStep(3);
    } catch (err: any) {
      setErro(err.message || 'Erro ao cadastrar empresa.');
    } finally { setLoading(false); }
  };

  const planoSelecionado = planos.find(p => p.id === planoId);

  if (step === 3) {
    const inicio = trial?.trialStartedAt ? new Date(trial.trialStartedAt).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR');
    const fim = trial?.trialEndsAt ? new Date(trial.trialEndsAt).toLocaleDateString('pt-BR') : '—';
    const dias = trial?.diasRestantes ?? 7;
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-page)', padding: '40px 20px', display: 'flex', justifyContent: 'center' }}>
        <div style={{ width: '100%', maxWidth: 760 }}>
          <div className="card" style={{ padding: 28 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#dcfce7', color: '#166534', padding: '8px 14px', borderRadius: 999, fontWeight: 700, fontSize: 13, marginBottom: 16 }}>
              <ShieldCheck size={16} /> Teste gratuito ativado
            </div>
            <h1 style={{ fontSize: 30, fontWeight: 800, color: '#0b244f', margin: '0 0 10px' }}>Seu teste grátis de 7 dias começou!</h1>
            <p style={{ color: '#64748b', marginBottom: 20 }}>Sua empresa foi cadastrada e você já pode usar o Nexo Compras.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
              <div style={{ background: '#f8fafc', border: '1px solid #e5eaf2', borderRadius: 10, padding: 14 }}><div style={{ fontSize: 12, color: '#64748b' }}>Plano selecionado</div><div style={{ fontWeight: 800, color: '#0b244f' }}>{trial?.planoNome || planoSelecionado?.nome || 'Plano'}</div></div>
              <div style={{ background: '#f8fafc', border: '1px solid #e5eaf2', borderRadius: 10, padding: 14 }}><div style={{ fontSize: 12, color: '#64748b' }}>Data de início</div><div style={{ fontWeight: 800, color: '#0b244f' }}>{inicio}</div></div>
              <div style={{ background: '#f8fafc', border: '1px solid #e5eaf2', borderRadius: 10, padding: 14 }}><div style={{ fontSize: 12, color: '#64748b' }}>Encerramento</div><div style={{ fontWeight: 800, color: '#0b244f' }}>{fim}</div></div>
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: 14 }}><div style={{ fontSize: 12, color: '#1e40af' }}>Dias restantes</div><div style={{ fontWeight: 800, color: '#1e40af', display: 'flex', gap: 6, alignItems: 'center' }}><CalendarDays size={16} /> {dias} dias</div></div>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={() => navigate(tenant?.slug ? `/${tenant.slug}/dashboard` : '/app')} style={{ padding: '12px 20px' }}>Entrar no sistema <ArrowRight size={16} /></button>
              <button className="btn btn-secondary" onClick={() => { const chosen = planos.find(p => p.id === planoId); const pslug = (chosen?.slug || chosen?.nome || '').toLowerCase(); if (pslug) sessionStorage.setItem(PLAN_STORAGE_KEY, pslug); const q = pslug ? `?plano=${encodeURIComponent(pslug)}` : ''; navigate(tenant?.slug ? `/${tenant.slug}/renovar${q}` : `/app/renovar${q}`); }} style={{ padding: '12px 20px' }}>Contratar antecipadamente</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', padding: '24px 12px', display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: 900 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <h1 style={{ fontSize: 30, fontWeight: 800, color: '#0b244f' }}>Crie sua conta no Nexo Compras</h1>
          <p style={{ fontSize: 14, color: '#64748b' }}>Cadastre sua empresa, escolha o plano e comece seu teste grátis de 7 dias.</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
            {['1. Cadastro', '2. Plano', '3. Teste grátis'].map((label, i) => {
              const n = (i + 1) as 1|2|3;
              const active = step === n;
              return <span key={label} style={{ padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: active ? '#2563eb' : '#e5eaf2', color: active ? '#fff' : '#475569' }}>{label}</span>;
            })}
          </div>
        </div>

        <div className="card" style={{ padding: 20 }}>
          {erro && <div style={{ padding: '12px 16px', background: 'var(--red-light)', color: 'var(--red-text)', borderRadius: 8, marginBottom: 16 }}>{erro}</div>}

          {step === 1 && (
            <form onSubmit={irParaPlanos}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--blue-primary)', borderBottom: '1px solid var(--border-light)', paddingBottom: 8, marginBottom: 16 }}>1. Dados da empresa</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%,240px), 1fr))', gap: 12 }}>
                <div className="form-group"><label>Razão Social *</label><input required value={razaoSocial} onChange={e => setRazaoSocial(e.target.value)} /></div>
                <div className="form-group"><label>Nome Fantasia</label><input value={nomeFantasia} onChange={e => setNomeFantasia(e.target.value)} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%,220px), 1fr))', gap: 12 }}>
                <div className="form-group"><CnpjInput label="CNPJ *" required value={cnpj} onChange={setCnpj} /></div>
                <div className="form-group"><label>E-mail empresarial *</label><input type="email" required value={emailEmpresa} onChange={e => setEmailEmpresa(e.target.value)} /></div>
                <div className="form-group"><label>Telefone / WhatsApp *</label><input required value={telefone} onChange={e => setTelefone(e.target.value)} /></div>
              </div>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--blue-primary)', borderBottom: '1px solid var(--border-light)', paddingBottom: 8, marginTop: 18, marginBottom: 16 }}>2. Administrador da conta</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%,220px), 1fr))', gap: 12 }}>
                <div className="form-group"><label>Nome do responsável *</label><input required value={adminNome} onChange={e => setAdminNome(e.target.value)} /></div>
                <div className="form-group"><label>E-mail do administrador *</label><input type="email" required value={adminEmail} onChange={e => setAdminEmail(e.target.value)} /></div>
                <div className="form-group"><label>Senha *</label><input type="password" required minLength={8} value={adminSenha} onChange={e => setAdminSenha(e.target.value)} /></div>
                <div className="form-group"><label>Confirmar senha *</label><input type="password" required minLength={8} value={confirmarSenha} onChange={e => setConfirmarSenha(e.target.value)} /></div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 12, fontSize: 16, marginTop: 8 }}>Continuar para escolha do plano <ArrowRight size={18} /></button>
            </form>
          )}

          {step === 2 && (
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--blue-primary)', borderBottom: '1px solid var(--border-light)', paddingBottom: 8, marginBottom: 16 }}>3. Escolha do plano (7 dias grátis)</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%,240px), 1fr))', gap: 12, marginBottom: 20 }}>
                {planos.map(p => {
                  const selected = planoId === p.id;
                  const destaque = !!p.destaque || (p.slug || p.nome).toLowerCase() === 'plus';
                  return (
                    <div key={p.id} onClick={() => setPlanoId(p.id)} style={{ border: selected ? '2px solid #2563eb' : '1px solid #e5eaf2', background: selected ? '#eff6ff' : '#fff', borderRadius: 12, padding: 16, cursor: 'pointer', position: 'relative' }}>
                      {destaque && <span style={{ position: 'absolute', top: -10, right: 12, background: '#2563eb', color: '#fff', fontSize: 10, fontWeight: 800, padding: '4px 8px', borderRadius: 999 }}>Melhor custo-benefício</span>}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><span style={{ fontWeight: 800, color: '#0b244f' }}>{p.nome}</span>{selected && <span className="badge badge-blue"><Check size={12} /> Selecionado</span>}</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: '#2563eb', margin: '8px 0' }}>R$ {Number(p.mensalidade || 0).toFixed(2).replace('.', ',')}<span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}>/mês</span></div>
                      <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.8 }}>
                        • {limitLabel(p.maxProdutos, p.produtosIlimitados)} produtos<br />• {limitLabel(p.maxFornecedores, p.fornecedoresIlimitados)} fornecedores<br />• Cotações e comparação de propostas<br />• 7 dias grátis para testar
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="btn btn-secondary" onClick={() => setStep(1)}>Voltar</button>
                <button className="btn btn-primary" onClick={handleSubmit} disabled={loading || !planoId} style={{ flex: 1, padding: 12, fontSize: 16 }}>
                  {loading ? 'Criando conta...' : 'Começar 7 dias grátis'} <ArrowRight size={18} />
                </button>
              </div>
              <p style={{ marginTop: 12, fontSize: 12, color: '#64748b' }}>Sem pagamento antecipado. Ao final do teste, você poderá renovar por Pix sem perder seus dados.</p>
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: '#64748b' }}>Já tem uma conta? <Link to="/login" style={{ color: 'var(--blue-primary)', fontWeight: 600 }}>Entrar</Link></div>
        </div>
      </div>
    </div>
  );
};
