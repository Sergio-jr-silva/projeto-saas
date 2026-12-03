import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { CotacaoServicoDetalhe as CotacaoServicoDetalheType } from '../../types/service';
import { EnviarCotacaoServicoRequest, EnviarCotacaoServicoResponse } from '../../types/service';
import {
  Wrench,
  ArrowLeft,
  Send,
  GitCompare,
  Printer,
  Copy,
  ExternalLink,
  Check,
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  Sliders,
  Users,
  FileText,
  AlertCircle
} from 'lucide-react';

export const CotacaoServicoDetalhePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [cotacao, setCotacao] = useState<CotacaoServicoDetalheType | null>(null);
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [msgSucesso, setMsgSucesso] = useState<string | null>(null);
  const [msgErro, setMsgErro] = useState<string | null>(null);
  const [linkErro, setLinkErro] = useState<string | null>(null);
  const [fornecedoresDisponiveis, setFornecedoresDisponiveis] = useState<any[]>([]);
  const [fornecedorSelecionado, setFornecedorSelecionado] = useState('');
  const [resultadoEnvio, setResultadoEnvio] = useState<EnviarCotacaoServicoResponse | null>(null);
  const envioLock = useRef(false);

  const carregarDetalhe = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await api.get<CotacaoServicoDetalheType>(`/servicos/${id}`);
      setCotacao(data);
    } catch (err: any) {
      console.error('Erro ao carregar detalhes do serviço:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDetalhe();
    api.get<any>('/fornecedores?size=200').then((res) => setFornecedoresDisponiveis(Array.isArray(res) ? res : (res?.itens || []))).catch(() => setFornecedoresDisponiveis([]));
  }, [id]);

  const vincularFornecedor = async () => {
    if (!id || !fornecedorSelecionado) return;
    setMsgErro(null);
    try {
      await api.post(`/servicos/${id}/fornecedores`, { fornecedorId: fornecedorSelecionado });
      setFornecedorSelecionado('');
      await carregarDetalhe();
    } catch (err: any) { setMsgErro(err.message || 'Não foi possível vincular o fornecedor.'); }
  };

  const handleEnviar = async () => {
    if (!id || envioLock.current) return;
    setMsgErro(null);
    setMsgSucesso(null);
    setLinkErro(null);
    setResultadoEnvio(null);
    if (!cotacao?.titulo?.trim() || !cotacao?.atividades?.length) { setMsgErro('Informe o t?tulo e adicione ao menos uma atividade antes de enviar.'); return; }
    if (!cotacao.dataLimiteResposta || Number.isNaN(Date.parse(cotacao.dataLimiteResposta)) || new Date(cotacao.dataLimiteResposta) <= new Date()) { setMsgErro('Defina um prazo de resposta v?lido, futuro, antes do envio.'); return; }
    if (!cotacao?.fornecedores?.length) { setMsgErro('Selecione e vincule ao menos um fornecedor antes do envio.'); return; }
    const semContato = cotacao.fornecedores.filter((f) => {
      const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email?.trim() || '');
      const telefoneValido = (f.telefone || '').replace(/\D/g, '').length >= 10;
      const whatsappValido = (f.whatsapp || '').replace(/\D/g, '').length >= 10;
      return !emailValido && !telefoneValido && !whatsappValido;
    });
    if (semContato.length) setMsgErro(`Contato v?lido n?o encontrado para: ${semContato.map((f) => f.razaoSocial).join(', ')}. O envio tentar? os fornecedores selecionados; confira o resultado por fornecedor retornado pela API.`);
    envioLock.current = true;
    setEnviando(true);
    try {
      const payload: EnviarCotacaoServicoRequest = { fornecedoresIds: cotacao.fornecedores.map((f) => f.fornecedorId) };
      const resposta = await api.post<EnviarCotacaoServicoResponse>(`/servicos/${id}/enviar`, payload);
      setResultadoEnvio(resposta);
      const falhas = resposta.falhas ?? resposta.fornecedores?.filter((r) => r.status === 'Falha').length ?? 0;
      const ok = resposta.enviados ?? resposta.fornecedores?.filter((r) => r.status !== 'Falha').length ?? 0;
      setMsgSucesso(resposta.mensagem || (falhas > 0 ? `Acesso preparado com pend?ncias: ${ok} preparado(s), ${falhas} com falha.` : 'Acesso ao portal preparado. Use os links retornados pela API.'));
      await carregarDetalhe();
    } catch (err: any) {
      setMsgErro(err.response?.data?.erro || err.message || 'Erro ao solicitar a gera??o do acesso ao portal. Nenhum link foi confirmado pela API.');
    } finally {
      envioLock.current = false;
      setEnviando(false);
    }
  };

  const obterUrlPortal = (item: { urlAcesso?: string; linkAcesso?: string }) => item.urlAcesso || item.linkAcesso || '';

  const urlPortalInseguraEmProducao = (link: string) => {
    try {
      const url = new URL(link);
      const hostLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
      return !hostLocal && url.protocol !== 'https:';
    } catch {
      return true;
    }
  };

  const copiarLink = async (link: string, tokenId: string) => {
    setLinkErro(null);
    if (!link || urlPortalInseguraEmProducao(link)) {
      setLinkErro('A API retornou um link inválido ou sem HTTPS para produção. Solicite a correção do domínio seguro antes de compartilhar.');
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      setCopiedToken(tokenId);
      setTimeout(() => setCopiedToken(null), 2500);
    } catch {
      setLinkErro('Não foi possível copiar o link. Verifique a permissão da área de transferência do navegador.');
    }
  };

  const compartilharWhatsApp = (link: string) => {
    if (!link || urlPortalInseguraEmProducao(link)) {
      setLinkErro('A API retornou um link inválido ou HTTP em produção. O compartilhamento foi bloqueado até a correção do HTTPS.');
      return;
    }
    const shareUrl = `https://wa.me/?text=${encodeURIComponent(`Acesse a cotação de serviço: ${link}`)}`;
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
  };

  const abrirPdf = () => {
    if (!id) return;
    const baseUrl = api.getBaseUrl();
    window.open(`${baseUrl}/servicos/${id}/pdf`, '_blank');
  };

  if (loading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>
        Carregando detalhes da cotação de serviço...
      </div>
    );
  }

  if (!cotacao) {
    return (
      <div style={{ padding: '60px', textAlign: 'center' }}>
        <h3>Cotação de serviço não encontrada</h3>
        <button onClick={() => navigate('/servicos')} className="btn btn-secondary" style={{ marginTop: '16px' }}>
          Voltar para Cotações de Serviços
        </button>
      </div>
    );
  }

  const propostasRecebidas = cotacao.fornecedores.filter((f) => f.temProposta);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* HEADER & ACTIONS */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={() => navigate('/servicos')}
            className="btn btn-secondary"
            style={{ padding: '8px 12px' }}
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--blue-primary)' }}>
                {cotacao.numero}
              </span>
              <span className="badge badge-blue">{cotacao.categoria}</span>
              <span className="badge badge-yellow">Prioridade {cotacao.prioridade}</span>
              <span className="badge badge-green">Status: {cotacao.status}</span>
            </div>
            <h1 style={{ fontSize: '22px', fontWeight: 800, margin: '4px 0 0 0', color: 'var(--text-main)' }}>
              {cotacao.titulo}
            </h1>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={abrirPdf}
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Printer size={16} />
            Imprimir PDF (ProSyst)
          </button>

          {(cotacao.status === 'Rascunho' || cotacao.status === 'AguardandoPropostas') && (
            <button
              onClick={handleEnviar}
              disabled={enviando}
              className="btn btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Send size={16} />
              {enviando ? 'Enviando solicitação...' : 'Enviar para fornecedor'}
            </button>
          )}

          <button
            onClick={() => navigate(`/servicos/${cotacao.id}/comparacao`)}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#059669' }}
          >
            <GitCompare size={16} />
            Comparar Propostas ({propostasRecebidas.length})
          </button>
        </div>
      </div>

      {msgSucesso && (
        <div style={{ backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', padding: '12px 16px', borderRadius: '8px', color: '#065f46', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Check size={18} />
          <span>{msgSucesso}</span>
        </div>
      )}
      {msgErro && <div role="alert" style={{ background:'#fff7ed', border:'1px solid #fdba74', padding:12, borderRadius:8, color:'#9a3412' }}><AlertCircle size={16} style={{ verticalAlign:'middle', marginRight:8 }} />{msgErro}</div>}
      {linkErro && <div role="alert" style={{ background:'#fff7ed', border:'1px solid #fdba74', padding:12, borderRadius:8, color:'#9a3412' }}><AlertCircle size={16} style={{ verticalAlign:'middle', marginRight:8 }} />{linkErro}</div>}
      {resultadoEnvio?.fornecedores && (
        <div className="card" style={{ padding: 18 }}>
          <h3 style={{ marginTop: 0 }}>Resultado por fornecedor</h3>
          <p style={{ color: 'var(--text-muted)' }}>{resultadoEnvio.mensagem}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {resultadoEnvio.fornecedores.map((r) => {
              const link = obterUrlPortal(r);
              const inseguro = !!link && urlPortalInseguraEmProducao(link);
              return (
                <div key={r.fornecedorId} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <div><strong>{r.fornecedor || r.fornecedorId}</strong>: {r.status}{r.motivo ? ` ? ${r.motivo}` : ''}</div>
                  {link ? (
                    <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <code style={{ fontSize: 12, background: '#f1f5f9', padding: '4px 6px', borderRadius: 4, wordBreak: 'break-all' }}>{link}</code>
                      <button className="btn btn-secondary" type="button" onClick={() => copiarLink(link, r.fornecedorId)}>Copiar link</button>
                      <button className="btn btn-secondary" type="button" disabled={inseguro} onClick={() => compartilharWhatsApp(link)}>Compartilhar via WhatsApp</button>
                      <button className="btn btn-secondary" type="button" disabled={inseguro} aria-label="Abrir portal" onClick={() => window.open(link, '_blank', 'noopener,noreferrer')}>Abrir portal</button>
                      {inseguro && <span role="alert" style={{ color: '#b91c1c' }}>A API retornou link HTTP/inv?lido; bloqueado em produ??o at? corre??o para HTTPS.</span>}
                    </div>
                  ) : (
                    <div style={{ marginTop: 6, color: 'var(--text-muted)', fontSize: 13 }}>Nenhum link de acesso foi retornado pela API para este fornecedor.</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* METRICAS DA COTAÇÃO */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
            Prazo Limite Resposta
          </div>
          <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
            {new Date(cotacao.dataLimiteResposta).toLocaleDateString('pt-BR')}
          </div>
        </div>
        <div className="card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
            Prazo de Execução
          </div>
          <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
            {cotacao.prazoEstimadoDias} dias corridos
          </div>
        </div>
        <div className="card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
            Valor Total Estimado
          </div>
          <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--blue-primary)', marginTop: '4px' }}>
            R$ {cotacao.totalEstimado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="card" style={{ padding: '16px 20px' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
            Propostas Enviadas
          </div>
          <div style={{ fontSize: '16px', fontWeight: 800, color: propostasRecebidas.length > 0 ? '#16a34a' : 'var(--text-muted)', marginTop: '4px' }}>
            {propostasRecebidas.length} de {cotacao.fornecedores.length} convidados
          </div>
        </div>
      </div>

      {/* DETALHES DO ESCOPO & LOCAL */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '20px' }}>
        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={18} color="var(--blue-primary)" />
            Memorial Descritivo e Justificativa
          </h3>

          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Motivação da Necessidade:
            </div>
            <div style={{ fontSize: '14px', color: 'var(--text-main)', marginTop: '4px', lineHeight: 1.5 }}>
              {cotacao.necessidadeMotivacao || 'Não informada.'}
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Descrição Detalhada do Escopo:
            </div>
            <div style={{ fontSize: '14px', color: 'var(--text-main)', marginTop: '4px', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
              {cotacao.descricaoDetalhada || 'Não informada.'}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '16px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>OBJETIVO:</div>
              <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px' }}>
                {cotacao.objetivoEsperado || '-'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>ENTREGÁVEL / RESULTADO:</div>
              <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px' }}>
                {cotacao.resultadoEsperado || '-'}
              </div>
            </div>
          </div>
        </div>

        {/* LOCAL E CONDIÇÕES */}
        <div className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={18} color="var(--blue-primary)" />
            Local & Requisitos
          </h3>

          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>ENDEREÇO DE ATENDIMENTO:</div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px' }}>
              {cotacao.atendimentoPresencial ? (
                <>
                  {cotacao.endereco}, {cotacao.numeroLocal} {cotacao.complemento}
                  <br />
                  {cotacao.bairro} - {cotacao.cidade}/{cotacao.uf}
                  <br />
                  CEP: {cotacao.cep} (Ref: {cotacao.pontoReferencia || '-'})
                </>
              ) : (
                'Atendimento Remoto / Online'
              )}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>HORÁRIO PERMITIDO:</div>
            <div style={{ fontSize: '13px', color: 'var(--text-main)', marginTop: '2px' }}>
              {cotacao.horarioPermitido}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>GARANTIA EXIGIDA:</div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px' }}>
              {cotacao.garantiaEsperadaMeses} meses
            </div>
          </div>

          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>CERTIFICAÇÕES DA EQUIPE:</div>
            <div style={{ fontSize: '13px', color: 'var(--text-main)', marginTop: '2px' }}>
              {cotacao.certificacoesExigidas || 'Nenhuma exigência prévia'}
            </div>
          </div>

          <div style={{ paddingTop: '10px', borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>PESOS DO SCORE:</div>
            <div style={{ fontSize: '12px', color: 'var(--text-main)', marginTop: '4px' }}>
              Preço: <strong>{cotacao.pesoPreco}%</strong> • Prazo: <strong>{cotacao.pesoPrazo}%</strong>
              <br />
              Técnico: <strong>{cotacao.pesoTecnico}%</strong> • Condições: <strong>{cotacao.pesoCondicoes}%</strong>
            </div>
          </div>
        </div>
      </div>

      {/* ETAPAS / ATIVIDADES CADASTRADAS */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: '#f8fafc' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={16} color="var(--blue-primary)" />
            Atividades e Marcos de Entrega ({cotacao.atividades.length})
          </h3>
        </div>

        <div className="table-container desktop-table-view">
          <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', width: '60px' }}>#</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)' }}>ETAPA / ATIVIDADE</th>
                <th style={{ padding: '10px 16px', textAlign: 'center', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', width: '90px' }}>UNIDADE</th>
                <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', width: '90px' }}>QTD</th>
                <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', width: '130px' }}>VALOR ESTIMADO</th>
                <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', width: '130px' }}>SUBTOTAL</th>
              </tr>
            </thead>
            <tbody>
              {cotacao.atividades.map((at) => (
                <tr key={at.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: 'var(--text-muted)' }}>{at.ordem}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-main)' }}>{at.etapa ? `[${at.etapa}] ` : ''}{at.nome}</div>
                    {at.descricao && <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{at.descricao}</div>}
                    {at.requisitosTecnicos && <div style={{ fontSize: '11px', color: '#0284c7', marginTop: '2px' }}>Requisitos: {at.requisitosTecnicos}</div>}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center', fontSize: '13px' }}><span className="badge badge-gray">{at.unidadeMedicao}</span></td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: '13px', fontWeight: 600 }}>{at.quantidade}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: '13px' }}>R$ {(at.valorEstimadoUnitario || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: '13.5px', fontWeight: 700, color: 'var(--blue-primary)' }}>R$ {(at.subtotal || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mobile-card-view" style={{ padding: '12px' }}>
          {cotacao.atividades.map((at) => (
            <div key={at.id} style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '14px', background: '#fff' }}>
              <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>#{at.ordem} {at.etapa ? `[${at.etapa}] ` : ''}{at.nome}</div>
              {at.descricao && <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>{at.descricao}</div>}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '10px', fontSize: '13px' }}>
                <div><span style={{ color: 'var(--text-muted)' }}>Unidade:</span> <strong>{at.unidadeMedicao}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Qtd:</span> <strong>{at.quantidade}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Estimado:</span> <strong>R$ {(at.valorEstimadoUnitario || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Subtotal:</span> <strong style={{ color: 'var(--blue-primary)' }}>R$ {(at.subtotal || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FORNECEDORES CONVIDADOS & LINKS PÚBLICOS */}
      <div className="card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Users size={18} color="var(--blue-primary)" />
              Fornecedores Convidados e Links de Acesso Seguro
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
              Cada fornecedor possui um link exclusivo com token criptografado para submeter sua proposta sem enxergar concorrentes.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {cotacao.status === 'Rascunho' && <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}><select aria-label="Selecionar fornecedor" value={fornecedorSelecionado} onChange={e=>setFornecedorSelecionado(e.target.value)}><option value="">Selecionar fornecedor cadastrado</option>{fornecedoresDisponiveis.filter(f=>!cotacao.fornecedores.some(c=>c.fornecedorId===f.id)).map(f=><option key={f.id} value={f.id}>{f.nomeFantasia || f.razaoSocial} — {f.email || f.telefone || 'sem contato'}</option>)}</select><button className="btn btn-secondary" disabled={!fornecedorSelecionado} onClick={vincularFornecedor}>Vincular fornecedor</button></div>}
            {cotacao.fornecedores.map((f) => {
            const copiado = copiedToken === f.id;
              const linkPortal = obterUrlPortal(f);
              const linkInseguro = !!linkPortal && urlPortalInseguraEmProducao(linkPortal);
            return (
              <div
                key={f.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  padding: '14px 18px',
                  backgroundColor: f.temProposta ? '#f0fdf4' : '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-main)' }}>
                      {f.razaoSocial}
                    </span>
                    <span className="badge badge-gray">{f.status}</span>
                    {f.temProposta && <span className="badge badge-green">Proposta Enviada</span>}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    CNPJ: {f.cnpj} • Contato: {f.telefone} • {f.email}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {f.temProposta && (
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Valor Cotado:</div>
                      <div style={{ fontSize: '15px', fontWeight: 800, color: '#16a34a' }}>
                        R$ {(f.valorTotalProposta || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  )}

                  {linkPortal ? (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => copiarLink(linkPortal, f.id)}
                        className="btn btn-secondary"
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
                      >
                        {copiado ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
                        {copiado ? 'Copiado!' : 'Copiar Link do Portal'}
                      </button>
                      {!linkInseguro && <button
                        onClick={() => window.open(linkPortal, '_blank', 'noopener,noreferrer')}
                        className="btn btn-secondary"
                        aria-label="Abrir portal do fornecedor"
                        title="Abrir portal usando a URL retornada pela API"
                        style={{ padding: '8px' }}
                      >
                        <ExternalLink size={15} />
                      </button>}
                      {!linkInseguro && <button onClick={() => compartilharWhatsApp(linkPortal)} className="btn btn-secondary">WhatsApp</button>}
                      {linkInseguro && <span role="alert" style={{ color:'#b91c1c', maxWidth:260 }}>A API retornou URL HTTP/inválida; abrir e compartilhar estão bloqueados em produção.</span>}
                    </div>
                  ) : (
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                      Clique em "Enviar para Fornecedores" para ativar os links.
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

