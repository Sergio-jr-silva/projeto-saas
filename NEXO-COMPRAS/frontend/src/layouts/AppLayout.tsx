import React from 'react';
import { NavLink, Outlet, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { ErrorBoundary } from '../components/ErrorBoundary';
import {
  LayoutDashboard,
  Package,
  Users,
  PlusCircle,
  Clock,
  GitCompare,
  FileCheck,
  History,
  BarChart3,
  TrendingDown,
  Building2,
  Database,
  ShieldCheck,
  Settings,
  LogOut,
  ShieldAlert,
  Store,
  CreditCard,
  Wrench,
  Menu,
  X,
  LifeBuoy
} from 'lucide-react';
import { AssistantWidget } from '../components/AssistantWidget';

export const AppLayout: React.FC = () => {
  const { user, tenant, logout } = useAuth();
  const location = useLocation();
  const { slug } = useParams<{ slug?: string }>();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [trialInfo, setTrialInfo] = React.useState<{ status?: string; diasRestantes?: number; diasRestantesTeste?: number } | null>(null);

  // Fecha menu mobile ao trocar de rota
  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const isPlatformAdmin = user?.perfil === 'PlatformAdmin' || user?.perfil === 'AdministradorGeral';
  const activeSlug = !isPlatformAdmin ? (slug || tenant?.slug) : undefined;

  React.useEffect(() => {
    if (isPlatformAdmin) return;
    api.get<any>('/assinaturas/minha').then((a) => setTrialInfo(a)).catch(() => setTrialInfo(null));
  }, [location.pathname, isPlatformAdmin]);

  const resolveNavPath = (to: string) => {
    if (isPlatformAdmin || to.startsWith('/admin')) return to;
    if (activeSlug) {
      const clean = to.startsWith('/') ? to : `/${to}`;
      return `/${activeSlug}${clean}`;
    }
    return to;
  };

  const NavItem = ({ to, icon: Icon, label, end = true }: { to: string; icon: any; label: string; end?: boolean }) => (
    <NavLink
      to={resolveNavPath(to)}
      end={end}
      onClick={() => setMobileMenuOpen(false)}
      className={({ isActive }) =>
        `nav-link ${isActive ? 'active' : ''}`
      }
      style={({ isActive }) => ({
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '10px 12px',
        minHeight: '44px',
        borderRadius: 'var(--radius-sm)',
        fontSize: '13.5px',
        fontWeight: isActive ? 600 : 500,
        color: isActive ? '#FFFFFF' : 'var(--text-main)',
        backgroundColor: isActive ? 'var(--blue-primary)' : 'transparent',
        marginBottom: '2px',
        transition: 'all 0.15s ease'
      })}
    >
      <Icon size={18} style={{ opacity: 0.9 }} />
      <span>{label}</span>
    </NavLink>
  );

  const SectionTitle = ({ title }: { title: string }) => (
    <div style={{
      fontSize: '11px',
      fontWeight: 700,
      color: 'var(--text-muted)',
      textTransform: 'uppercase',
      letterSpacing: '0.6px',
      marginTop: '16px',
      marginBottom: '6px',
      paddingLeft: '8px'
    }}>
      {title}
    </div>
  );

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--bg-page)' }}>
      {/* BACKDROP MOBILE */}
      <div
        className={`sidebar-mobile-backdrop ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* SIDEBAR LATERAL COM SUPORTE A DRAWER MOBILE */}
      <aside
        className={`app-sidebar-drawer ${mobileMenuOpen ? 'open' : ''}`}
        style={{
          width: '260px',
          backgroundColor: '#FFFFFF',
          borderRight: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          position: 'sticky',
          top: 0,
          height: '100vh',
          overflowY: 'auto',
          padding: '16px 12px'
        }}
      >
        {/* LOGO E IDENTIDADE */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 8px 18px', borderBottom: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              backgroundColor: 'var(--blue-primary)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '18px'
            }}>
              N
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '16px', color: 'var(--blue-primary)', lineHeight: 1.1 }}>
                NEXO COMPRAS
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                {isPlatformAdmin ? 'PAINEL SAAS GLOBAL' : 'GESTÃO INTELIGENTE'}
              </div>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            style={{
              display: mobileMenuOpen ? 'flex' : 'none',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: '6px'
            }}
            aria-label="Fechar menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* NAVEGAÇÃO MULTI-SEÇÃO */}
        <nav style={{ flex: 1, paddingTop: '8px' }}>
          {isPlatformAdmin ? (
            /* =======================================================
               AMBIENTE 1: NEXO COMPRAS ADMIN (Exclusivo Super Admin)
               Zero dados ou telas operacionais de clientes
               ======================================================= */
            <>
              <SectionTitle title="ADMINISTRAÇÃO SAAS" />
              <NavItem to="/admin" icon={ShieldAlert} label="Painel Global do SaaS" />
              <NavItem to="/admin/tenants" icon={Building2} label="Empresas Cadastradas" />
              <NavItem to="/admin/empresas/nova" icon={PlusCircle} label="Cadastrar Empresa" />

              <SectionTitle title="ESTRUTURA" />
              <NavItem to="/admin/filiais" icon={Store} label="Filiais Globais" />

              <SectionTitle title="ACESSO & COMERCIAL" />
              <NavItem to="/admin/precificacao" icon={CreditCard} label="Precificação Dinâmica" />
              <NavItem to="/admin/usuarios" icon={Users} label="Usuários de Clientes" />
              <NavItem to="/admin/plans" icon={Database} label="Planos Comerciais" />
              <NavItem to="/admin/suporte" icon={LifeBuoy} label="Gestão de Suporte" />
            </>
          ) : (
            /* =======================================================
               AMBIENTE 2: NEXO COMPRAS CLIENTE (Empresas Clientes)
               Telas operacionais do negócio
               ======================================================= */
            <>
              <SectionTitle title="PRINCIPAL" />
              <NavItem to="/dashboard" icon={LayoutDashboard} label="Dashboard" />
              <NavItem to="/produtos" icon={Package} label="Produtos e Estoque" />
              <NavItem to="/fornecedores" icon={Users} label="Fornecedores" />

              <SectionTitle title="COMPRAS" />
              <NavItem to="/cotacoes/nova" icon={PlusCircle} label="Nova Cotação" />
              <NavItem to="/cotacoes" icon={Clock} label="Cotações em Andamento" />
              <NavItem to="/comparacao" icon={GitCompare} label="Comparação de Ofertas" />
              <NavItem to="/pedidos" icon={FileCheck} label="Pedidos de Compra" />
              <NavItem to="/historico" icon={History} label="Histórico de Compras" />

              <SectionTitle title="SERVIÇOS" />
              <NavItem to="/servicos/nova" icon={PlusCircle} label="Nova Cotação de Serviço" />
              <NavItem to="/servicos" icon={Wrench} label="Cotações de Serviços" />
              <NavItem to="/servicos/ordens" icon={FileCheck} label="Ordens de Serviço" />

              <SectionTitle title="ANÁLISE" />
              <NavItem to="/relatorios" icon={BarChart3} label="Relatórios" />
              <NavItem to="/economias" icon={TrendingDown} label="Economias" />
              <NavItem to="/indicadores" icon={Building2} label="Indicadores" />

              <SectionTitle title="SISTEMA" />
              <NavItem to="/usuarios" icon={ShieldCheck} label="Usuários e Permissões" />
              <NavItem to="/assinatura" icon={CreditCard} label="Assinatura" />
              <NavItem to="/ajuda" icon={LifeBuoy} label="Ajuda e Suporte" />
              <NavItem to="/configuracoes" icon={Settings} label="Configurações" />
            </>
          )}
        </nav>

        {/* FOOTER DA SIDEBAR */}
        <div style={{
          paddingTop: '12px',
          borderTop: '1px solid var(--border-light)',
          fontSize: '12px',
          color: 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '12.5px' }}>
              {tenant ? tenant.nomeFantasia : 'Nexo Cloud'}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {tenant?.planoNome ? `Plano ${tenant.planoNome}` : 'Ambiente Central'}
            </div>
          </div>
          <button
            onClick={logout}
            title="Sair da conta"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: '6px'
            }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* ÁREA PRINCIPAL COM TOPBAR */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* TOPBAR */}
        <header
          className="app-header"
          style={{
            height: '60px',
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 28px',
            position: 'sticky',
            top: 0,
            zIndex: 10
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              className="mobile-nav-toggle"
              onClick={() => setMobileMenuOpen(prev => !prev)}
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            {tenant?.logoUrl && (
              <img
                src={tenant.logoUrl.startsWith('http') ? tenant.logoUrl : `${api.getBaseUrl()}${tenant.logoUrl.startsWith('/') ? '' : '/'}${tenant.logoUrl.replace(/^\/?api\/?/, '')}`}
                alt={tenant.nomeFantasia || 'Logo Empresa'}
                style={{
                  maxHeight: '38px',
                  maxWidth: '130px',
                  objectFit: 'contain',
                  display: 'block'
                }}
                onError={(e) => {
                  // Se falhar o carregamento, não exibir ícone de imagem quebrada
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            )}
            {tenant && (
              <span className="badge badge-blue hide-on-mobile" style={{ fontSize: '12px', padding: '4px 10px' }}>
                <Building2 size={13} style={{ marginRight: '4px' }} />
                {tenant.razaoSocial} ({tenant.cnpj.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5")})
              </span>
            )}
            {tenant?.status === 'Ativo' && (
              <span className="badge badge-green hide-on-mobile">Status: Ativo</span>
            )}
            {isPlatformAdmin && (
              <span className="badge badge-yellow hide-on-mobile">Modo Super Admin</span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
            <div className="hide-on-mobile" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'center', textAlign: 'right' }}>
              <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-main)', lineHeight: 1.2, whiteSpace: 'nowrap' }}>
                {user?.nome || 'Usuário'}
              </span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px', lineHeight: 1.2, whiteSpace: 'nowrap' }}>
                {user?.email}
              </span>
            </div>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: 'var(--blue-light)',
              color: 'var(--blue-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '14px',
              border: '1px solid var(--border)',
              flexShrink: 0
            }}>
              {user?.nome ? user.nome.charAt(0).toUpperCase() : 'U'}
            </div>
          </div>
        </header>

                {/* CONTEÚDO DA PÁGINA */}
        <main className="main-content-area" style={{ flex: 1, padding: '24px 28px', maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
          {!isPlatformAdmin && (trialInfo?.status === 'trialing' || trialInfo?.status === 'Teste') && (() => {
            const dias = Number(trialInfo?.diasRestantes ?? trialInfo?.diasRestantesTeste ?? 0);
            const alerta = dias <= 3;
            return (
              <div style={{ marginBottom: 16, padding: '10px 14px', borderRadius: 10, border: `1px solid ${alerta ? '#fcd34d' : '#bfdbfe'}`, background: alerta ? '#fffbeb' : '#eff6ff', color: alerta ? '#92400e' : '#1e40af', display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>
                  Você está utilizando o período gratuito do Nexo Compras. <strong>{dias} {dias === 1 ? 'dia restante' : 'dias restantes'}</strong>.
                  {alerta ? ' Seu período gratuito está próximo do fim.' : ''}
                </div>
                <a href={activeSlug ? `/${activeSlug}/renovar` : '/app/renovar'} style={{ fontSize: 12, fontWeight: 800, color: alerta ? '#92400e' : '#1d4ed8', textDecoration: 'underline' }}>Contratar agora</a>
              </div>
            );
          })()}
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
      {!isPlatformAdmin && <AssistantWidget />}
    </div>
  );
};

