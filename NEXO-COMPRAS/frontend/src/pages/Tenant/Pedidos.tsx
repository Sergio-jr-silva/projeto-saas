import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { PedidoCompra } from '../../types';
import {
  FileCheck,
  Search,
  Printer,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  CheckCircle2,
  Truck,
  Package,
  AlertCircle,
  XCircle,
  Calendar,
  DollarSign,
  ArrowRight,
  RefreshCw
} from 'lucide-react';

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string; border: string }> = {
  Criado: { label: 'Criado', bg: '#eff6ff', text: '#2563eb', border: '#bfdbfe' },
  Enviado: { label: 'Enviado ao Fornecedor', bg: '#e0e7ff', text: '#4338ca', border: '#c7d2fe' },
  AguardandoConfirmacao: { label: 'Aguardando Confirmação', bg: '#fef3c7', text: '#b45309', border: '#fde68a' },
  Confirmado: { label: 'Confirmado', bg: '#ccfbf1', text: '#0f766e', border: '#99f6e4' },
  EmPreparacao: { label: 'Em Separação', bg: '#f3e8ff', text: '#7e22ce', border: '#e9d5ff' },
  EmTransporte: { label: 'Em Transporte', bg: '#ffedd5', text: '#c2410c', border: '#fed7aa' },
  Recebido: { label: 'Recebido / Entregue', bg: '#dcfce7', text: '#15803d', border: '#bbf7d0' },
  Cancelado: { label: 'Cancelado', bg: '#fee2e2', text: '#b91c1c', border: '#fecaca' }
};

const STATUS_STEPS = [
  'Criado',
  'Enviado',
  'AguardandoConfirmacao',
  'Confirmado',
  'EmPreparacao',
  'EmTransporte',
  'Recebido'
];

export const Pedidos: React.FC = () => {
  const [pedidos, setPedidos] = useState<PedidoCompra[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<string>('todos');
  const [pedidoSelecionado, setPedidoSelecionado] = useState<PedidoCompra | null>(null);
  const [modalDetalhes, setModalDetalhes] = useState(false);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
  const [erroLista, setErroLista] = useState<string | null>(null);
  const [erroDetalhe, setErroDetalhe] = useState<string | null>(null);
  const [ultimoIdDetalhe, setUltimoIdDetalhe] = useState<string | null>(null);
  const [avancandoStatus, setAvancandoStatus] = useState(false);
  const [observacaoStatus, setObservacaoStatus] = useState('');
  const [novoStatusEscolhido, setNovoStatusEscolhido] = useState('');
  const [copiadoPedidoId, setCopiadoPedidoId] = useState<string | null>(null);

  const handleCopiarLinkPedido = (id: string, numero: string) => {
    const baseUrl = api.getBaseUrl();
    const link = `${baseUrl}/pedidos/${id}/pdf`;
    const texto = `Prezado fornecedor, segue o Pedido de Compra Oficial nº ${numero} (Modelo ProSyst):\n${link}\n\nPor favor, confirme o recebimento e o prazo de entrega.`;
    navigator.clipboard.writeText(texto);
    setCopiadoPedidoId(id);
    setTimeout(() => setCopiadoPedidoId(null), 3000);
  };

  const [paginaAtual, setPaginaAtual] = useState(1);
  const ITENS_POR_PAGINA = 10;

  const carregarPedidos = async () => {
    try {
      setLoading(true);
      setErroLista(null);
      const params = new URLSearchParams();
      if (filtroStatus !== 'todos') params.append('status', filtroStatus);
      if (busca) params.append('busca', busca);
      const qs = params.toString();

      const res = await api.get<any>(`/pedidos${qs ? `?${qs}` : ''}`);
      const lista = Array.isArray(res) ? res : (res?.itens || []);
      setPedidos(lista);
    } catch (err: any) {
      console.error('Erro ao carregar pedidos:', err);
      setErroLista(err?.message || 'Não foi possível carregar os pedidos de compra.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPaginaAtual(1);
  }, [filtroStatus, busca]);

  useEffect(() => {
    carregarPedidos();
  }, [filtroStatus]);

  const abrirDetalhes = async (id: string) => {
    try {
      setUltimoIdDetalhe(id);
      setErroDetalhe(null);
      setPedidoSelecionado(null);
      setCarregandoDetalhe(true);
      setModalDetalhes(true);
      const res = await api.get<PedidoCompra>(`/pedidos/${id}`);
      setPedidoSelecionado(res);
      setNovoStatusEscolhido(proximoStatus(res.status));
      setObservacaoStatus('');
    } catch (err: any) {
      console.error('Erro ao carregar detalhe do pedido:', err);
      setErroDetalhe(err?.message || 'Não foi possível carregar os detalhes do pedido.');
    } finally {
      setCarregandoDetalhe(false);
    }
  };

  const proximoStatus = (atual: string) => {
    const idx = STATUS_STEPS.indexOf(atual);
    if (idx >= 0 && idx < STATUS_STEPS.length - 1) {
      return STATUS_STEPS[idx + 1];
    }
    return atual;
  };

  const handleAtualizarStatus = async () => {
    if (!pedidoSelecionado || !novoStatusEscolhido) return;
    try {
      setAvancandoStatus(true);
      await api.put(`/pedidos/${pedidoSelecionado.id}/status`, {
        novoStatus: novoStatusEscolhido,
        descricao: observacaoStatus || undefined
      });
      // Recarrega detalhe e lista
      await abrirDetalhes(pedidoSelecionado.id);
      carregarPedidos();
    } catch (err) {
      alert('Erro ao atualizar status do pedido.');
    } finally {
      setAvancandoStatus(false);
    }
  };

  const handleImprimir = (id: string) => {
    const baseUrl = api.getBaseUrl();
    const url = `${baseUrl}/pedidos/${id}/pdf`;
    window.open(url, '_blank');
  };

  // Métricas
  const totalValor = pedidos.reduce((acc, p) => acc + (p.status !== 'Cancelado' ? p.valorTotal : 0), 0);
  const emAndamento = pedidos.filter(p => !['Recebido', 'Cancelado'].includes(p.status)).length;
  const recebidos = pedidos.filter(p => p.status === 'Recebido').length;

  return (
    <div className="page-container-responsive" style={{ padding: '24px 32px' }}>
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)', margin: '0 0 6px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FileCheck color="var(--blue-primary)" size={28} />
            Pedidos de Compra
          </h1>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '14px' }}>
            Acompanhe pedidos formalizados, gerencie o pipeline de entrega e gere ordens de fornecimento.
          </p>
        </div>
        <button
          onClick={carregarPedidos}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#FFFFFF',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            padding: '9px 16px',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            color: 'var(--text-main)',
            minHeight: '42px'
          }}
        >
          <RefreshCw size={16} />
          Atualizar Lista
        </button>
      </div>

      {/* METRIC CARDS */}
      <div className="kpi-grid-responsive" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: '#FFFFFF', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '16px 20px' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total de Pedidos</div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>{pedidos.length}</div>
        </div>
        <div style={{ background: '#FFFFFF', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '16px 20px' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#2563eb', textTransform: 'uppercase' }}>Em Andamento</div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#2563eb', marginTop: '4px' }}>{emAndamento}</div>
        </div>
        <div style={{ background: '#FFFFFF', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '16px 20px' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#16a34a', textTransform: 'uppercase' }}>Recebidos / Concluídos</div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#16a34a', marginTop: '4px' }}>{recebidos}</div>
        </div>
        <div style={{ background: '#FFFFFF', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '16px 20px' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#1e40af', textTransform: 'uppercase' }}>Volume Total Comprado</div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#1e40af', marginTop: '4px' }}>
            R$ {totalValor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* FILTROS E BUSCA */}
      <div style={{ background: '#FFFFFF', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '16px 20px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 'min(100%, 240px)', position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '10px', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Buscar por número do pedido, fornecedor ou CNPJ..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && carregarPedidos()}
              style={{
                width: '100%',
                padding: '9px 12px 9px 38px',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '14px',
                outline: 'none',
                minHeight: '42px'
              }}
            />
          </div>
          <button
            onClick={carregarPedidos}
            style={{
              backgroundColor: 'var(--blue-primary)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              padding: '9px 18px',
              fontSize: '13.5px',
              fontWeight: 600,
              cursor: 'pointer',
              minHeight: '42px'
            }}
          >
            Buscar
          </button>
        </div>

        {/* BOTOES DE STATUS */}
        <div className="horizontal-tabs-scroll" style={{ display: 'flex', gap: '6px' }}>
          {[
            { id: 'todos', label: 'Todos os Status' },
            { id: 'Criado', label: 'Rascunho / Criado' },
            { id: 'Enviado', label: 'Enviado' },
            { id: 'AguardandoConfirmacao', label: 'Aguardando Aprovação / Confirmação' },
            { id: 'Confirmado', label: 'Aprovado / Confirmado' },
            { id: 'EmPreparacao', label: 'Em Separação' },
            { id: 'EmTransporte', label: 'Em Transporte' },
            { id: 'Recebido', label: 'Concluído / Recebido' },
            { id: 'Cancelado', label: 'Cancelado' }
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFiltroStatus(f.id)}
              className={`btn ${filtroStatus === f.id ? 'btn-primary' : 'btn-secondary'}`}
              style={{ fontSize: '12.5px', padding: '6px 12px', whiteSpace: 'nowrap' }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* LISTAGEM DE PEDIDOS */}
      <div style={{ background: '#FFFFFF', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>Carregando pedidos de compra...</div>
        ) : erroLista ? (
          <div style={{ padding: '48px 24px', textAlign: 'center' }}>
            <AlertCircle size={40} style={{ color: '#dc2626', marginBottom: '12px' }} />
            <div style={{ fontWeight: 700, fontSize: '15px', color: '#991b1b' }}>Erro ao carregar pedidos</div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '6px' }}>{erroLista}</div>
            <button onClick={carregarPedidos} className="btn btn-primary" style={{ marginTop: '14px' }}>Tentar novamente</button>
          </div>
        ) : pedidos.length === 0 ? (
          <div style={{ padding: '60px', textAlign: 'center' }}>
            <FileCheck size={48} style={{ color: '#cbd5e1', marginBottom: '12px' }} />
            <div style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text-main)' }}>Nenhum pedido de compra encontrado</div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Pedidos de compra são gerados automaticamente ao aprovar uma cotação na aba "Comparação de Ofertas".
            </div>
          </div>
        ) : (
          <>
            {/* TABELA DESKTOP */}
            <div className="table-container desktop-table-view">
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '12px 20px', fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Pedido</th>
                    <th style={{ padding: '12px 20px', fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Fornecedor</th>
                    <th style={{ padding: '12px 20px', fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Condição / Prazo</th>
                    <th style={{ padding: '12px 20px', fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>Valor Total</th>
                    <th style={{ padding: '12px 20px', fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Status</th>
                    <th style={{ padding: '12px 20px', fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', textAlign: 'right' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const totalPaginas = Math.max(1, Math.ceil(pedidos.length / ITENS_POR_PAGINA));
                    const indiceInicial = (paginaAtual - 1) * ITENS_POR_PAGINA;
                    const pedidosPaginados = pedidos.slice(indiceInicial, indiceInicial + ITENS_POR_PAGINA);

                    return pedidosPaginados.map((p) => {
                      const st = STATUS_CONFIG[p.status] || { label: p.status, bg: '#f1f5f9', text: '#475569', border: '#cbd5e1' };
                      return (
                        <tr key={p.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                          <td style={{ padding: '14px 20px' }}>
                            <div style={{ fontWeight: 800, color: 'var(--blue-primary)', fontSize: '14px' }}>{p.numero}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                              {new Date(p.dataCriacao).toLocaleDateString('pt-BR')}
                              {p.cotacaoNumero && <span> • Cot. {p.cotacaoNumero}</span>}
                            </div>
                          </td>
                          <td style={{ padding: '14px 20px' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '13.5px' }}>{p.fornecedorNome}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>CNPJ: {p.fornecedorCnpj}</div>
                          </td>
                          <td style={{ padding: '14px 20px' }}>
                            <div style={{ fontSize: '13px', color: 'var(--text-main)' }}>{p.condicaoPagamento}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Prazo: {p.prazoEntregaDias} dias</div>
                          </td>
                          <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                            <div style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: '14px' }}>
                              R$ {p.valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{p.qtdItens} item(ns)</div>
                          </td>
                          <td style={{ padding: '14px 20px' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '4px 10px',
                                borderRadius: '12px',
                                fontSize: '11.5px',
                                fontWeight: 700,
                                backgroundColor: st.bg,
                                color: st.text,
                                border: `1px solid ${st.border}`
                              }}
                            >
                              {st.label}
                            </span>
                          </td>
                          <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                              <button
                                onClick={() => handleCopiarLinkPedido(p.id, p.numero)}
                                title="Copiar link do pedido para enviar ao fornecedor via WhatsApp ou E-mail"
                                style={{
                                  background: copiadoPedidoId === p.id ? '#DCFCE7' : '#FFFFFF',
                                  border: copiadoPedidoId === p.id ? '1px solid #86EFAC' : '1px solid var(--border)',
                                  borderRadius: '6px',
                                  padding: '6px 10px',
                                  cursor: 'pointer',
                                  color: copiadoPedidoId === p.id ? '#166534' : 'var(--blue-primary)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '12px',
                                  fontWeight: 600
                                }}
                              >
                                {copiadoPedidoId === p.id ? '✓ Link Copiado' : '🔗 Link Fornecedor'}
                              </button>
                              <button
                                onClick={() => handleImprimir(p.id)}
                                title="Imprimir Pedido (PDF)"
                                style={{
                                  background: '#FFFFFF',
                                  border: '1px solid var(--border)',
                                  borderRadius: '6px',
                                  padding: '6px 10px',
                                  cursor: 'pointer',
                                  color: '#475569',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '12px',
                                  fontWeight: 600
                                }}
                              >
                                <Printer size={14} />
                                PDF
                              </button>
                              <button
                                onClick={() => abrirDetalhes(p.id)}
                                style={{
                                  backgroundColor: 'var(--blue-primary)',
                                  color: '#FFFFFF',
                                  border: 'none',
                                  borderRadius: '6px',
                                  padding: '6px 12px',
                                  cursor: 'pointer',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                              >
                                Acompanhar
                                <ChevronRight size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>

            {/* CARDS MOBILE PEDIDOS */}
            <div className="mobile-card-view" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {(() => {
                const indiceInicial = (paginaAtual - 1) * ITENS_POR_PAGINA;
                const pedidosPaginados = pedidos.slice(indiceInicial, indiceInicial + ITENS_POR_PAGINA);

                return pedidosPaginados.map((p) => {
                  const st = STATUS_CONFIG[p.status] || { label: p.status, bg: '#f1f5f9', text: '#475569', border: '#cbd5e1' };
                  return (
                    <div
                      key={p.id}
                      style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-md)',
                        padding: '14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        boxShadow: 'var(--shadow-sm)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <span style={{ fontWeight: 800, color: 'var(--blue-primary)', fontSize: '15px' }}>{p.numero}</span>
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: '8px' }}>
                            {new Date(p.dataCriacao).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: '12px',
                            fontSize: '11px',
                            fontWeight: 700,
                            backgroundColor: st.bg,
                            color: st.text,
                            border: `1px solid ${st.border}`
                          }}
                        >
                          {st.label}
                        </span>
                      </div>

                      <div>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-main)' }}>{p.fornecedorNome}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>CNPJ: {p.fornecedorCnpj}</div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '8px 10px', backgroundColor: 'var(--bg-page)', borderRadius: 'var(--radius-sm)', fontSize: '12px' }}>
                        <div>
                          <span style={{ color: 'var(--text-muted)', display: 'block' }}>Condição / Prazo:</span>
                          <strong>{p.condicaoPagamento || '—'} ({p.prazoEntregaDias}d)</strong>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)', display: 'block' }}>Valor Total:</span>
                          <strong style={{ fontSize: '13.5px', color: 'var(--text-main)' }}>
                            R$ {p.valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </strong>
                          <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', display: 'block' }}>{p.qtdItens} item(ns)</span>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '4px' }}>
                        <button
                          onClick={() => handleCopiarLinkPedido(p.id, p.numero)}
                          style={{
                            background: copiadoPedidoId === p.id ? '#DCFCE7' : '#FFFFFF',
                            border: copiadoPedidoId === p.id ? '1px solid #86EFAC' : '1px solid var(--border)',
                            borderRadius: '6px',
                            padding: '8px',
                            cursor: 'pointer',
                            color: copiadoPedidoId === p.id ? '#166534' : 'var(--blue-primary)',
                            fontSize: '12px',
                            fontWeight: 600,
                            minHeight: '42px'
                          }}
                        >
                          {copiadoPedidoId === p.id ? '✓ Link Copiado' : '🔗 Link WhatsApp'}
                        </button>
                        <button
                          onClick={() => abrirDetalhes(p.id)}
                          style={{
                            backgroundColor: 'var(--blue-primary)',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '8px',
                            cursor: 'pointer',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            minHeight: '42px'
                          }}
                        >
                          Acompanhar →
                        </button>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </>
        )}

        {/* PAGINACAO PEDIDOS */}
        {pedidos.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', borderTop: '1px solid var(--border-light)', flexWrap: 'wrap', gap: '12px' }}>
            {(() => {
              const totalPaginas = Math.max(1, Math.ceil(pedidos.length / ITENS_POR_PAGINA));
              const indiceInicial = (paginaAtual - 1) * ITENS_POR_PAGINA;
              return (
                <>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    Mostrando <strong>{indiceInicial + 1}</strong> a <strong>{Math.min(indiceInicial + ITENS_POR_PAGINA, pedidos.length)}</strong> de <strong>{pedidos.length}</strong> pedidos
                  </div>

                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <button
                      onClick={() => setPaginaAtual(1)}
                      disabled={paginaAtual === 1}
                      className="btn btn-secondary"
                      style={{ padding: '6px 10px', fontSize: '12px' }}
                      title="Primeira página"
                    >
                      <ChevronsLeft size={14} />
                    </button>
                    <button
                      onClick={() => setPaginaAtual(prev => Math.max(1, prev - 1))}
                      disabled={paginaAtual === 1}
                      className="btn btn-secondary"
                      style={{ padding: '6px 10px', fontSize: '12px' }}
                      title="Página anterior"
                    >
                      <ChevronLeft size={14} />
                    </button>

                    {Array.from({ length: totalPaginas }, (_, i) => i + 1)
                      .filter(p => p === 1 || p === totalPaginas || Math.abs(p - paginaAtual) <= 2)
                      .map((p, idx, arr) => {
                        const prev = arr[idx - 1];
                        const showEllipsis = prev && p - prev > 1;
                        return (
                          <React.Fragment key={p}>
                            {showEllipsis && <span style={{ padding: '0 4px', color: 'var(--text-muted)' }}>...</span>}
                            <button
                              onClick={() => setPaginaAtual(p)}
                              className={`btn ${paginaAtual === p ? 'btn-primary' : 'btn-secondary'}`}
                              style={{ padding: '6px 12px', fontSize: '12px', fontWeight: paginaAtual === p ? 700 : 500 }}
                            >
                              {p}
                            </button>
                          </React.Fragment>
                        );
                      })}

                    <button
                      onClick={() => setPaginaAtual(prev => Math.min(totalPaginas, prev + 1))}
                      disabled={paginaAtual === totalPaginas}
                      className="btn btn-secondary"
                      style={{ padding: '6px 10px', fontSize: '12px' }}
                      title="Próxima página"
                    >
                      <ChevronRight size={14} />
                    </button>
                    <button
                      onClick={() => setPaginaAtual(totalPaginas)}
                      disabled={paginaAtual === totalPaginas}
                      className="btn btn-secondary"
                      style={{ padding: '6px 10px', fontSize: '12px' }}
                      title="Última página"
                    >
                      <ChevronsRight size={14} />
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* MODAL DE DETALHES E TIMELINE */}
      {modalDetalhes && (
        <div className="modal-overlay">
          <div
            className="modal-content-responsive modal-responsive-card"
            style={{
              maxWidth: '960px',
              padding: '24px'
            }}
          >
            {carregandoDetalhe ? (
              <div style={{ padding: '60px', textAlign: 'center' }}>Carregando dados completos do pedido...</div>
            ) : erroDetalhe || !pedidoSelecionado ? (
              <div style={{ padding: '40px 24px', textAlign: 'center' }}>
                <AlertCircle size={40} style={{ color: '#dc2626', marginBottom: '12px' }} />
                <div style={{ fontWeight: 700, fontSize: '16px', color: '#991b1b' }}>Não foi possível abrir o pedido</div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '6px' }}>{erroDetalhe || 'Os dados do pedido não foram retornados pelo servidor.'}</div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '18px' }}>
                  {ultimoIdDetalhe && (
                    <button onClick={() => abrirDetalhes(ultimoIdDetalhe)} className="btn btn-primary">Tentar novamente</button>
                  )}
                  <button onClick={() => setModalDetalhes(false)} className="btn btn-secondary">Fechar</button>
                </div>
              </div>
            ) : (
              <div>
                {/* TOPO DO MODAL - estrutura em blocos */}
                <div style={{ border: '1px solid var(--border)', borderRadius: '10px', overflow: 'hidden', marginBottom: '20px', background: '#fff' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap', padding: '16px 20px', background: 'var(--bg-page)', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Pedido de Compra</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
                        <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--blue-primary)', margin: 0 }}>{pedidoSelecionado.numero}</h2>
                        <span style={{ padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 700, backgroundColor: STATUS_CONFIG[pedidoSelecionado.status]?.bg || '#f1f5f9', color: STATUS_CONFIG[pedidoSelecionado.status]?.text || '#475569' }}>{STATUS_CONFIG[pedidoSelecionado.status]?.label || pedidoSelecionado.status}</span>
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '6px' }}>Emissão: <strong style={{ color: 'var(--text-main)' }}>{new Date(pedidoSelecionado.dataCriacao).toLocaleDateString('pt-BR')}</strong>{pedidoSelecionado.previsaoEntrega ? <> • Prev. entrega: <strong style={{ color: 'var(--text-main)' }}>{new Date(pedidoSelecionado.previsaoEntrega).toLocaleDateString('pt-BR')}</strong></> : ''}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button onClick={() => handleCopiarLinkPedido(pedidoSelecionado.id, pedidoSelecionado.numero)} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: copiadoPedidoId === pedidoSelecionado.id ? '#dcfce7' : '#ffffff', color: copiadoPedidoId === pedidoSelecionado.id ? '#166534' : 'var(--blue-primary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '8px 12px', fontWeight: 600, fontSize: '12.5px', cursor: 'pointer', minHeight: '40px' }}>{copiadoPedidoId === pedidoSelecionado.id ? '✓ Link Copiado' : 'Copiar Link'}</button>
                      <button onClick={() => handleImprimir(pedidoSelecionado.id)} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#eff6ff', color: 'var(--blue-primary)', border: '1px solid #bfdbfe', borderRadius: '6px', padding: '8px 12px', fontWeight: 600, fontSize: '12.5px', cursor: 'pointer', minHeight: '40px' }}><Printer size={15} /> PDF</button>
                      <button onClick={() => setModalDetalhes(false)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '6px', padding: '8px 14px', fontWeight: 600, fontSize: '12.5px', cursor: 'pointer', color: '#64748b', minHeight: '40px' }}>Fechar</button>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '0' }}>
                    <div style={{ padding: '14px 20px', borderRight: '1px solid var(--border-light)', borderBottom: '1px solid var(--border-light)' }}>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px' }}>Fornecedor / Destinatário</div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-main)' }}>{pedidoSelecionado.fornecedor?.razaoSocial}</div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px' }}>CNPJ: {pedidoSelecionado.fornecedor?.cnpj || '—'}</div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Contato: {pedidoSelecionado.fornecedor?.contato || '—'} {pedidoSelecionado.fornecedor?.email ? `• ${pedidoSelecionado.fornecedor.email}` : ''}</div>
                    </div>
                    <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-light)' }}>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px' }}>Condições Comerciais</div>
                      <div style={{ fontSize: '13px', color: 'var(--text-main)' }}><span style={{ color: 'var(--text-muted)' }}>Pagamento:</span> <strong>{pedidoSelecionado.condicaoPagamento || '—'}</strong></div>
                      <div style={{ fontSize: '13px', color: 'var(--text-main)', marginTop: '4px' }}><span style={{ color: 'var(--text-muted)' }}>Frete:</span> <strong>R$ {Number(pedidoSelecionado.frete || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></div>
                      <div style={{ fontSize: '13px', color: 'var(--text-main)', marginTop: '4px' }}><span style={{ color: 'var(--text-muted)' }}>Aprovado por:</span> <strong>{pedidoSelecionado.aprovadoPorNome || '—'}</strong></div>
                    </div>
                  </div>
                </div>

                {/* PIPELINE DE STATUS (TIMELINE HORIZONTAL) */}
                <div style={{ marginBottom: '24px', background: '#f8fafc', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px 20px', overflowX: 'auto' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '14px' }}>
                    Esteira de Atendimento e Entrega
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', minWidth: '560px' }}>
                    {STATUS_STEPS.map((step, idx) => {
                      const stepIndexAtual = STATUS_STEPS.indexOf(pedidoSelecionado.status);
                      const isCompleted = idx <= stepIndexAtual;
                      const isCurrent = idx === stepIndexAtual;
                      return (
                        <div key={step} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, zIndex: 2 }}>
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              backgroundColor: isCompleted ? (isCurrent ? '#2563eb' : '#16a34a') : '#e2e8f0',
                              color: isCompleted ? '#ffffff' : '#94a3b8',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '13px',
                              fontWeight: 700,
                              boxShadow: isCurrent ? '0 0 0 4px #dbeafe' : 'none'
                            }}
                          >
                            {isCompleted && !isCurrent ? <CheckCircle2 size={16} /> : idx + 1}
                          </div>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: isCurrent ? 700 : 500,
                              color: isCurrent ? '#2563eb' : isCompleted ? '#16a34a' : '#94a3b8',
                              marginTop: '6px',
                              textAlign: 'center'
                            }}
                          >
                            {STATUS_CONFIG[step]?.label.split(' ')[0]}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* PAINEL DE ATUALIZAÇÃO DE STATUS */}
                <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '14px 18px', marginBottom: '20px', display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: '240px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#1e40af', marginBottom: '4px' }}>
                      Atualizar Status do Pedido
                    </div>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <select
                        value={novoStatusEscolhido}
                        onChange={(e) => setNovoStatusEscolhido(e.target.value)}
                        style={{
                          padding: '7px 12px',
                          borderRadius: '6px',
                          border: '1px solid #93c5fd',
                          fontSize: '13px',
                          backgroundColor: '#FFFFFF',
                          outline: 'none',
                          minHeight: '40px'
                        }}
                      >
                        {STATUS_STEPS.map((s) => (
                          <option key={s} value={s}>{STATUS_CONFIG[s]?.label}</option>
                        ))}
                        <option value="Cancelado">Cancelado</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Observação da alteração (opcional)..."
                        value={observacaoStatus}
                        onChange={(e) => setObservacaoStatus(e.target.value)}
                        style={{
                          flex: 1,
                          minWidth: '180px',
                          padding: '7px 12px',
                          borderRadius: '6px',
                          border: '1px solid #93c5fd',
                          fontSize: '13px',
                          outline: 'none',
                          minHeight: '40px'
                        }}
                      />
                    </div>
                  </div>
                  <button
                    onClick={handleAtualizarStatus}
                    disabled={avancandoStatus || novoStatusEscolhido === pedidoSelecionado.status}
                    style={{
                      backgroundColor: '#2563eb',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '9px 18px',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      minHeight: '40px',
                      opacity: novoStatusEscolhido === pedidoSelecionado.status ? 0.5 : 1
                    }}
                  >
                    {avancandoStatus ? 'Salvando...' : 'Confirmar Novo Status'}
                  </button>
                </div>

                                {/* ITENS DO PEDIDO - DANFE-like */}
                <div style={{ marginBottom: '20px', border: '1px solid var(--border)', borderRadius: '10px', overflow: 'hidden', background: '#fff' }}>
                  <div style={{ padding: '12px 16px', background: 'var(--bg-page)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                    <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 800, color: 'var(--text-main)' }}>Itens do Pedido ({pedidoSelecionado.itens?.length || 0})</h4>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Bloco de itens ? valores ? direita</span>
                  </div>
                  <div className="table-container desktop-table-view">
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border)' }}>
                          <th style={{ padding: '10px 12px', textAlign: 'left' }}>Item</th>
                          <th style={{ padding: '10px 12px', textAlign: 'center' }}>UN</th>
                          <th style={{ padding: '10px 12px', textAlign: 'right' }}>Qtd</th>
                          <th style={{ padding: '10px 12px', textAlign: 'right' }}>Vl. Unit</th>
                          <th style={{ padding: '10px 12px', textAlign: 'right' }}>Desc %</th>
                          <th style={{ padding: '10px 12px', textAlign: 'right' }}>Vl. L?q.</th>
                          <th style={{ padding: '10px 12px', textAlign: 'right' }}>ST</th>
                          <th style={{ padding: '10px 12px', textAlign: 'right' }}>Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pedidoSelecionado.itens?.map((i, idx) => (
                          <tr key={i.id} style={{ borderBottom: '1px solid var(--border-light)', background: idx % 2 === 1 ? 'var(--bg-gray-light)' : '#fff' }}>
                            <td style={{ padding: '10px 12px' }}><strong>{i.codigoProduto}</strong> - {i.descricaoProduto}</td>
                            <td style={{ padding: '10px 12px', textAlign: 'center' }}>{i.unidade}</td>
                            <td style={{ padding: '10px 12px', textAlign: 'right' }}>{i.quantidade}</td>
                            <td style={{ padding: '10px 12px', textAlign: 'right' }}>R$ {i.precoUnitario.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                            <td style={{ padding: '10px 12px', textAlign: 'right' }}>{i.descontoPerc.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</td>
                            <td style={{ padding: '10px 12px', textAlign: 'right' }}>R$ {i.precoLiquidoUnit.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                            <td style={{ padding: '10px 12px', textAlign: 'right' }}>R$ {i.icmsStValor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                            <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800, color: 'var(--text-main)' }}>R$ {i.subtotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mobile-card-view" style={{ padding: '12px' }}>
                    {pedidoSelecionado.itens?.map((i) => (
                      <div key={i.id} style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '12px', background: '#fff' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}><strong>{i.codigoProduto}</strong> - {i.descricaoProduto}</div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '10px', fontSize: '13px' }}>
                          <div><span style={{ color: 'var(--text-muted)' }}>Qtd/UN:</span> <strong>{i.quantidade} {i.unidade}</strong></div>
                          <div style={{ textAlign: 'right' }}><span style={{ color: 'var(--text-muted)' }}>Vl. Unit:</span> <strong>R$ {i.precoUnitario.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></div>
                          <div><span style={{ color: 'var(--text-muted)' }}>Desc:</span> <strong>{i.descontoPerc.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}%</strong></div>
                          <div style={{ textAlign: 'right' }}><span style={{ color: 'var(--text-muted)' }}>ST:</span> <strong>R$ {i.icmsStValor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></div>
                          <div style={{ gridColumn: 'span 2', textAlign: 'right', borderTop: '1px solid var(--border-light)', paddingTop: '8px' }}><span style={{ color: 'var(--text-muted)' }}>Subtotal:</span> <strong style={{ fontSize: '15px' }}>R$ {i.subtotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* RESUMO DE VALORES E HIST?RICO DE LOGS */}
                <div className="two-col-responsive" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px' }}>
                  <div style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '14px', background: '#fff' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>Linha do Tempo de Eventos</div>
                    <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
                      {pedidoSelecionado.timeline?.map((ev, i) => (
                        <div key={i} style={{ borderLeft: '2px solid #3b82f6', paddingLeft: '10px', marginBottom: '10px' }}>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{new Date(ev.data).toLocaleString('pt-BR')} ? {ev.usuario}</div>
                          <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-main)' }}>{ev.status}: {ev.descricao}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ background: 'var(--bg-page)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px' }}><span>Subtotal Produtos:</span><strong>R$ {pedidoSelecionado.subtotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px', color: '#16a34a' }}><span>Descontos:</span><span>- R$ {pedidoSelecionado.desconto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px' }}><span>Frete:</span><span>+ R$ {pedidoSelecionado.frete.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px' }}><span>Impostos (ST):</span><span>+ R$ {pedidoSelecionado.impostosTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span></div>
                    <div style={{ borderTop: '2px solid var(--blue-primary)', paddingTop: '10px', marginTop: '10px', display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: 800, color: '#1e3a8a', background: '#fff', marginLeft: '-16px', marginRight: '-16px', marginBottom: '-16px', padding: '12px 16px', borderRadius: '0 0 8px 8px' }}>
                      <span>TOTAL DO PEDIDO:</span>
                      <span>R$ {pedidoSelecionado.valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
