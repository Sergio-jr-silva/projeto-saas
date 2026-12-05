import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { AdminDashboard as IAdminDashboard, Plano, TenantSummary } from '../../types';
import {
  Building2, DollarSign, Users, CheckCircle, XCircle, Search, PlusCircle,
  Store, Trash2, TrendingUp, Wallet, AlertCircle
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<IAdminDashboard | null>(null);
  const [tenants, setTenants] = useState<TenantSummary[]>([]);
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [dash, listTenants, listPlans] = await Promise.all([
        api.get<IAdminDashboard>('/admin/dashboard'),
        api.get<TenantSummary[]>('/admin/tenants'),
        api.get<Plano[]>('/admin/plans'),
      ]);
      setData(dash);
      setTenants(listTenants);
      setPlanos(listPlans);
    } catch (err: any) {
      alert('Erro ao carregar dados administrativos: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleToggleStatus = async (tenant: TenantSummary) => {
    const novoStatus = tenant.status === 'Ativo' ? 'Bloqueado' : 'Ativo';
    if (!confirm(`Deseja alterar o status da empresa "${tenant.nomeFantasia}" para ${novoStatus}?`)) return;
    try {
      await api.put(`/admin/tenants/${tenant.id}/status`, { status: novoStatus });
      loadData();
    } catch (err: any) {
      alert('Erro ao alterar status: ' + err.message);
    }
  };

  const handleExcluirEmpresa = async (tenant: TenantSummary) => {
    const nome = tenant.nomeFantasia || tenant.razaoSocial;
    const confirmacao1 = window.confirm(
      `ATENÇÃO: Deseja realmente excluir permanentemente a empresa "${nome}"?\n\nIsso apagará DEFINITIVAMENTE todos os dados dela (produtos, fornecedores, cotações, pedidos, OS, filiais e usuários).\n\nEsta ação NÃO pode ser desfeita.`
    );
    if (!confirmacao1) return;
    const confirmacao2 = window.prompt(`Para confirmar a exclusão completa, digite o nome da empresa abaixo:\n"${nome}"`);
    if (confirmacao2?.trim().toLowerCase() !== nome.trim().toLowerCase()) {
      alert('Exclusão cancelada. O nome digitado não confere.');
      return;
    }
    try {
      setLoading(true);
      const res: any = await api.delete(`/admin/tenants/${tenant.id}`);
      alert(res?.mensagem || `A empresa "${nome}" foi excluída com sucesso.`);
      await loadData();
    } catch (err: any) {
      alert('Erro ao excluir empresa: ' + (err.message || 'Falha na requisição.'));
    } finally {
      setLoading(false);
    }
  };

  const filteredTenants = tenants.filter((t) =>
    t.razaoSocial.toLowerCase().includes(busca.toLowerCase()) ||
    t.nomeFantasia.toLowerCase().includes(busca.toLowerCase()) ||
    t.cnpj.includes(busca)
  );

  if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Carregando métricas globais do SaaS...</div>;

  const totalEmpresas = data?.totalEmpresas ?? data?.totalTenants ?? 0;
  const empresasAtivas = data?.empresasAtivas ?? data?.tenantsAtivos ?? 0;
  const empresasBloqueadas = data?.empresasBloqueadas ?? data?.tenantsBloqueados ?? 0;
  const fin = data?.financeiro;

  const fmt = (v?: number) => `R$ ${(v ?? 0).toFixed(2).replace('.', ',')}`;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)' }}>Painel Administrativo do SaaS</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Centro de controle da plataforma Nexo Compras: empresas, assinaturas e indicadores financeiros reais.</p>
        </div>
        <button onClick={() => navigate('/admin/empresas/nova')} className="btn btn-primary" style={{ padding: '9px 18px', fontSize: '14px', fontWeight: 700 }}>
          <PlusCircle size={16} /> Cadastrar Nova Empresa
        </button>
      </div>

      <div className="grid-cols-4" style={{ marginBottom: '16px', gap: '16px' }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}><Building2 size={16} color="var(--blue-primary)" />EMPRESAS CADASTRADAS</div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-main)', marginTop: '8px' }}>{totalEmpresas}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>Ativas: <strong>{empresasAtivas}</strong> · Suspensas: {empresasBloqueadas}</div>
        </div>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}><Store size={16} color="var(--blue-primary)" />FILIAIS CADASTRADAS</div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-main)', marginTop: '8px' }}>{data?.totalFiliais ?? 0}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>Lojas e unidades</div>
        </div>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}><Users size={16} color="var(--blue-primary)" />USUÁRIOS CADASTRADOS</div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-main)', marginTop: '8px' }}>{data?.totalUsuarios ?? 0}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>Usuários em todas as empresas</div>
        </div>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}><TrendingUp size={16} color="var(--green)" />MRR / ARR (REAL)</div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--green)', marginTop: '8px' }}>{fmt(fin?.mrr ?? data?.mrrEstimado)}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>ARR: <strong>{fmt(fin?.arr ?? ((fin?.mrr ?? data?.mrrEstimado ?? 0) * 12))}</strong></div>
        </div>
      </div>

      <div className="grid-cols-4" style={{ marginBottom: '16px', gap: '16px' }}>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Teste grátis / Conversão</div>
          <div style={{ fontSize: '14px', marginTop: 8, lineHeight: 1.8 }}>
            <div>Empresas em teste: <strong style={{ color: '#2563eb' }}>{data?.empresasEmTeste ?? 0}</strong></div>
            <div>Testes expirados: <strong style={{ color: '#DC2626' }}>{data?.testesExpirados ?? 0}</strong></div>
            <div>Taxa de conversão: <strong>{Number(data?.taxaConversao ?? 0).toFixed(2).replace('.', ',')}%</strong></div>
          </div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'flex', gap: 6, alignItems: 'center' }}><CheckCircle size={14} color="#059669" />Assinaturas</div>
          <div style={{ fontSize: '14px', marginTop: 8, lineHeight: 1.8 }}>
            <div>Ativas: <strong style={{ color: '#059669' }}>{fin?.assinaturasAtivas ?? empresasAtivas}</strong></div>
            <div>Inadimplentes: <strong style={{ color: '#DC2626' }}>{fin?.assinaturasInadimplentes ?? 0}</strong></div>
            <div>Canceladas: <strong>{fin?.assinaturasCanceladas ?? 0}</strong></div>
          </div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'flex', gap: 6, alignItems: 'center' }}><Wallet size={14} color="var(--blue-primary)" />Recebido (real)</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-main)', marginTop: 6 }}>{fmt(fin?.recebidoLiquido)}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: 4, lineHeight: 1.7 }}>
            Bruto: {fmt(fin?.recebidoBruto)}<br />Taxas: {fmt(fin?.taxasGateway)} · Reembolsos: {fmt(fin?.reembolsos)}
          </div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'flex', gap: 6, alignItems: 'center' }}><DollarSign size={14} color="#D97706" />Cobrado / Pendente</div>
          <div style={{ fontSize: '14px', marginTop: 8, lineHeight: 1.8 }}>
            <div>Pagamentos confirmados: <strong>{fin?.pagamentosConfirmados ?? 0}</strong></div>
            <div>Pendentes: <strong style={{ color: '#D97706' }}>{fin?.pagamentosPendentes ?? 0}</strong></div>
            <div>Valor pendente: <strong>{fmt(fin?.valorPendente)}</strong></div>
          </div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'flex', gap: 6, alignItems: 'center' }}><AlertCircle size={14} color="var(--blue-primary)" />Operação</div>
          <div style={{ fontSize: '14px', marginTop: 8, lineHeight: 1.8 }}>
            <div>Produtos: <strong>{data?.totalProdutos ?? 0}</strong></div>
            <div>Fornecedores: <strong>{data?.totalFornecedores ?? 0}</strong></div>
            <div>Cotações: <strong>{data?.totalCotacoes ?? 0}</strong> · Pedidos: <strong>{data?.totalPedidos ?? 0}</strong> · OS: <strong>{data?.totalOrdensServico ?? 0}</strong></div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ fontSize: '17px', fontWeight: 700 }}>Empresas Clientes Cadastradas</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Cada cliente possui seu Tenant ID e isolamento no banco.</p>
          </div>
          <div style={{ width: '280px', position: 'relative', maxWidth: '100%' }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '11px', color: 'var(--text-muted)' }} />
            <input placeholder="Buscar por razão, fantasia ou CNPJ..." value={busca} onChange={(e) => setBusca(e.target.value)} style={{ paddingLeft: '34px' }} />
          </div>
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr><th>Empresa (Tenant)</th><th>CNPJ</th><th>Plano</th><th>Status</th><th style={{ textAlign: 'right' }}>Ações</th></tr>
            </thead>
            <tbody>
              {filteredTenants.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>Nenhuma empresa encontrada.</td></tr>
              ) : (
                filteredTenants.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{t.nomeFantasia}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t.razaoSocial}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-light)', fontFamily: 'monospace' }}>Tenant ID: {t.id}</div>
                    </td>
                    <td>{t.cnpj.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')}</td>
                    <td><span className="badge badge-blue">{t.planoNome || 'Padrão'}</span></td>
                    <td><span className={`badge ${t.status === 'Ativo' ? 'badge-green' : 'badge-red'}`}>{t.status}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' }}>
                        <button onClick={() => handleToggleStatus(t)} className={`btn ${t.status === 'Ativo' ? 'btn-secondary' : 'btn-green'}`} style={{ padding: '5px 10px', fontSize: '12px' }} title={t.status === 'Ativo' ? 'Bloquear acesso da empresa' : 'Ativar empresa'}>
                          {t.status === 'Ativo' ? <><XCircle size={13} /> Bloquear</> : <><CheckCircle size={13} /> Ativar</>}
                        </button>
                        <button onClick={() => handleExcluirEmpresa(t)} className="btn btn-danger" style={{ padding: '5px 10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }} title="Excluir permanentemente a empresa e todos os dados">
                          <Trash2 size={13} /> Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {(data?.receitaPorPlano?.length ?? 0) > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: '17px', fontWeight: 700, marginBottom: 10 }}>Receita por plano (pagamentos confirmados)</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}><th style={{ padding: 8 }}>Plano</th><th style={{ padding: 8 }}>Pagamentos</th><th style={{ padding: 8 }}>Bruto</th><th style={{ padding: 8 }}>Taxas</th><th style={{ padding: 8 }}>Líquido</th></tr></thead>
              <tbody>
                {data!.receitaPorPlano!.map((r, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: 8, fontWeight: 600 }}>{r.plano}</td>
                    <td style={{ padding: 8 }}>{r.quantidadePagamentos}</td>
                    <td style={{ padding: 8 }}>{fmt(r.valorBruto)}</td>
                    <td style={{ padding: 8 }}>{fmt(r.taxas)}</td>
                    <td style={{ padding: 8, fontWeight: 700 }}>{fmt(r.valorLiquido)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
          <div>
            <h2 style={{ fontSize: '17px', fontWeight: 700, marginBottom: '4px' }}>Planos Comerciais</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Resumo dos planos. O CRUD completo fica em “Preços e Planos”.</p>
          </div>
          <button className="btn btn-secondary" onClick={() => navigate('/admin/precificacao')}>Gerenciar planos</button>
        </div>
        <div className="grid-cols-3">
          {planos.map((p: any) => (
            <div key={p.id} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '16px', backgroundColor: '#FAFAFA' }}>
              <div style={{ fontWeight: 700, fontSize: '16px', color: 'var(--blue-primary)' }}>{p.nome}</div>
              <div style={{ fontSize: '22px', fontWeight: 800, margin: '6px 0', color: 'var(--text-main)' }}>
                R$ {Number(p.mensalidade || 0).toFixed(2).replace('.', ',')}<span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted)' }}>/mês</span>
              </div>
              <ul style={{ fontSize: '13px', color: 'var(--text-muted)', listStyle: 'none', lineHeight: 1.8, padding: 0, margin: 0 }}>
                <li>• {p.maxUsuarios} usuários</li>
                <li>• {p.maxFiliais} filiais</li>
                <li>• {Number(p.maxProdutos || 0).toLocaleString('pt-BR')} produtos</li>
                <li>• {p.maxCotacoesMes} cotações/mês</li>
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
