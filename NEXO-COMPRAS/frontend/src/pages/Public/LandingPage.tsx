import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { CheckCircle2, ArrowRight, BarChart3, Users, Package, FileText, TrendingDown, Clock, ShieldCheck, Mail, ChevronDown, ChevronUp, Upload } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { trackEvent } from '../../utils/tracking';

const PLAN_STORAGE_KEY = 'nexo_selected_plan';

type Plano = {
  id: string; slug?: string; nome: string; descricao?: string; mensalidade: number;
  maxProdutos?: number; maxFornecedores?: number; produtosIlimitados?: boolean; fornecedoresIlimitados?: boolean;
  destaque?: boolean; diasTesteGratis?: number;
};

const PLANOS_FALLBACK: Plano[] = [
  { id: 'basico', slug: 'basico', nome: 'Básico', descricao: 'Ideal para pequenas empresas que estão começando a organizar suas compras.', mensalidade: 35, maxProdutos: 100, maxFornecedores: 100, destaque: false },
  { id: 'intermediario', slug: 'intermediario', nome: 'Intermediário', descricao: 'Ideal para empresas que precisam de maior capacidade de organização.', mensalidade: 45, maxProdutos: 1000, maxFornecedores: 1000, destaque: false },
  { id: 'plus', slug: 'plus', nome: 'Plus', descricao: 'Ideal para empresas que precisam de liberdade para expandir suas operações.', mensalidade: 50, maxProdutos: 0, maxFornecedores: 0, produtosIlimitados: true, fornecedoresIlimitados: true, destaque: true },
];

const FAQS = [
  { q: 'O que é o Nexo Compras?', a: 'O Nexo Compras é uma plataforma SaaS de gestão de compras empresariais. Você centraliza fornecedores, compara propostas, organiza pedidos e acompanha suas compras em um único lugar.' },
  { q: 'Como funciona o período gratuito?', a: 'Ao criar sua conta e escolher um plano, você usa o Nexo Compras gratuitamente por 7 dias, com os limites do plano selecionado. Não é necessário pagamento antecipado.' },
  { q: 'Preciso cadastrar um cartão para testar?', a: 'Não. O teste grátis de 7 dias começa sem cadastro de cartão e sem pagamento antecipado.' },
  { q: 'Como funciona o pagamento?', a: 'A contratação e a renovação são feitas por Pix. Você gera uma cobrança, paga pelo QR Code ou Pix Copia e Cola e o acesso é liberado automaticamente após a confirmação do pagamento.' },
  { q: 'Posso cancelar minha assinatura?', a: 'Sim. Você pode solicitar o cancelamento pela área Minha assinatura. O acesso segue as regras do período contratado.' },
  { q: 'O que acontece quando terminam os 7 dias?', a: 'Se não houver pagamento confirmado, o acesso operacional é bloqueado e você é direcionado para a tela de renovação. Seus dados permanecem preservados.' },
  { q: 'Meus dados são perdidos quando o teste termina?', a: 'Não. Produtos, fornecedores, cotações, pedidos e histórico são preservados. O bloqueio é de uso, não de exclusão de dados.' },
  { q: 'Como posso renovar minha assinatura?', a: 'Acesse a tela de renovação, escolha um plano e gere o pagamento Pix. Após a confirmação, o acesso é liberado automaticamente.' },
];

const limitLabel = (n?: number, unlimited?: boolean) => (unlimited || n === 0 ? 'Ilimitado' : (n ?? 0).toLocaleString('pt-BR'));

export const LandingPage: React.FC = () => {
  const { user, tenant, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [planos, setPlanos] = useState<Plano[]>(PLANOS_FALLBACK);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);
  const isPlanosRoute = location.pathname === '/planos';

  useEffect(() => {
    if (loading) return;
    if (!user) return;
    // Em /planos, usuario autenticado NAO e expulso automaticamente: pode ver os planos e escolher renovacao.
    if (isPlanosRoute) return;
    const status = (tenant?.situacaoFinanceira || '').toLowerCase();
    // Se backend sinalizar bloqueio pelo tenant, manda para renovacao; caso contrario dashboard
    if (status.includes('trial_expir') || status.includes('suspens') || status.includes('inadimpl')) {
      navigate(tenant?.slug ? `/${tenant.slug}/renovar` : '/app/renovar', { replace: true });
    } else {
      const isAdmin = user.perfil === 'PlatformAdmin' || user.perfil === 'AdministradorGeral';
      navigate(isAdmin ? '/admin' : (tenant?.slug ? `/${tenant.slug}/dashboard` : '/dashboard'), { replace: true });
    }
  }, [user, tenant, loading, navigate, isPlanosRoute]);

  const planHref = (p: Plano) => {
    const slug = (p.slug || p.nome).toLowerCase();
    // Autenticado com empresa -> renovacao; autenticado sem empresa -> completar cadastro; visitante -> cadastro.
    if (user && tenant) return tenant.slug ? `/${tenant.slug}/renovar?plano=${encodeURIComponent(slug)}` : `/app/renovar?plano=${encodeURIComponent(slug)}`;
    return `/comece-agora?plano=${encodeURIComponent(slug)}`;
  };

  const onPlanClick = (p: Plano) => {
    const slug = (p.slug || p.nome).toLowerCase();
    try { sessionStorage.setItem(PLAN_STORAGE_KEY, slug); } catch {}
    trackEvent('plan_select_click', { plan_slug: slug });
  };

  useEffect(() => {
    trackEvent('landing_page_view', { route: location.pathname });
  }, [location.pathname]);

  useEffect(() => {
    api.get<Plano[]>('/planos/publicos').then((res) => {
      if (Array.isArray(res) && res.length > 0) setPlanos(res);
    }).catch(() => {});
  }, []);

  const scrollTo = (id: string) => {
    if (id === 'planos') trackEvent('plan_interest_click', { source: 'landing_scroll' });
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div style={{ fontFamily: 'Inter, system-ui, -apple-system, sans-serif', color: '#0f172a', background: '#fff' }}>
      <style>{`
        .lp-container{max-width:1180px;margin:0 auto;padding:0 20px;}
        .lp-hero{background:linear-gradient(180deg,#0b2a5b 0%,#123d7a 55%,#1a4f96 100%);color:#fff;position:relative;overflow:hidden;}
        .lp-hero-inner{padding-top:56px;padding-bottom:104px;position:relative;z-index:2;}
        .lp-hero-wave{position:absolute;left:0;right:0;bottom:-1px;height:56px;background:radial-gradient(120% 120% at 20% 100%, #dbeafe 0%, #eff6ff 45%, #ffffff 72%);border-top-left-radius:100% 100%;border-top-right-radius:100% 100%;pointer-events:none;z-index:1;}
        .lp-hero-trust{display:flex;gap:12px 18px;flex-wrap:wrap;font-size:13px;color:#bfdbfe;line-height:1.5;position:relative;z-index:2;}
        .lp-pill{border-radius:999px;padding:12px 22px;font-weight:700;font-size:14px;display:inline-flex;align-items:center;gap:8px;cursor:pointer;text-decoration:none;border:none;}
        .lp-pill-primary{background:#2563eb;color:#fff;box-shadow:0 8px 20px rgba(37,99,235,.28);}
        .lp-pill-light{background:#fff;color:#0f2f63;}
        .lp-pill-outline{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.5);}
        .lp-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px;align-items:center;}
        .lp-grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;}
        .lp-grid-4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;}
        .lp-card{background:#fff;border:1px solid #e5eaf2;border-radius:16px;padding:22px;box-shadow:0 4px 14px rgba(15,23,42,.04);}
        .lp-muted{color:#64748b;}
        .lp-section{padding:72px 0;}
        .lp-section-alt{padding:72px 0;background:#f8fbff;}
        .lp-h2{font-size:clamp(26px,4vw,38px);font-weight:800;line-height:1.15;color:#0b244f;margin:0 0 12px;}
        .lp-sub{font-size:16px;color:#64748b;max-width:720px;line-height:1.7;}
        @media (max-width: 960px){.lp-grid-2,.lp-grid-3,.lp-grid-4{grid-template-columns:1fr;}.lp-hero-mock{margin-top:20px;}.lp-hero-inner{padding-top:44px;padding-bottom:92px;}}
        @media (max-width: 640px){.lp-header-inner{flex-wrap:wrap;}.lp-nav{display:none;}.lp-section,.lp-section-alt{padding:52px 0;}.lp-hero-inner{padding-top:36px;padding-bottom:84px;}.lp-hero-wave{height:40px;}}
      `}</style>

      {/* Cabeçalho */}
      <header style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(255,255,255,.96)', borderBottom: '1px solid #e8eef6', backdropFilter: 'blur(8px)' }}>
        <div className="lp-container lp-header-inner" style={{ minHeight: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingTop: 10, paddingBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 18 }}>N</div>
            <span style={{ fontWeight: 800, fontSize: 18, color: '#0b244f' }}>NEXO <span style={{ color: '#2563eb' }}>COMPRAS</span></span>
          </div>
          <nav className="lp-nav" style={{ display: 'flex', gap: 22, alignItems: 'center', color: '#475569', fontSize: 14, fontWeight: 500, flexWrap: 'wrap' }}>
            <button onClick={() => scrollTo('funcionalidades')} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}>Funcionalidades</button>
            <button onClick={() => scrollTo('como-funciona')} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}>Como funciona</button>
            <button onClick={() => scrollTo('planos')} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}>Planos</button>
            <button onClick={() => scrollTo('faq')} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}>Perguntas frequentes</button>
          </nav>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <Link to="/login" style={{ color: '#0b244f', fontWeight: 700, textDecoration: 'none', fontSize: 14, padding: '10px 8px' }}>Entrar</Link>
            <Link to="/comece-agora" className="lp-pill lp-pill-primary">Começar agora <ArrowRight size={16} /></Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="lp-hero">
        <div className="lp-container lp-grid-2 lp-hero-inner">
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.2)', padding: '8px 14px', borderRadius: 999, fontSize: 13, marginBottom: 18 }}>
              <ShieldCheck size={15} /> 7 dias grátis para testar · sem cartão
            </div>
            <h1 style={{ fontSize: 'clamp(32px,5vw,52px)', lineHeight: 1.1, fontWeight: 800, margin: '0 0 18px', maxWidth: 680 }}>
              Menos tempo fazendo cotações, <span style={{ color: '#93c5fd' }}>mais economia</span> nas suas compras!
            </h1>
            <p style={{ fontSize: 18, lineHeight: 1.75, color: '#dbeafe', maxWidth: 620, marginBottom: 28 }}>
              Centralize fornecedores, compare propostas, organize pedidos e acompanhe suas compras em uma única plataforma.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 22 }}>
              <Link to="/comece-agora" className="lp-pill lp-pill-light">Começar gratuitamente <ArrowRight size={16} /></Link>
              <button onClick={() => scrollTo('funcionalidades')} className="lp-pill lp-pill-outline">Conhecer a plataforma</button>
            </div>
            <div className="lp-hero-trust">
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><CheckCircle2 size={15} color="#34d399" style={{ flexShrink: 0 }} /> Dados preservados</span>
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><CheckCircle2 size={15} color="#34d399" style={{ flexShrink: 0 }} /> Pagamento Pix seguro</span>
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><CheckCircle2 size={15} color="#34d399" style={{ flexShrink: 0 }} /> Suporte por e-mail</span>
            </div>
          </div>
          <div className="lp-hero-mock">
            <div style={{ background: '#f8fafc', borderRadius: 18, padding: 10, boxShadow: '0 25px 60px rgba(0,0,0,.28)', border: '1px solid rgba(255,255,255,.25)' }}>
              <div style={{ background: '#0f172a', borderRadius: 12, padding: 8 }}>
                <div style={{ background: '#fff', borderRadius: 8, padding: 16, minHeight: 320 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <div style={{ fontWeight: 800, color: '#0b244f' }}>Dashboard de Compras</div>
                    <div style={{ fontSize: 11, background: '#dcfce7', color: '#166534', padding: '4px 10px', borderRadius: 999, fontWeight: 700 }}>Economia ativa</div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 10, marginBottom: 14 }}>
                    {[['Cotações', '12', '#2563eb'], ['Fornecedores', '48', '#0f766e'], ['Produtos', '320', '#7c3aed'], ['Pedidos', '9', '#ea580c']].map(([l, v, c]) => (
                      <div key={l as string} style={{ background: '#f8fafc', border: '1px solid #e5eaf2', borderRadius: 10, padding: 12 }}>
                        <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>{l}</div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: c as string }}>{v}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 10 }}>
                    <div style={{ border: '1px solid #e5eaf2', borderRadius: 10, padding: 12 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#0b244f', marginBottom: 8 }}>Comparativo de propostas</div>
                      {[['Fornecedor A', 82, '#93c5fd'], ['Fornecedor B (melhor)', 64, '#22c55e'], ['Fornecedor C', 91, '#cbd5e1']].map(([n, w, c]) => (
                        <div key={n as string} style={{ marginBottom: 8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#475569', marginBottom: 3 }}><span>{n}</span><span>{n === 'Fornecedor B (melhor)' ? 'Menor custo' : ''}</span></div>
                          <div style={{ height: 8, background: '#e5e7eb', borderRadius: 99 }}><div style={{ width: `${w}%`, height: '100%', background: c as string, borderRadius: 99 }} /></div>
                        </div>
                      ))}
                    </div>
                    <div style={{ border: '1px solid #e5eaf2', borderRadius: 10, padding: 12, textAlign: 'center' }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#0b244f', marginBottom: 10 }}>Economia gerada</div>
                      <div style={{ width: 110, height: 110, borderRadius: '50%', margin: '0 auto', background: 'conic-gradient(#22c55e 0 72%, #dbeafe 72% 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div style={{ width: 72, height: 72, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#166534', fontSize: 18 }}>18%</div>
                      </div>
                      <div style={{ fontSize: 11, color: '#64748b', marginTop: 8 }}>nas cotações</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="lp-hero-wave" />
      </section>

      {/* Como funciona */}
      <section id="como-funciona" className="lp-section">
        <div className="lp-container">
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <h2 className="lp-h2">Como funciona</h2>
            <p className="lp-sub" style={{ margin: '0 auto' }}>Uma jornada simples para começar a comprar com mais controle.</p>
          </div>
          <div className="lp-grid-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
            {[
              ['1', 'Crie sua conta empresarial', 'Cadastre sua empresa e o responsável pelo acesso.'],
              ['2', 'Escolha seu plano', 'Selecione Básico, Intermediário ou Plus conforme sua necessidade.'],
              ['3', 'Aproveite 7 dias grátis', 'Use a plataforma sem pagamento antecipado.'],
              ['4', 'Utilize a plataforma', 'Cadastre produtos/fornecedores, cote e compare propostas.'],
              ['5', 'Continue com assinatura', 'Após o teste, renove por Pix e mantenha seus dados.'],
            ].map(([n, t, d]) => (
              <div key={n as string} className="lp-card" style={{ textAlign: 'center' }}>
                <div style={{ width: 38, height: 38, borderRadius: 999, background: '#2563eb', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, marginBottom: 12 }}>{n}</div>
                <div style={{ fontWeight: 700, color: '#0b244f', marginBottom: 6 }}>{t}</div>
                <div style={{ fontSize: 13, color: '#64748b', lineHeight: 1.65 }}>{d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Funcionalidades */}
      <section id="funcionalidades" className="lp-section-alt">
        <div className="lp-container">
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <h2 className="lp-h2">Funcionalidades para o dia a dia de compras</h2>
            <p className="lp-sub" style={{ margin: '0 auto' }}>Recursos reais do Nexo Compras para organizar, comparar e decidir melhor.</p>
          </div>
          <div className="lp-grid-4">
            {[
              [FileText, 'Cotações de compras', 'Crie e acompanhe cotações com fornecedores.'],
              [BarChart3, 'Comparação de fornecedores', 'Compare propostas e identifique a melhor opção.'],
              [Users, 'Gestão de fornecedores', 'Cadastre e gerencie sua base de fornecedores.'],
              [Package, 'Gestão de produtos', 'Organize produtos e informações para compra.'],
              [FileText, 'Pedidos de compra', 'Gere e acompanhe pedidos com mais controle.'],
              [TrendingDown, 'Controle de economia', 'Acompanhe a economia gerada nas negociações.'],
              [Clock, 'Histórico de compras', 'Consulte compras anteriores quando precisar.'],
              [BarChart3, 'Relatórios gerenciais', 'Tenha visão gerencial do processo de compras.'],
            ].map(([Icon, t, d]) => {
              const I = Icon as any;
              return (
                <div key={t as string} className="lp-card">
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}><I size={22} /></div>
                  <div style={{ fontWeight: 700, color: '#0b244f', marginBottom: 6 }}>{t as string}</div>
                  <div style={{ fontSize: 13, color: '#64748b', lineHeight: 1.65 }}>{d as string}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Planos */}
      <section id="planos" className="lp-section">
        <div className="lp-container">
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <h2 className="lp-h2">Planos simples e transparentes</h2>
            <p className="lp-sub" style={{ margin: '0 auto' }}>Comece com 7 dias grátis. Escolha o plano ideal para o tamanho da sua operação.</p>
          </div>
          <div className="lp-grid-3" style={{ alignItems: 'stretch' }}>
            {planos.map((p) => {
              const destaque = !!p.destaque || (p.slug || '').toLowerCase() === 'plus' || p.nome.toLowerCase() === 'plus';
              const produtos = limitLabel(p.maxProdutos, p.produtosIlimitados);
              const fornecedores = limitLabel(p.maxFornecedores, p.fornecedoresIlimitados);
              return (
                <div key={p.id} className="lp-card" style={{ position: 'relative', border: destaque ? '2px solid #2563eb' : '1px solid #e5eaf2', boxShadow: destaque ? '0 14px 34px rgba(37,99,235,.14)' : '0 4px 14px rgba(15,23,42,.04)', paddingTop: destaque ? 30 : 22 }}>
                  {destaque && <div style={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)', background: '#2563eb', color: '#fff', padding: '6px 14px', borderRadius: 999, fontSize: 12, fontWeight: 800, whiteSpace: 'nowrap' }}>Melhor custo-benefício</div>}
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '.04em' }}>{p.nome}</div>
                  <div style={{ margin: '10px 0 6px' }}><span style={{ fontSize: 40, fontWeight: 800, color: '#0b244f' }}>R$ {Number(p.mensalidade).toFixed(2).replace('.', ',')}</span><span style={{ color: '#64748b' }}>/mês</span></div>
                  <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.7, minHeight: 44 }}>{p.descricao || 'Plano para gestão de compras no Nexo Compras.'}</p>
                  <div style={{ margin: '16px 0', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: '#334155' }}>
                    <div style={{ display: 'flex', gap: 8 }}><CheckCircle2 size={16} color="#16a34a" /> Cotações de compras</div>
                    <div style={{ display: 'flex', gap: 8 }}><CheckCircle2 size={16} color="#16a34a" /> Cadastro de produtos</div>
                    <div style={{ display: 'flex', gap: 8 }}><CheckCircle2 size={16} color="#16a34a" /> Cadastro de fornecedores</div>
                    <div style={{ display: 'flex', gap: 8 }}><CheckCircle2 size={16} color="#16a34a" /> <strong>{produtos}</strong>&nbsp;produtos</div>
                    <div style={{ display: 'flex', gap: 8 }}><CheckCircle2 size={16} color="#16a34a" /> <strong>{fornecedores}</strong>&nbsp;fornecedores</div>
                    <div style={{ display: 'flex', gap: 8 }}><CheckCircle2 size={16} color="#16a34a" /> 7 dias grátis para testar</div>
                  </div>
                  <Link to={planHref(p)} onClick={() => onPlanClick(p)} className="lp-pill lp-pill-primary" style={{ width: '100%', justifyContent: 'center', boxSizing: 'border-box' }}>Começar 7 dias grátis</Link>
                </div>
              );
            })}
          </div>
          <p style={{ textAlign: 'center', marginTop: 18, fontSize: 13, color: '#64748b' }}>Sem cartão para iniciar o teste. Pagamento por Pix somente quando decidir continuar.</p>
        </div>
      </section>

      {/* Faixa Excel */}
      <section className="lp-section-alt" style={{ paddingTop: 28, paddingBottom: 28 }}>
        <div className="lp-container">
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 16, padding: 28, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: '#16a34a', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 20 }}>X</div>
            <div>
              <h3 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: '#14532d' }}>Importe seus produtos com facilidade!</h3>
              <p style={{ margin: '6px 0 0', color: '#166534' }}>Cadastre seu catálogo por planilha Excel/CSV e comece a cotar mais rápido.</p>
            </div>
          </div>
          <Link to="/comece-agora" className="lp-pill" style={{ background: '#16a34a', color: '#fff' }}><Upload size={16} /> Começar e importar produtos</Link>
        </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="lp-section-alt">
        <div className="lp-container" style={{ maxWidth: 920 }}>
          <div style={{ textAlign: 'center', marginBottom: 34 }}>
            <h2 className="lp-h2">Perguntas frequentes</h2>
            <p className="lp-sub" style={{ margin: '0 auto' }}>Respostas diretas sobre teste grátis, planos, pagamento Pix e renovação.</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {FAQS.map((f, i) => (
              <div key={f.q} className="lp-card" style={{ padding: 0, overflow: 'hidden' }}>
                <button onClick={() => setFaqOpen(faqOpen === i ? null : i)} style={{ width: '100%', textAlign: 'left', padding: '18px 20px', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'center', fontSize: 16, fontWeight: 700, color: '#0b244f' }}>
                  <span>{f.q}</span>
                  {faqOpen === i ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
                {faqOpen === i && <div style={{ padding: '0 20px 18px', color: '#475569', lineHeight: 1.75, fontSize: 14 }}>{f.a}</div>}
              </div>
            ))}
          </div>
          <p style={{ marginTop: 18, fontSize: 13, color: '#64748b', textAlign: 'center' }}>Suporte oficial exclusivamente por e-mail: <a href="mailto:nexoscomprasoficial@gmail.com" style={{ color: '#2563eb', fontWeight: 700 }}>nexoscomprasoficial@gmail.com</a></p>
        </div>
      </section>

      {/* CTA final */}
      <section style={{ padding: '64px 0', background: 'linear-gradient(135deg,#0b244f 0%,#123d7a 100%)', color: '#fff' }}>
        <div className="lp-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 'clamp(28px,4vw,40px)', fontWeight: 800, lineHeight: 1.2 }}>Sua próxima compra pode ser mais inteligente.</h2>
            <p style={{ margin: '10px 0 0', color: '#bfdbfe', fontSize: 16 }}>Crie sua conta, use 7 dias grátis e contrate por Pix quando quiser continuar.</p>
          </div>
          <Link to="/comece-agora" className="lp-pill lp-pill-light">Começar 7 dias grátis <ArrowRight size={16} /></Link>
        </div>
      </section>

      {/* Rodapé */}
      <footer style={{ padding: '36px 0', background: '#fff', borderTop: '1px solid #e5eaf2' }}>
        <div className="lp-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24, alignItems: 'start' }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 18, color: '#0b244f', marginBottom: 8 }}>NEXO <span style={{ color: '#2563eb' }}>COMPRAS</span></div>
            <p style={{ margin: 0, color: '#64748b', fontSize: 14, lineHeight: 1.7 }}>Gestão de compras empresariais em uma plataforma SaaS simples e profissional.</p>
          </div>
          <div>
            <div style={{ fontWeight: 700, color: '#0b244f', marginBottom: 10 }}>Navegação</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14 }}>
              <button onClick={() => scrollTo('funcionalidades')} style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#64748b', cursor: 'pointer' }}>Funcionalidades</button>
              <button onClick={() => scrollTo('planos')} style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#64748b', cursor: 'pointer' }}>Planos</button>
              <Link to="/login" style={{ color: '#64748b', textDecoration: 'none' }}>Entrar</Link>
              <Link to="/comece-agora" style={{ color: '#64748b', textDecoration: 'none' }}>Começar agora</Link>
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 800, color: '#0b244f', marginBottom: 10 }}>Legal e contato</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14, color: '#64748b' }}>
              <Link to="/legal" style={{ color: '#64748b', textDecoration: 'none' }}>Legal</Link>
              <Link to="/contato" style={{ color: '#64748b', textDecoration: 'none' }}>Contato</Link>
              <Link to="/termos-de-uso" style={{ color: '#64748b', textDecoration: 'none' }}>Termos de Uso</Link>
              <Link to="/politica-de-privacidade" style={{ color: '#64748b', textDecoration: 'none' }}>Política de Privacidade</Link>
              <a href="mailto:nexoscomprasoficial@gmail.com" style={{ color: '#64748b', textDecoration: 'none', display: 'flex', gap: 6, alignItems: 'center' }}><Mail size={14} /> nexoscomprasoficial@gmail.com</a>
            </div>
          </div>
        </div>
        <div className="lp-container" style={{ marginTop: 24, paddingTop: 18, borderTop: '1px solid #e5eaf2', fontSize: 13, color: '#94a3b8', display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <span>© {new Date().getFullYear()} Nexo Compras. Todos os direitos reservados.</span>
          <span>nexoscompras.com.br</span>
        </div>
      </footer>
    </div>
  );
};
