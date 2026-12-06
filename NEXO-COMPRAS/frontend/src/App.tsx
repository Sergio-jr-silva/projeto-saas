import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AppLayout } from './layouts/AppLayout';
import { api } from './services/api';
import { Login } from './pages/Auth/Login';
import { RegisterTenant } from './pages/Auth/RegisterTenant';
import { AdminDashboard } from './pages/Admin/AdminDashboard';
import { CadastrarEmpresaWizard } from './pages/Admin/CadastrarEmpresaWizard';
import { AdminFiliais } from './pages/Admin/AdminFiliais';
import { AdminUsuarios } from './pages/Admin/AdminUsuarios';
import { AdminPrecificacao } from './pages/Admin/AdminPrecificacao';
import { TenantDashboard } from './pages/Tenant/Dashboard';
import { Produtos } from './pages/Tenant/Produtos';
import { Fornecedores } from './pages/Tenant/Fornecedores';
import { Usuarios } from './pages/Tenant/Usuarios';
import { NovaCotacao } from './pages/Tenant/NovaCotacao';
import { CotacoesEmAndamento } from './pages/Tenant/CotacoesEmAndamento';
import { CotacaoDetalhePage } from './pages/Tenant/CotacaoDetalhe';
import { ComparacaoCotacaoPage } from './pages/Tenant/ComparacaoCotacao';
import { ComparacaoLista } from './pages/Tenant/ComparacaoLista';
import { PortalCotacaoPage } from './pages/Portal/PortalCotacao';
import { PortalServicoCotacaoPage } from './pages/Portal/PortalServicoCotacao';
import { CotacoesServicoLista } from './pages/Tenant/CotacoesServicoLista';
import { NovaCotacaoServico } from './pages/Tenant/NovaCotacaoServico';
import { CotacaoServicoDetalhePage } from './pages/Tenant/CotacaoServicoDetalhe';
import { ComparacaoServicoPage } from './pages/Tenant/ComparacaoServico';
import { OrdensServicoLista } from './pages/Tenant/OrdensServicoLista';
import { Pedidos } from './pages/Tenant/Pedidos';
import { Historico } from './pages/Tenant/Historico';
import { Assinatura } from './pages/Tenant/Assinatura';
import { Relatorios } from './pages/Tenant/Relatorios';
import { Economias } from './pages/Tenant/Economias';
import { Indicadores } from './pages/Tenant/Indicadores';
import { Configuracoes } from './pages/Tenant/Configuracoes';
import { AjudaSuporte } from './pages/Tenant/AjudaSuporte';
import { ImportacaoProdutos } from './pages/Tenant/ImportacaoProdutos';
import { AdminSuporte } from './pages/Admin/AdminSuporte';
import { LandingPage } from './pages/Public/LandingPage';
import { TermosDeUso } from './pages/Public/TermosDeUso';
import { PoliticaPrivacidade } from './pages/Public/PoliticaPrivacidade';
import { Contato } from './pages/Public/Contato';
import { Legal } from './pages/Public/Legal';
import { RenovarAssinatura } from './pages/Tenant/RenovarAssinatura';

const ProtectedRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({
  children,
  adminOnly = false,
}) => {
  const { user, tenant, loading } = useAuth();
  const { slug } = useParams<{ slug?: string }>();

  if (loading) {
    return <div style={{ padding: '60px', textAlign: 'center' }}>Iniciando ambiente seguro Nexo Compras...</div>;
  }

  if (!user) {
    if (slug) {
      return <Login />;
    }
    return <Navigate to="/login" replace />;
  }

  const isMasterAdmin = user.perfil === 'PlatformAdmin' || user.perfil === 'AdministradorGeral';

  if (adminOnly && !isMasterAdmin) {
    const dest = tenant?.slug ? `/${tenant.slug}/dashboard` : '/dashboard';
    return <Navigate to={dest} replace />;
  }

  // Isolamento multi-tenant por URL (/slug): impede que usuário da Empresa A navegue na URL da Empresa B
  if (slug && !isMasterAdmin && tenant?.slug && tenant.slug.toLowerCase() !== slug.toLowerCase()) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-page)', padding: '20px' }}>
        <div className="card" style={{ maxWidth: '460px', textAlign: 'center', padding: '32px 24px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#DC2626', marginBottom: '8px' }}>
            Acesso Não Autorizado (403)
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '20px' }}>
            Sua sessão pertence à empresa <strong>{tenant.nomeFantasia}</strong> (/{tenant.slug}) e não possui permissão para acessar os dados de <strong>/{slug}</strong>.
          </p>
          <a href={`/${tenant.slug}/dashboard`} className="btn btn-primary" style={{ display: 'inline-block', padding: '10px 20px' }}>
            Retornar ao Meu Ambiente (/{tenant.slug})
          </a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

const RootRedirect: React.FC = () => {
  const { user, tenant } = useAuth();
  const [dest, setDest] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!user) return;
    const isAdmin = user.perfil === 'PlatformAdmin' || user.perfil === 'AdministradorGeral';
    if (isAdmin) { setDest('/admin'); return; }

    const fallback = tenant?.slug ? `/${tenant.slug}/dashboard` : '/dashboard';
    const renovar = tenant?.slug ? `/${tenant.slug}/renovar` : '/app/renovar';

    // Verifica status real da assinatura (fonte de verdade) para tratar trial expirado/suspenso/cancelado.
    api.get<any>('/assinaturas/minha').then((a) => {
      const raw = String(a?.status || a?.statusNormalizado || '').toLowerCase();
      const blocked = ['trial_expired', 'expired', 'suspended', 'canceled', 'cancelled', 'past_due', 'inadimplente', 'suspensa', 'cancelada'].some(s => raw.includes(s)) || a?.bloqueado === true;
      setDest(blocked ? renovar : fallback);
    }).catch(() => {
      // Fallback: usa status do tenant se a API falhar
      const s = (tenant?.situacaoFinanceira || '').toLowerCase();
      const blocked = ['trial_expir', 'suspens', 'inadimpl', 'cancel'].some(x => s.includes(x));
      setDest(blocked ? renovar : fallback);
    });
  }, [user, tenant]);

  if (!user) return <Navigate to="/login" replace />;
  if (!dest) return <div style={{ padding: 40, textAlign: 'center' }}>Carregando...</div>;
  return <Navigate to={dest} replace />;
};

const HomeRoute: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Carregando...</div>;
  if (!user) return <LandingPage />;
  return <RootRedirect />;
};

const SlugRootRedirect: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  return <Navigate to={slug ? `/${slug}/dashboard` : '/dashboard'} replace />;
};

const CheckoutRedirect: React.FC = () => {
  const { user, tenant, loading } = useAuth();
  const location = useLocation();
  const search = location.search || '';
  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Carregando...</div>;
  if (!user) return <Navigate to={`/comece-agora${search}`} replace />;
  const dest = tenant?.slug ? `/${tenant.slug}/renovar${search}` : `/app/renovar${search}`;
  return <Navigate to={dest} replace />;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Públicas */}
      <Route path="/login" element={<Login />} />
      <Route path="/recuperar-senha" element={<Login />} />
      <Route path="/cadastro" element={<RegisterTenant />} />
      <Route path="/comece-agora" element={<RegisterTenant />} />
      <Route path="/planos" element={<LandingPage />} />
      <Route path="/termos-de-uso" element={<TermosDeUso />} />
      <Route path="/politica-de-privacidade" element={<PoliticaPrivacidade />} />
      <Route path="/contato" element={<Contato />} />
      <Route path="/legal" element={<Legal />} />
      <Route path="/terms.html" element={<Navigate to="/termos-de-uso" replace />} />
      <Route path="/privacy.html" element={<Navigate to="/politica-de-privacidade" replace />} />
      <Route path="/checkout" element={<CheckoutRedirect />} />
      <Route path="/checkout/retorno" element={<CheckoutRedirect />} />
      <Route path="/:slug/login" element={<Login />} />

      {/* Portal do fornecedor */}
      <Route path="/cotacao/:token" element={<PortalCotacaoPage />} />
      <Route path="/portal-servico/:token" element={<PortalServicoCotacaoPage />} />

      {/* Home: landing pública ou redirecionamento autenticado */}
      <Route path="/" element={<HomeRoute />} />

      {/* Rotas autenticadas (legado + /app) */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/app" element={<RootRedirect />} />
        <Route path="/app/assinatura" element={<Assinatura />} />
        <Route path="/app/renovar" element={<RenovarAssinatura />} />
        <Route path="/app/pagamentos" element={<Assinatura />} />
        <Route path="/renovar" element={<RenovarAssinatura />} />

        {/* Módulo Tenant (Rotas Diretas) */}
        <Route path="dashboard" element={<TenantDashboard />} />
        <Route path="renovar" element={<RenovarAssinatura />} />
        <Route path="pagamentos" element={<Assinatura />} />
        <Route path="produtos" element={<Produtos />} />
        <Route path="produtos/importar" element={<ImportacaoProdutos />} />
        <Route path="fornecedores" element={<Fornecedores />} />
        <Route path="usuarios" element={<Usuarios />} />
        <Route path="assinatura" element={<Assinatura />} />
        <Route path="ajuda" element={<AjudaSuporte />} />
        <Route path="cotacoes" element={<CotacoesEmAndamento />} />
        <Route path="cotacoes/nova" element={<NovaCotacao />} />
        <Route path="cotacoes/:id" element={<CotacaoDetalhePage />} />
        <Route path="cotacoes/:id/comparacao" element={<ComparacaoCotacaoPage />} />
        <Route path="comparacao" element={<ComparacaoLista />} />
        <Route path="servicos" element={<CotacoesServicoLista />} />
        <Route path="servicos/nova" element={<NovaCotacaoServico />} />
        <Route path="servicos/:id" element={<CotacaoServicoDetalhePage />} />
        <Route path="servicos/:id/comparacao" element={<ComparacaoServicoPage />} />
        <Route path="servicos/ordens" element={<OrdensServicoLista />} />
        <Route path="configuracoes" element={<Configuracoes />} />
        <Route path="pedidos" element={<Pedidos />} />
        <Route path="historico" element={<Historico />} />
        <Route path="relatorios" element={<Relatorios />} />
        <Route path="economias" element={<Economias />} />
        <Route path="economia" element={<Economias />} />
        <Route path="indicadores" element={<Indicadores />} />
        <Route path="analise-fornecedores" element={<Indicadores />} />

        {/* Módulo Exclusivo Super Admin SaaS (/admin) */}
        <Route
          path="admin"
          element={
            <ProtectedRoute adminOnly>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/tenants"
          element={
            <ProtectedRoute adminOnly>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/empresas/nova"
          element={
            <ProtectedRoute adminOnly>
              <CadastrarEmpresaWizard />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/filiais"
          element={
            <ProtectedRoute adminOnly>
              <AdminFiliais />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/usuarios"
          element={
            <ProtectedRoute adminOnly>
              <AdminUsuarios />
            </ProtectedRoute>
          }
        />

        <Route
          path="admin/precificacao"
          element={
            <ProtectedRoute adminOnly>
              <AdminPrecificacao />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/plans"
          element={
            <ProtectedRoute adminOnly>
              <AdminPrecificacao />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/suporte"
          element={
            <ProtectedRoute adminOnly>
              <AdminSuporte />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* Rotas Individuais por Empresa via Slug (/:slug e /:slug/*) */}
      <Route
        path="/:slug"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<SlugRootRedirect />} />
        <Route path="dashboard" element={<TenantDashboard />} />
        <Route path="renovar" element={<RenovarAssinatura />} />
        <Route path="pagamentos" element={<Assinatura />} />
        <Route path="produtos" element={<Produtos />} />
        <Route path="produtos/importar" element={<ImportacaoProdutos />} />
        <Route path="fornecedores" element={<Fornecedores />} />
        <Route path="usuarios" element={<Usuarios />} />
        <Route path="assinatura" element={<Assinatura />} />
        <Route path="ajuda" element={<AjudaSuporte />} />
        <Route path="cotacoes" element={<CotacoesEmAndamento />} />
        <Route path="cotacoes/nova" element={<NovaCotacao />} />
        <Route path="cotacoes/:id" element={<CotacaoDetalhePage />} />
        <Route path="cotacoes/:id/comparacao" element={<ComparacaoCotacaoPage />} />
        <Route path="comparacao" element={<ComparacaoLista />} />
        <Route path="servicos" element={<CotacoesServicoLista />} />
        <Route path="servicos/nova" element={<NovaCotacaoServico />} />
        <Route path="servicos/:id" element={<CotacaoServicoDetalhePage />} />
        <Route path="servicos/:id/comparacao" element={<ComparacaoServicoPage />} />
        <Route path="servicos/ordens" element={<OrdensServicoLista />} />
        <Route path="configuracoes" element={<Configuracoes />} />
        <Route path="pedidos" element={<Pedidos />} />
        <Route path="historico" element={<Historico />} />
        <Route path="relatorios" element={<Relatorios />} />
        <Route path="economias" element={<Economias />} />
        <Route path="economia" element={<Economias />} />
        <Route path="indicadores" element={<Indicadores />} />
        <Route path="analise-fornecedores" element={<Indicadores />} />
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
