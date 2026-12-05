import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  QrCode,
  CheckCircle2,
  Clock,
  Sparkles,
  FileText,
  RefreshCw,
  XCircle,
  Copy,
} from 'lucide-react';

interface LimitesUso {
  usuariosUsados: number;
  maxUsuarios: number;
  filiaisUsadas: number;
  maxFiliais: number;
  cotacoesMesUsadas: number;
  maxCotacoesMes: number;
  produtosUsados?: number;
  maxProdutos?: number;
}

interface AssinaturaDetalhe {
  id: string;
  planoId: string;
  planoNome: string;
  status: string;
  ciclo: string;
  valor: number;
  dataInicio: string;
  dataFim?: string;
  dataRenovacao?: string;
  formaPagamento: string;
  diasRestantesTeste: number;
  limites: LimitesUso;
  slug?: string;
  faixaComercial?: string;
  moduloContratado?: string;
  moduloDescricao?: string;
  volumeUtilizacao?: string;
  mensalidadeCalculada?: number;
  descontoComercial?: number;
  ajusteManual?: number;
  mensalidadeFinal?: number;
  situacaoFinanceira?: string;
  proximoVencimento?: string;
}

interface Fatura {
  id: string;
  numero: string;
  descricao: string;
  valor: number;
  status: string;
  dataEmissao: string;
  dataVencimento: string;
  dataPagamento?: string;
  metodoPagamento: string;
  pixQrCode: string;
  pixCopiaECola: string;
  urlBoleto: string;
}

export const Assinatura: React.FC = () => {
  const [assinatura, setAssinatura] = useState<AssinaturaDetalhe | null>(null);
  const [faturas, setFaturas] = useState<Fatura[]>([]);
  const [loading, setLoading] = useState(true);
  const [processando, setProcessando] = useState(false);
  const [atualizandoFatura, setAtualizandoFatura] = useState(false);

  const [faturaAberta, setFaturaAberta] = useState<Fatura | null>(null);
  const [copiadoPix, setCopiadoPix] = useState(false);
  const [modalCancelar, setModalCancelar] = useState(false);
  const [motivoCancelamento, setMotivoCancelamento] = useState('');

  const carregarDados = async (silencioso = false) => {
    try {
      if (!silencioso) setLoading(true);
      const [resAssinatura, resFaturas] = await Promise.all([
        api.get<AssinaturaDetalhe>('/assinaturas/minha'),
        api.get<Fatura[]>('/assinaturas/faturas')
      ]);
      setAssinatura(resAssinatura);
      setFaturas(resFaturas);
      if (faturaAberta) {
        const atualizada = (resFaturas || []).find(f => f.id === faturaAberta.id);
        if (atualizada) setFaturaAberta(atualizada);
      }
    } catch (err: any) {
      console.error('Erro ao carregar dados da assinatura:', err);
    } finally {
      if (!silencioso) setLoading(false);
    }
  };

  useEffect(() => { carregarDados(); }, []);

  const handleAtualizarStatus = async () => {
    setAtualizandoFatura(true);
    try {
      await carregarDados(true);
    } finally {
      setAtualizandoFatura(false);
    }
  };

  const handleCancelarAssinatura = async () => {
    if (!motivoCancelamento.trim()) {
      alert('Por favor informe o motivo do cancelamento.');
      return;
    }
    try {
      setProcessando(true);
      await api.post('/assinaturas/cancelar', { motivo: motivoCancelamento });
      alert('Assinatura cancelada com sucesso.');
      setModalCancelar(false);
      await carregarDados();
    } catch (err: any) {
      alert('Erro ao cancelar: ' + (err.response?.data?.erro || err.message));
    } finally {
      setProcessando(false);
    }
  };

  const handleReativar = async () => {
    try {
      setProcessando(true);
      await api.post('/assinaturas/reativar', {});
      alert('Assinatura reativada com sucesso!');
      await carregarDados();
    } catch (err: any) {
      alert('Erro ao reativar: ' + (err.response?.data?.erro || err.message));
    } finally {
      setProcessando(false);
    }
  };

  const copiarPix = (texto: string) => {
    navigator.clipboard.writeText(texto);
    setCopiadoPix(true);
    setTimeout(() => setCopiadoPix(false), 2500);
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
        <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 12px' }} />
        Carregando informações da sua assinatura...
      </div>
    );
  }

  const statusColor: Record<string, string> = {
    Ativa: '#059669',
    Teste: '#2563EB',
    Inadimplente: '#DC2626',
    Suspensa: '#DC2626',
    Cancelada: '#6B7280'
  };

  return (
    <div style={{ padding: '24px 16px', maxWidth: '1200px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <Sparkles size={24} style={{ color: 'var(--blue-primary)' }} />
          <h1 style={{ fontSize: 'clamp(20px, 4vw, 24px)', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
            Assinatura e pagamentos
          </h1>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
          Gerencie o plano da sua empresa, consulte limites de uso e pague suas faturas por Pix.
        </p>
      </div>

      {assinatura && (
        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid var(--border)', borderRadius: '12px', padding: '20px', marginBottom: '32px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ minWidth: 0, flex: '1 1 260px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-main)' }}>
                  Plano Atual: <strong>{assinatura.planoNome}</strong>
                </span>
                <span style={{ backgroundColor: `${statusColor[assinatura.status] || '#2563EB'}15`, color: statusColor[assinatura.status] || '#2563EB', padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 700 }}>
                  {assinatura.status.toUpperCase()}
                </span>
                {assinatura.diasRestantesTeste > 0 && (
                  <span style={{ fontSize: '12px', color: '#D97706', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={13} /> {assinatura.diasRestantesTeste} dias de teste grátis restantes
                  </span>
                )}
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '6px', lineHeight: 1.7 }}>
                Ciclo: <strong>{assinatura.ciclo}</strong> · Valor: <strong>R$ {assinatura.valor.toFixed(2)}/{assinatura.ciclo === 'Anual' ? 'ano' : 'mês'}</strong> · Pagamento: {assinatura.formaPagamento}
                {assinatura.dataRenovacao && <span> · Próxima renovação: <strong>{new Date(assinatura.dataRenovacao).toLocaleDateString('pt-BR')}</strong></span>}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {assinatura.status === 'Cancelada' ? (
                <button onClick={handleReativar} disabled={processando} style={{ backgroundColor: 'var(--blue-primary)', color: '#FFF', border: 'none', borderRadius: '8px', padding: '8px 16px', fontWeight: 600, cursor: 'pointer' }}>
                  Reativar Assinatura
                </button>
              ) : (
                <button onClick={() => setModalCancelar(true)} style={{ backgroundColor: 'transparent', color: '#DC2626', border: '1px solid #FCA5A5', borderRadius: '8px', padding: '8px 14px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                  Cancelar Assinatura
                </button>
              )}
            </div>
          </div>

          {assinatura.limites && (
            <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-light)', paddingTop: '20px' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '14px' }}>Consumo dos Limites do Plano</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                <div style={{ backgroundColor: '#F8FAFC', padding: '14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600, marginBottom: '6px', gap: 8 }}><span>Usuários Cadastrados</span><span>{assinatura.limites.usuariosUsados} / {assinatura.limites.maxUsuarios}</span></div>
                  <div style={{ height: '8px', backgroundColor: '#CBD5E1', borderRadius: '4px', overflow: 'hidden' }}><div style={{ height: '100%', backgroundColor: (assinatura.limites.usuariosUsados / assinatura.limites.maxUsuarios) >= 1 ? '#EF4444' : 'var(--blue-primary)', width: `${Math.min(100, (assinatura.limites.usuariosUsados / Math.max(1, assinatura.limites.maxUsuarios)) * 100)}%` }} /></div>
                </div>
                <div style={{ backgroundColor: '#F8FAFC', padding: '14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600, marginBottom: '6px', gap: 8 }}><span>Filiais Ativas</span><span>{assinatura.limites.filiaisUsadas} / {assinatura.limites.maxFiliais}</span></div>
                  <div style={{ height: '8px', backgroundColor: '#CBD5E1', borderRadius: '4px', overflow: 'hidden' }}><div style={{ height: '100%', backgroundColor: (assinatura.limites.filiaisUsadas / Math.max(1, assinatura.limites.maxFiliais)) >= 1 ? '#EF4444' : '#10B981', width: `${Math.min(100, (assinatura.limites.filiaisUsadas / Math.max(1, assinatura.limites.maxFiliais)) * 100)}%` }} /></div>
                </div>
                <div style={{ backgroundColor: '#F8FAFC', padding: '14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600, marginBottom: '6px', gap: 8 }}><span>Cotações este Mês</span><span>{assinatura.limites.cotacoesMesUsadas} / {assinatura.limites.maxCotacoesMes}</span></div>
                  <div style={{ height: '8px', backgroundColor: '#CBD5E1', borderRadius: '4px', overflow: 'hidden' }}><div style={{ height: '100%', backgroundColor: (assinatura.limites.cotacoesMesUsadas / Math.max(1, assinatura.limites.maxCotacoesMes)) >= 1 ? '#EF4444' : '#8B5CF6', width: `${Math.min(100, (assinatura.limites.cotacoesMesUsadas / Math.max(1, assinatura.limites.maxCotacoesMes)) * 100)}%` }} /></div>
                </div>
                <div style={{ backgroundColor: '#F8FAFC', padding: '14px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600, marginBottom: '6px', gap: 8 }}><span>Produtos Cadastrados</span><span>{(assinatura.limites.produtosUsados ?? 0).toLocaleString('pt-BR')} / {(assinatura.limites.maxProdutos ?? 10000).toLocaleString('pt-BR')}</span></div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Limite conforme o plano contratado.</div>
                </div>
              </div>
            </div>
          )}

          <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-light)', paddingTop: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
            <div style={{ backgroundColor: '#EFF6FF', padding: '16px', borderRadius: '10px', border: '1px solid #BFDBFE' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#1E40AF', marginBottom: '10px', textTransform: 'uppercase' }}>Condição Comercial & Mensalidade Vigente</div>
              <div style={{ fontSize: '13px', lineHeight: 1.8, wordBreak: 'break-word' }}>
                <div>URL Individual: <strong>nexoscompras.com.br/{assinatura.slug || 'empresa'}</strong></div>
                <div>Faixa Comercial: <strong>{assinatura.faixaComercial || 'Essencial'}</strong></div>
                <div>Recursos Contratados: <strong>{assinatura.moduloDescricao || 'Compras e cotações básicas'}</strong></div>
                <div>Volume de Utilização: <strong>{assinatura.volumeUtilizacao || 'Baixo'}</strong></div>
                <div>Situação Financeira: <strong>{assinatura.situacaoFinanceira || 'Regular'}</strong></div>
                <div>Mensalidade Vigente: <strong style={{ fontSize: '16px', color: 'var(--blue-primary)' }}>R$ {(assinatura.mensalidadeFinal ?? assinatura.valor).toFixed(2)}/mês</strong></div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px', flexWrap: 'wrap' }}>
          <FileText size={20} style={{ color: 'var(--text-muted)' }} />
          <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>Histórico Financeiro e Faturas</h2>
        </div>

        {faturas.length === 0 ? (
          <div style={{ backgroundColor: '#FFFFFF', border: '1px solid var(--border)', borderRadius: '12px', padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>Nenhuma fatura emitida até o momento.</div>
        ) : (
          <div style={{ backgroundColor: '#FFFFFF', border: '1px solid var(--border)', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: 640 }}>
              <thead>
                <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '12px 16px' }}>NÚMERO</th>
                  <th style={{ padding: '12px 16px' }}>DESCRIÇÃO</th>
                  <th style={{ padding: '12px 16px' }}>VALOR</th>
                  <th style={{ padding: '12px 16px' }}>VENCIMENTO</th>
                  <th style={{ padding: '12px 16px' }}>STATUS</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>AÇÕES</th>
                </tr>
              </thead>
              <tbody>
                {faturas.map(fat => (
                  <tr key={fat.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>{fat.numero}</td>
                    <td style={{ padding: '12px 16px' }}>{fat.descricao}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 700 }}>R$ {fat.valor.toFixed(2)}</td>
                    <td style={{ padding: '12px 16px' }}>{new Date(fat.dataVencimento).toLocaleDateString('pt-BR')}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ backgroundColor: fat.status === 'Paga' ? '#DCFCE7' : fat.status === 'Vencida' ? '#FEE2E2' : '#FEF3C7', color: fat.status === 'Paga' ? '#166534' : fat.status === 'Vencida' ? '#991B1B' : '#92400E', padding: '3px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 700 }}>
                        {fat.status.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                      <button onClick={() => setFaturaAberta(fat)} style={{ backgroundColor: fat.status === 'Pendente' ? 'var(--blue-primary)' : 'transparent', color: fat.status === 'Pendente' ? '#FFF' : 'var(--text-muted)', border: fat.status === 'Pendente' ? 'none' : '1px solid var(--border)', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>
                        {fat.status === 'Pendente' ? 'Pagar Fatura' : 'Ver Detalhes'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {faturaAberta && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 12 }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', width: '100%', maxWidth: '480px', padding: '20px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)', maxHeight: 'calc(100vh - 24px)', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)', paddingBottom: '12px', gap: 8 }}>
              <div style={{ fontWeight: 800, fontSize: '17px', color: 'var(--text-main)' }}>Fatura {faturaAberta.numero}</div>
              <button onClick={() => setFaturaAberta(null)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><XCircle size={20} color="var(--text-muted)" /></button>
            </div>

            <div style={{ textAlign: 'center', margin: '20px 0' }}>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Valor total</div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-main)' }}>R$ {faturaAberta.valor.toFixed(2)}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>Vencimento em {new Date(faturaAberta.dataVencimento).toLocaleDateString('pt-BR')}</div>
            </div>

            {faturaAberta.status === 'Pendente' && (
              <div>
                <div style={{ textAlign: 'center', marginBottom: '14px' }}>
                  {faturaAberta.pixQrCode ? (
                    <img src={faturaAberta.pixQrCode} alt="QR Code Pix" style={{ width: 'min(180px, 70vw)', height: 'min(180px, 70vw)', margin: '0 auto', border: '1px solid var(--border)', borderRadius: '8px' }} />
                  ) : (
                    <div style={{ width: 180, height: 180, margin: '0 auto', border: '1px solid var(--border)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 12, padding: 8 }}>QR Code indisponível. Use o Pix Copia e Cola.</div>
                  )}
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>Escaneie pelo aplicativo do seu banco</div>
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Pix Copia e Cola</label>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
                    <input readOnly value={faturaAberta.pixCopiaECola || ''} style={{ flex: '1 1 180px', minWidth: 0, padding: '8px', fontSize: '11px', borderRadius: '6px', border: '1px solid var(--border)', backgroundColor: '#F8FAFC' }} />
                    <button onClick={() => copiarPix(faturaAberta.pixCopiaECola)} style={{ backgroundColor: copiadoPix ? '#10B981' : 'var(--blue-primary)', color: '#FFF', border: 'none', borderRadius: '6px', padding: '8px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', whiteSpace: 'nowrap' }}>
                      {copiadoPix ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                      {copiadoPix ? 'Copiado!' : 'Copiar'}
                    </button>
                  </div>
                </div>

                <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 8, padding: 10, fontSize: 12, color: '#92400E', marginBottom: 12 }}>
                  A confirmação do pagamento é automática após o retorno do provedor (webhook). Após pagar, clique em “Atualizar status”.
                </div>

                <button onClick={handleAtualizarStatus} disabled={atualizandoFatura} style={{ width: '100%', backgroundColor: 'var(--blue-primary)', color: '#FFF', border: 'none', padding: '10px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <RefreshCw size={15} className={atualizandoFatura ? 'animate-spin' : ''} />
                  {atualizandoFatura ? 'Atualizando...' : 'Já paguei — atualizar status'}
                </button>
              </div>
            )}

            {faturaAberta.status === 'Paga' && (
              <div style={{ backgroundColor: '#DCFCE7', padding: '16px', borderRadius: '8px', textAlign: 'center', color: '#166534', fontWeight: 600, fontSize: '14px' }}>
                <CheckCircle2 size={24} style={{ margin: '0 auto 6px' }} />
                Esta fatura foi paga com sucesso {faturaAberta.dataPagamento ? `em ${new Date(faturaAberta.dataPagamento).toLocaleDateString('pt-BR')}` : ''}.
              </div>
            )}
          </div>
        </div>
      )}

      {modalCancelar && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 12 }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', width: '100%', maxWidth: '440px', padding: '24px', maxHeight: 'calc(100vh - 24px)', overflowY: 'auto' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#DC2626', margin: '0 0 10px' }}>Confirmar Cancelamento de Assinatura</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '14px' }}>Ao cancelar, você continuará tendo acesso até o fim do período já faturado.</p>
            <textarea placeholder="Descreva o motivo do cancelamento..." rows={3} value={motivoCancelamento} onChange={e => setMotivoCancelamento(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '13px', marginBottom: '16px', boxSizing: 'border-box' }} />
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button onClick={() => setModalCancelar(false)} style={{ flex: '1 1 140px', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: '#FFF', cursor: 'pointer' }}>Voltar</button>
              <button onClick={handleCancelarAssinatura} disabled={processando} style={{ flex: '1 1 140px', padding: '10px', borderRadius: '8px', border: 'none', backgroundColor: '#DC2626', color: '#FFF', fontWeight: 700, cursor: 'pointer' }}>Confirmar Cancelamento</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
