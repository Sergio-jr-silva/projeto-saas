import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { ArrowLeft, Save, Wrench, Plus, Trash2, AlertCircle, CheckCircle2 } from 'lucide-react';

interface FornecedorOpcao { id: string; razaoSocial: string; nomeFantasia: string; cnpj: string; cidade: string; uf: string; }
interface FilialOpcao { id: string; codigo: string; nome: string; cidade?: string; uf?: string; }
interface NovaAtividade { ordem: number; etapa: string; nome: string; descricao: string; quantidade: number; unidadeMedicao: string; localExecucao: string; requisitosTecnicos: string; resultadoEsperado: string; valorEstimadoUnitario: number; }

const STEPS = ['Identificação', 'Dados do serviço', 'Descrição e escopo', 'Fornecedores participantes', 'Prazos', 'Condições comerciais', 'Revisão', 'Envio'];

export const NovaCotacaoServico: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(0);

  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState('ManutencaoPredial');
  const [prioridade, setPrioridade] = useState('Media');
  const [filialId, setFilialId] = useState<string>('');
  const [responsavelNome, setResponsavelNome] = useState(user?.nome || '');
  const [dataLimiteResposta, setDataLimiteResposta] = useState(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);
  const [dataDesejadaInicio, setDataDesejadaInicio] = useState(new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]);
  const [prazoEstimadoDias, setPrazoEstimadoDias] = useState<number>(30);
  const [necessidadeMotivacao, setNecessidadeMotivacao] = useState('');
  const [descricaoDetalhada, setDescricaoDetalhada] = useState('');
  const [objetivoEsperado, setObjetivoEsperado] = useState('');
  const [resultadoEsperado, setResultadoEsperado] = useState('');

  const [atendimentoPresencial, setAtendimentoPresencial] = useState(true);
  const [cep, setCep] = useState('');
  const [endereco, setEndereco] = useState('');
  const [numeroLocal, setNumeroLocal] = useState('');
  const [complemento, setComplemento] = useState('');
  const [bairro, setBairro] = useState('');
  const [cidade, setCidade] = useState('');
  const [uf, setUf] = useState('');
  const [pontoReferencia, setPontoReferencia] = useState('');
  const [horarioPermitido, setHorarioPermitido] = useState('Horário comercial padrão (08h às 18h)');

  const [materiaisInclusosExigidos, setMateriaisInclusosExigidos] = useState('');
  const [equipamentosExigidos, setEquipamentosExigidos] = useState('');
  const [garantiaEsperadaMeses, setGarantiaEsperadaMeses] = useState<number>(12);
  const [condicoesEspeciais, setCondicoesEspeciais] = useState('');
  const [certificacoesExigidas, setCertificacoesExigidas] = useState('');

  const [pesoPreco, setPesoPreco] = useState<number>(50);
  const [pesoPrazo, setPesoPrazo] = useState<number>(20);
  const [pesoTecnico, setPesoTecnico] = useState<number>(20);
  const [pesoCondicoes, setPesoCondicoes] = useState<number>(10);

  const [atividades, setAtividades] = useState<NovaAtividade[]>([{ ordem: 1, etapa: 'Fase 1', nome: 'Inspeção e Levantamento Técnico', descricao: 'Visita técnica in loco, diagnóstico e alinhamento do escopo', quantidade: 1, unidadeMedicao: 'SV', localExecucao: 'Área da intervenção', requisitosTecnicos: 'Profissional qualificado com registro técnico', resultadoEsperado: 'Relatório diagnóstico e plano de execução aprovado', valorEstimadoUnitario: 1500 }]);

  const [fornecedoresDisponiveis, setFornecedoresDisponiveis] = useState<FornecedorOpcao[]>([]);
  const [fornecedoresSelecionados, setFornecedoresSelecionados] = useState<string[]>([]);
  const [filiaisDisponiveis, setFiliaisDisponiveis] = useState<FilialOpcao[]>([]);

  const [loadingInicial, setLoadingInicial] = useState(true);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    const carregarDados = async () => {
      try {
        setLoadingInicial(true);
        const respForn = await api.get<any>('/fornecedores').catch(() => null);
        if (ativo) {
          const listaForn = Array.isArray(respForn) ? respForn : Array.isArray(respForn?.itens) ? respForn.itens : Array.isArray(respForn?.fornecedores) ? respForn.fornecedores : [];
          setFornecedoresDisponiveis(listaForn);
        }
        const respFiliais = await api.get<any>('/filiais').catch(() => null);
        if (ativo) {
          const listaFiliais = Array.isArray(respFiliais) ? respFiliais : Array.isArray(respFiliais?.itens) ? respFiliais.itens : [];
          setFiliaisDisponiveis(listaFiliais);
          if (listaFiliais.length > 0 && !filialId) setFilialId(listaFiliais[0].id);
        }
      } catch (e) { console.warn('Aviso ao carregar dados iniciais:', e); }
      finally { if (ativo) setLoadingInicial(false); }
    };
    carregarDados();
    return () => { ativo = false; };
  }, []);

  const somaPesos = Number(pesoPreco) + Number(pesoPrazo) + Number(pesoTecnico) + Number(pesoCondicoes);
  const totalEstimado = atividades.reduce((acc, at) => acc + (Number(at.quantidade) || 0) * (Number(at.valorEstimadoUnitario) || 0), 0);

  const adicionarAtividade = () => {
    const novaOrdem = atividades.length + 1;
    setAtividades([...atividades, { ordem: novaOrdem, etapa: `Fase ${novaOrdem}`, nome: '', descricao: '', quantidade: 1, unidadeMedicao: 'SV', localExecucao: '', requisitosTecnicos: '', resultadoEsperado: '', valorEstimadoUnitario: 0 }]);
  };
  const removerAtividade = (index: number) => {
    if (atividades.length <= 1) return;
    setAtividades(atividades.filter((_, idx) => idx !== index).map((at, idx) => ({ ...at, ordem: idx + 1 })));
  };
  const atualizarAtividade = (index: number, campo: keyof NovaAtividade, valor: any) => {
    const copia = [...atividades]; copia[index] = { ...copia[index], [campo]: valor }; setAtividades(copia);
  };
  const toggleFornecedor = (id: string) => setFornecedoresSelecionados((prev) => prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]);

  const validarEtapa = (s: number): string | null => {
    if (s === 0) {
      if (!titulo.trim()) return 'Informe o título da cotação.';
      if (!dataLimiteResposta) return 'Informe a data limite para resposta.';
    }
    if (s === 2) {
      if (!necessidadeMotivacao.trim() || !descricaoDetalhada.trim() || !objetivoEsperado.trim() || !resultadoEsperado.trim()) return 'Preencha justificativa, descrição, objetivo e resultado esperado.';
      if (atividades.length === 0 || atividades.some((a) => !a.nome.trim())) return 'Todas as atividades precisam ter nome.';
    }
    if (s === 4) {
      if (!prazoEstimadoDias || prazoEstimadoDias < 1) return 'Informe um prazo estimado válido.';
      if (!dataLimiteResposta) return 'Informe a data limite para resposta.';
    }
    if (s === 5) {
      if (somaPesos !== 100) return `A soma dos pesos deve ser 100%. Atual: ${somaPesos}%.`;
    }
    return null;
  };

  const irPara = (next: number) => {
    setErro(null);
    if (next > step) {
      for (let s = step; s < next; s++) {
        const err = validarEtapa(s);
        if (err) { setErro(err); setStep(s); return; }
      }
    }
    setStep(Math.max(0, Math.min(STEPS.length - 1, next)));
  };

  const handleSubmit = async () => {
    setErro(null);
    for (let s = 0; s < STEPS.length; s++) { const err = validarEtapa(s); if (err) { setErro(err); setStep(s); return; } }
    setSaving(true);
    try {
      const payload = {
        titulo: titulo.trim(), categoria, prioridade, filialId: filialId ? filialId : null,
        dataLimiteResposta: new Date(dataLimiteResposta + 'T23:59:59Z').toISOString(),
        dataDesejadaInicio: dataDesejadaInicio ? new Date(dataDesejadaInicio + 'T00:00:00Z').toISOString() : null,
        prazoEstimadoDias: Number(prazoEstimadoDias) || 30,
        necessidadeMotivacao: necessidadeMotivacao.trim(), descricaoDetalhada: descricaoDetalhada.trim(),
        objetivoEsperado: objetivoEsperado.trim(), resultadoEsperado: resultadoEsperado.trim(),
        atendimentoPresencial, cep: cep.trim(), endereco: endereco.trim(), numeroLocal: numeroLocal.trim(), complemento: complemento.trim(), bairro: bairro.trim(), cidade: cidade.trim(), uf: uf.trim().toUpperCase(), pontoReferencia: pontoReferencia.trim(), horarioPermitido: horarioPermitido.trim(),
        materiaisInclusosExigidos: materiaisInclusosExigidos.trim(), equipamentosExigidos: equipamentosExigidos.trim(), garantiaEsperadaMeses: Number(garantiaEsperadaMeses) || 12, condicoesEspeciais: condicoesEspeciais.trim(), certificacoesExigidas: certificacoesExigidas.trim(),
        pesoPreco: Number(pesoPreco), pesoPrazo: Number(pesoPrazo), pesoTecnico: Number(pesoTecnico), pesoCondicoes: Number(pesoCondicoes),
        atividades: atividades.map((a) => ({ etapa: a.etapa?.trim() || '', nome: a.nome.trim(), descricao: a.descricao?.trim() || '', quantidade: Number(a.quantidade) || 1, unidadeMedicao: a.unidadeMedicao?.trim() || 'SV', localExecucao: a.localExecucao?.trim() || '', requisitosTecnicos: a.requisitosTecnicos?.trim() || '', resultadoEsperado: a.resultadoEsperado?.trim() || '', valorEstimadoUnitario: Number(a.valorEstimadoUnitario) || 0 })),
        fornecedoresIds: fornecedoresSelecionados,
      };
      const res = await api.post<{ id: string; numero: string }>('/servicos', payload);
      navigate(`/servicos/${res.id}`);
    } catch (err: any) { setErro(err.message || 'Erro ao criar cotação de serviço.'); }
    finally { setSaving(false); }
  };

  const Req = ({ children }: { children: React.ReactNode }) => <label className="label">{children} <span style={{ color: 'var(--red-error)', fontWeight: 700 }}>*</span></label>;
  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="page-header-responsive">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button type="button" onClick={() => navigate('/servicos')} className="btn btn-secondary" style={{ padding: '8px 12px' }}><ArrowLeft size={16} /></button>
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 800, margin: 0, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}><Wrench size={22} color="var(--blue-primary)" /> Nova Cotação de Serviço</h1>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>Fluxo guiado em 8 etapas. Campos com * são obrigatórios.</p>
          </div>
        </div>
        <div className="actions-row-responsive">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/servicos')}>Cancelar</button>
        </div>
      </div>

      <div className="card" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginBottom: '10px', fontSize: '12px', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
          <strong style={{ color: 'var(--text-main)' }}>Etapa {step + 1} de {STEPS.length}: {STEPS[step]}</strong>
          <span>{Math.round(progress)}%</span>
        </div>
        <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
          <div style={{ width: `${progress}%`, height: '100%', background: 'var(--blue-primary)', transition: 'width .2s ease' }} />
        </div>
        <div className="horizontal-tabs-scroll" style={{ marginTop: '12px' }}>
          {STEPS.map((s, i) => (
            <button key={s} type="button" onClick={() => irPara(i)} className={`btn ${i === step ? 'btn-primary' : 'btn-secondary'}`} style={{ whiteSpace: 'nowrap', fontSize: '12px', padding: '6px 10px' }}>{i + 1}. {s}</button>
          ))}
        </div>
      </div>

      {erro && <div className="feedback-inline error" role="alert"><AlertCircle size={16} style={{ verticalAlign: 'middle', marginRight: 8 }} />{erro}</div>}
      {loadingInicial && <div className="feedback-inline" style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af' }}>Carregando dados complementares...</div>}

      <div className="card" style={{ padding: '24px' }}>
        {step === 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '16px' }}>
            <div style={{ gridColumn: '1 / -1' }}><Req>Título da Cotação / Objeto da Contratação</Req><input className="input" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Manutenção Preventiva do Sistema de Climatização Central" /></div>
            <div><label className="label">Categoria do Serviço</label><select className="input" value={categoria} onChange={(e) => setCategoria(e.target.value)}><option value="ManutencaoPredial">Manutenção Predial</option><option value="TI">TI, Telecom & Redes</option><option value="Facilities">Facilities & Limpeza</option><option value="Obras">Obras, Reformas & Construção</option><option value="Consultoria">Consultoria & Auditoria</option><option value="Juridico">Serviços Jurídicos / Contábeis</option><option value="Logistica">Logística & Transportes Especializados</option><option value="Engenharia">Projetos & Engenharia</option><option value="Marketing">Marketing & Design</option><option value="Outros">Outros Serviços</option></select></div>
            <div><label className="label">Prioridade</label><select className="input" value={prioridade} onChange={(e) => setPrioridade(e.target.value)}><option value="Baixa">Baixa</option><option value="Media">Média</option><option value="Alta">Alta</option><option value="Urgente">Urgente</option></select></div>
            {filiaisDisponiveis.length > 0 && <div><label className="label">Unidade / Filial Solicitante</label><select className="input" value={filialId} onChange={(e) => setFilialId(e.target.value)}><option value="">Matriz / Todas as unidades</option>{filiaisDisponiveis.map((f) => <option key={f.id} value={f.id}>{f.codigo ? `[${f.codigo}] ` : ''}{f.nome} {f.cidade ? `(${f.cidade}/${f.uf})` : ''}</option>)}</select></div>}
            <div><label className="label">Responsável pela Solicitação</label><input className="input" value={responsavelNome} onChange={(e) => setResponsavelNome(e.target.value)} /></div>
            <div><Req>Data Limite para Resposta dos Fornecedores</Req><input type="date" className="input" value={dataLimiteResposta} onChange={(e) => setDataLimiteResposta(e.target.value)} /></div>
          </div>
        )}

        {step === 1 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '16px' }}>
            <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '10px' }}><input type="checkbox" id="presencial" checked={atendimentoPresencial} onChange={(e) => setAtendimentoPresencial(e.target.checked)} style={{ width: 18, height: 18 }} /><label htmlFor="presencial" style={{ margin: 0, fontWeight: 600 }}>Exige atendimento presencial no endereço do cliente</label></div>
            {atendimentoPresencial && <>
              <div><label className="label">CEP</label><input className="input" value={cep} onChange={(e) => setCep(e.target.value)} /></div>
              <div style={{ gridColumn: '1 / -1' }}><label className="label">Endereço (Logradouro)</label><input className="input" value={endereco} onChange={(e) => setEndereco(e.target.value)} /></div>
              <div><label className="label">Número</label><input className="input" value={numeroLocal} onChange={(e) => setNumeroLocal(e.target.value)} /></div>
              <div><label className="label">Complemento / Galpão / Sala</label><input className="input" value={complemento} onChange={(e) => setComplemento(e.target.value)} /></div>
              <div><label className="label">Bairro</label><input className="input" value={bairro} onChange={(e) => setBairro(e.target.value)} /></div>
              <div><label className="label">Cidade</label><input className="input" value={cidade} onChange={(e) => setCidade(e.target.value)} /></div>
              <div><label className="label">UF</label><input className="input" maxLength={2} value={uf} onChange={(e) => setUf(e.target.value.toUpperCase())} /></div>
              <div style={{ gridColumn: '1 / -1' }}><label className="label">Ponto de Referência</label><input className="input" value={pontoReferencia} onChange={(e) => setPontoReferencia(e.target.value)} /></div>
              <div style={{ gridColumn: '1 / -1' }}><label className="label">Janela de Horário Permitida para Execução</label><input className="input" value={horarioPermitido} onChange={(e) => setHorarioPermitido(e.target.value)} /></div>
            </>}
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '16px' }}>
              <div style={{ gridColumn: '1 / -1' }}><Req>Motivação da Necessidade / Justificativa</Req><textarea className="input" rows={2} value={necessidadeMotivacao} onChange={(e) => setNecessidadeMotivacao(e.target.value)} /></div>
              <div style={{ gridColumn: '1 / -1' }}><Req>Descrição Detalhada do Escopo</Req><textarea className="input" rows={3} value={descricaoDetalhada} onChange={(e) => setDescricaoDetalhada(e.target.value)} /></div>
              <div><Req>Objetivo Principal</Req><input className="input" value={objetivoEsperado} onChange={(e) => setObjetivoEsperado(e.target.value)} /></div>
              <div><Req>Resultado / Entregável Esperado</Req><input className="input" value={resultadoEsperado} onChange={(e) => setResultadoEsperado(e.target.value)} /></div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: '16px' }}>Atividades e entregas</h3>
              <button type="button" className="btn btn-secondary" onClick={adicionarAtividade}><Plus size={14} /> Adicionar atividade</button>
            </div>
            {atividades.map((ativ, idx) => (
              <div key={idx} style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '16px', background: '#fbfcfe' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px' }}>
                  <strong style={{ color: 'var(--blue-primary)' }}>Atividade #{ativ.ordem}</strong>
                  {atividades.length > 1 && <button type="button" className="btn btn-secondary" style={{ color: 'var(--red)' }} onClick={() => removerAtividade(idx)}><Trash2 size={14} /></button>}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '12px' }}>
                  <div><label className="label">Etapa / Fase</label><input className="input" value={ativ.etapa} onChange={(e) => atualizarAtividade(idx, 'etapa', e.target.value)} /></div>
                  <div style={{ gridColumn: '1 / -1' }}><Req>Nome da Atividade / Serviço</Req><input className="input" value={ativ.nome} onChange={(e) => atualizarAtividade(idx, 'nome', e.target.value)} /></div>
                  <div><label className="label">Quantidade</label><input type="number" className="input" min="1" value={ativ.quantidade} onChange={(e) => atualizarAtividade(idx, 'quantidade', Number(e.target.value) || 1)} /></div>
                  <div><label className="label">Unidade</label><select className="input" value={ativ.unidadeMedicao} onChange={(e) => atualizarAtividade(idx, 'unidadeMedicao', e.target.value)}><option value="SV">SV</option><option value="HR">HR</option><option value="UN">UN</option><option value="M2">M²</option><option value="M">M</option><option value="GL">GL</option><option value="DIA">DIA</option></select></div>
                  <div><label className="label">Estimativa Unitária (R$)</label><input type="number" className="input" step="0.01" min="0" value={ativ.valorEstimadoUnitario} onChange={(e) => atualizarAtividade(idx, 'valorEstimadoUnitario', Number(e.target.value) || 0)} /></div>
                  <div style={{ gridColumn: '1 / -1' }}><label className="label">Descrição Detalhada</label><textarea className="input" rows={2} value={ativ.descricao} onChange={(e) => atualizarAtividade(idx, 'descricao', e.target.value)} /></div>
                  <div><label className="label">Local Específico</label><input className="input" value={ativ.localExecucao} onChange={(e) => atualizarAtividade(idx, 'localExecucao', e.target.value)} /></div>
                  <div><label className="label">Requisitos Técnicos</label><input className="input" value={ativ.requisitosTecnicos} onChange={(e) => atualizarAtividade(idx, 'requisitosTecnicos', e.target.value)} /></div>
                  <div><label className="label">Resultado Esperado</label><input className="input" value={ativ.resultadoEsperado} onChange={(e) => atualizarAtividade(idx, 'resultadoEsperado', e.target.value)} /></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {step === 3 && (
          <div>
            <p style={{ marginTop: 0, color: 'var(--text-muted)' }}>Selecione os fornecedores cadastrados que receberão o convite. Você pode avançar sem selecionar agora.</p>
            {fornecedoresDisponiveis.length === 0 ? <div className="feedback-inline" style={{ background: '#f8fafc', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>Nenhum fornecedor cadastrado. Você poderá adicionar convites após salvar.</div> : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '10px' }}>
                {fornecedoresDisponiveis.map((f) => {
                  const sel = fornecedoresSelecionados.includes(f.id);
                  return (
                    <label key={f.id} style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '12px', border: `1px solid ${sel ? 'var(--blue-primary)' : 'var(--border)'}`, borderRadius: '10px', background: sel ? '#eff6ff' : '#fff', cursor: 'pointer' }}>
                      <input type="checkbox" checked={sel} onChange={() => toggleFornecedor(f.id)} style={{ width: 18, height: 18 }} />
                      <div><div style={{ fontWeight: 700 }}>{f.razaoSocial || f.nomeFantasia || 'Fornecedor'}</div><div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>CNPJ: {f.cnpj || '-'} {f.cidade ? `• ${f.cidade}/${f.uf}` : ''}</div></div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '16px' }}>
            <div><label className="label">Data Desejada de Início</label><input type="date" className="input" value={dataDesejadaInicio} onChange={(e) => setDataDesejadaInicio(e.target.value)} /></div>
            <div><Req>Data Limite para Resposta</Req><input type="date" className="input" value={dataLimiteResposta} onChange={(e) => setDataLimiteResposta(e.target.value)} /></div>
            <div><Req>Prazo Estimado de Execução (dias corridos)</Req><input type="number" className="input" min="1" value={prazoEstimadoDias} onChange={(e) => setPrazoEstimadoDias(Number(e.target.value) || 1)} /></div>
            <div><label className="label">Garantia Mínima Exigida (meses)</label><input type="number" className="input" min="0" value={garantiaEsperadaMeses} onChange={(e) => setGarantiaEsperadaMeses(Number(e.target.value) || 0)} /></div>
          </div>
        )}

        {step === 5 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className={`feedback-inline ${somaPesos === 100 ? 'success' : 'error'}`}>Soma dos pesos: {somaPesos}% {somaPesos === 100 ? '(válido)' : '(deve ser 100%)'}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '16px' }}>
              <div><Req>Peso Preço (%)</Req><input type="number" className="input" min="0" max="100" value={pesoPreco} onChange={(e) => setPesoPreco(Number(e.target.value) || 0)} /></div>
              <div><Req>Peso Prazo (%)</Req><input type="number" className="input" min="0" max="100" value={pesoPrazo} onChange={(e) => setPesoPrazo(Number(e.target.value) || 0)} /></div>
              <div><Req>Peso Capacidade Técnica (%)</Req><input type="number" className="input" min="0" max="100" value={pesoTecnico} onChange={(e) => setPesoTecnico(Number(e.target.value) || 0)} /></div>
              <div><Req>Peso Condições Comerciais (%)</Req><input type="number" className="input" min="0" max="100" value={pesoCondicoes} onChange={(e) => setPesoCondicoes(Number(e.target.value) || 0)} /></div>
              <div style={{ gridColumn: '1 / -1' }}><label className="label">Materiais que Devem Estar Inclusos</label><textarea className="input" rows={2} value={materiaisInclusosExigidos} onChange={(e) => setMateriaisInclusosExigidos(e.target.value)} /></div>
              <div style={{ gridColumn: '1 / -1' }}><label className="label">Equipamentos e Ferramental Exigidos</label><textarea className="input" rows={2} value={equipamentosExigidos} onChange={(e) => setEquipamentosExigidos(e.target.value)} /></div>
              <div style={{ gridColumn: '1 / -1' }}><label className="label">Certificações e Habilitações Exigidas</label><input className="input" value={certificacoesExigidas} onChange={(e) => setCertificacoesExigidas(e.target.value)} /></div>
              <div style={{ gridColumn: '1 / -1' }}><label className="label">Condições Especiais e Cláusulas Contratuais</label><textarea className="input" rows={2} value={condicoesEspeciais} onChange={(e) => setCondicoesEspeciais(e.target.value)} /></div>
            </div>
          </div>
        )}

        {step === 6 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="feedback-inline success"><CheckCircle2 size={16} style={{ verticalAlign: 'middle', marginRight: 8 }} />Revise os dados antes do envio.</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '12px' }}>
              <div className="card" style={{ padding: '14px' }}><strong>Título</strong><div>{titulo || '—'}</div></div>
              <div className="card" style={{ padding: '14px' }}><strong>Categoria / Prioridade</strong><div>{categoria} / {prioridade}</div></div>
              <div className="card" style={{ padding: '14px' }}><strong>Prazo resposta / execução</strong><div>{dataLimiteResposta || '—'} • {prazoEstimadoDias} dias</div></div>
              <div className="card" style={{ padding: '14px' }}><strong>Fornecedores selecionados</strong><div>{fornecedoresSelecionados.length}</div></div>
              <div className="card" style={{ padding: '14px' }}><strong>Atividades / Total estimado</strong><div>{atividades.length} • R$ {totalEstimado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div></div>
              <div className="card" style={{ padding: '14px' }}><strong>Pesos</strong><div>Preço {pesoPreco}% • Prazo {pesoPrazo}% • Técnico {pesoTecnico}% • Condições {pesoCondicoes}%</div></div>
            </div>
          </div>
        )}

        {step === 7 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="feedback-inline" style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af' }}>Confirme o envio. A cotação será criada com os dados revisados.</div>
            <div style={{ fontSize: '14px', color: 'var(--text-main)' }}><strong>Objeto:</strong> {titulo || '—'}</div>
            <div style={{ fontSize: '14px', color: 'var(--text-main)' }}><strong>Fornecedores convidados:</strong> {fornecedoresSelecionados.length}</div>
            <div style={{ fontSize: '14px', color: 'var(--text-main)' }}><strong>Total estimado:</strong> R$ {totalEstimado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
            <button type="button" className="btn btn-primary" disabled={saving} onClick={handleSubmit} style={{ minHeight: '46px', fontWeight: 700 }}><Save size={16} /> {saving ? 'Criando Cotação...' : 'Criar Cotação de Serviço'}</button>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-secondary" onClick={() => irPara(step - 1)} disabled={step === 0}>Voltar</button>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {step < STEPS.length - 1 && <button type="button" className="btn btn-primary" onClick={() => irPara(step + 1)}>Próximo</button>}
          {step === STEPS.length - 1 && <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={saving}><Save size={16} /> {saving ? 'Criando Cotação...' : 'Criar Cotação de Serviço'}</button>}
        </div>
      </div>
    </div>
  );
};
