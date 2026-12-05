import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PlusCircle, Save, RefreshCw } from 'lucide-react';

interface PlanoForm {
  id?: string;
  nome: string;
  mensalidade: number;
  precoAnual: number;
  diasTeste: number;
  maxUsuarios: number;
  maxFiliais: number;
  maxProdutos: number;
  maxFornecedores: number;
  maxCotacoesMes: number;
  permiteOrdensServico: boolean;
  permiteRelatoriosAvancados: boolean;
  permiteAssistenteVirtual: boolean;
  visivelLandingPage: boolean;
  diasToleranciaInadimplencia: number;
  recursosJson: string;
  ativo: boolean;
}

const vazio = (): PlanoForm => ({
  nome: '',
  mensalidade: 0,
  precoAnual: 0,
  diasTeste: 7,
  maxUsuarios: 3,
  maxFiliais: 1,
  maxProdutos: 1000,
  maxFornecedores: 50,
  maxCotacoesMes: 50,
  permiteOrdensServico: true,
  permiteRelatoriosAvancados: true,
  permiteAssistenteVirtual: true,
  visivelLandingPage: true,
  diasToleranciaInadimplencia: 3,
  recursosJson: '{}',
  ativo: true,
});

const normalizar = (p: any): PlanoForm => ({
  id: p.id,
  nome: p.nome || '',
  mensalidade: Number(p.mensalidade || 0),
  precoAnual: Number(p.precoAnual || 0),
  diasTeste: Number(p.diasTeste ?? 7),
  maxUsuarios: Number(p.maxUsuarios || 1),
  maxFiliais: Number(p.maxFiliais || 0),
  maxProdutos: Number(p.maxProdutos || 0),
  maxFornecedores: Number(p.maxFornecedores || 0),
  maxCotacoesMes: Number(p.maxCotacoesMes || 0),
  permiteOrdensServico: !!p.permiteOrdensServico,
  permiteRelatoriosAvancados: !!p.permiteRelatoriosAvancados,
  permiteAssistenteVirtual: !!p.permiteAssistenteVirtual,
  visivelLandingPage: p.visivelLandingPage !== false,
  diasToleranciaInadimplencia: Number(p.diasToleranciaInadimplencia ?? 0),
  recursosJson: p.recursosJson || '{}',
  ativo: p.ativo !== false,
});

export const AdminPrecificacao: React.FC = () => {
  const [planos, setPlanos] = useState<PlanoForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [salvandoId, setSalvandoId] = useState<string | 'novo' | null>(null);
  const [novo, setNovo] = useState<PlanoForm>(vazio());
  const [mostrarNovo, setMostrarNovo] = useState(false);
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');

  const carregar = async () => {
    setLoading(true);
    try {
      const res = await api.get<any[]>('/admin/plans');
      setPlanos((res || []).map(normalizar));
    } catch (e: any) {
      setErro(e.message || 'Erro ao carregar planos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { carregar(); }, []);

  const atualizarPlano = (id: string, patch: Partial<PlanoForm>) => {
    setPlanos(prev => prev.map(p => p.id === id ? { ...p, ...patch } : p));
  };

  const salvar = async (p: PlanoForm) => {
    setErro(''); setOk('');
    setSalvandoId(p.id || 'novo');
    try {
      const payload = {
        nome: p.nome.trim(),
        mensalidade: Number(p.mensalidade),
        precoAnual: Number(p.precoAnual),
        diasTeste: Number(p.diasTeste),
        maxUsuarios: Number(p.maxUsuarios),
        maxFiliais: Number(p.maxFiliais),
        maxProdutos: Number(p.maxProdutos),
        maxFornecedores: Number(p.maxFornecedores),
        maxCotacoesMes: Number(p.maxCotacoesMes),
        permiteOrdensServico: !!p.permiteOrdensServico,
        permiteRelatoriosAvancados: !!p.permiteRelatoriosAvancados,
        permiteAssistenteVirtual: !!p.permiteAssistenteVirtual,
        visivelLandingPage: !!p.visivelLandingPage,
        diasToleranciaInadimplencia: Number(p.diasToleranciaInadimplencia),
        recursosJson: p.recursosJson || '{}',
        ativo: !!p.ativo,
      };
      if (p.id) {
        await api.put(`/admin/plans/${p.id}`, payload);
        setOk(`Plano "${p.nome}" atualizado.`);
      } else {
        await api.post('/admin/plans', { nome: payload.nome, mensalidade: payload.mensalidade, maxUsuarios: payload.maxUsuarios, maxFiliais: payload.maxFiliais, maxFornecedores: payload.maxFornecedores, maxCotacoesMes: payload.maxCotacoesMes, recursosJson: payload.recursosJson });
        // após criar, recarrega e o admin pode ajustar os campos extras via PUT
        setOk(`Plano "${p.nome}" criado. Ajuste os limites/módulos e salve para aplicar todos os campos.`);
        setNovo(vazio());
        setMostrarNovo(false);
      }
      await carregar();
    } catch (e: any) {
      setErro(e.message || 'Erro ao salvar plano.');
    } finally {
      setSalvandoId(null);
    }
  };

  const card = (p: PlanoForm, isNew = false) => (
    <div key={p.id || 'novo'} className="card" style={{ padding: 18, marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
        <div style={{ minWidth: 220, flex: '1 1 260px' }}>
          <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 4 }}>Nome do plano</label>
          <input className="input" value={p.nome} onChange={e => isNew ? setNovo({ ...novo, nome: e.target.value }) : atualizarPlano(p.id!, { nome: e.target.value })} placeholder="Ex: Essencial" />
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <label style={{ fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}><input type="checkbox" checked={p.ativo} onChange={e => isNew ? setNovo({ ...novo, ativo: e.target.checked }) : atualizarPlano(p.id!, { ativo: e.target.checked })} /> Ativo</label>
          <label style={{ fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}><input type="checkbox" checked={p.visivelLandingPage} onChange={e => isNew ? setNovo({ ...novo, visivelLandingPage: e.target.checked }) : atualizarPlano(p.id!, { visivelLandingPage: e.target.checked })} /> Visível na landing page</label>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
        <div><label style={{ fontSize: 12, fontWeight: 600 }}>Mensalidade (R$)</label><input className="input" type="number" step="0.01" min={0} value={p.mensalidade} onChange={e => isNew ? setNovo({ ...novo, mensalidade: Number(e.target.value) }) : atualizarPlano(p.id!, { mensalidade: Number(e.target.value) })} /></div>
        <div><label style={{ fontSize: 12, fontWeight: 600 }}>Preço anual (R$)</label><input className="input" type="number" step="0.01" min={0} value={p.precoAnual} onChange={e => isNew ? setNovo({ ...novo, precoAnual: Number(e.target.value) }) : atualizarPlano(p.id!, { precoAnual: Number(e.target.value) })} /></div>
        <div><label style={{ fontSize: 12, fontWeight: 600 }}>Dias de teste</label><input className="input" type="number" min={0} value={p.diasTeste} onChange={e => isNew ? setNovo({ ...novo, diasTeste: Number(e.target.value) }) : atualizarPlano(p.id!, { diasTeste: Number(e.target.value) })} /></div>
        <div><label style={{ fontSize: 12, fontWeight: 600 }}>Tolerância inadimpl. (dias)</label><input className="input" type="number" min={0} value={p.diasToleranciaInadimplencia} onChange={e => isNew ? setNovo({ ...novo, diasToleranciaInadimplencia: Number(e.target.value) }) : atualizarPlano(p.id!, { diasToleranciaInadimplencia: Number(e.target.value) })} /></div>
        <div><label style={{ fontSize: 12, fontWeight: 600 }}>Máx. usuários</label><input className="input" type="number" min={1} value={p.maxUsuarios} onChange={e => isNew ? setNovo({ ...novo, maxUsuarios: Number(e.target.value) }) : atualizarPlano(p.id!, { maxUsuarios: Number(e.target.value) })} /></div>
        <div><label style={{ fontSize: 12, fontWeight: 600 }}>Máx. filiais</label><input className="input" type="number" min={0} value={p.maxFiliais} onChange={e => isNew ? setNovo({ ...novo, maxFiliais: Number(e.target.value) }) : atualizarPlano(p.id!, { maxFiliais: Number(e.target.value) })} /></div>
        <div><label style={{ fontSize: 12, fontWeight: 600 }}>Máx. produtos</label><input className="input" type="number" min={0} value={p.maxProdutos} onChange={e => isNew ? setNovo({ ...novo, maxProdutos: Number(e.target.value) }) : atualizarPlano(p.id!, { maxProdutos: Number(e.target.value) })} /></div>
        <div><label style={{ fontSize: 12, fontWeight: 600 }}>Máx. fornecedores</label><input className="input" type="number" min={0} value={p.maxFornecedores} onChange={e => isNew ? setNovo({ ...novo, maxFornecedores: Number(e.target.value) }) : atualizarPlano(p.id!, { maxFornecedores: Number(e.target.value) })} /></div>
        <div><label style={{ fontSize: 12, fontWeight: 600 }}>Máx. cotações/mês</label><input className="input" type="number" min={0} value={p.maxCotacoesMes} onChange={e => isNew ? setNovo({ ...novo, maxCotacoesMes: Number(e.target.value) }) : atualizarPlano(p.id!, { maxCotacoesMes: Number(e.target.value) })} /></div>
      </div>

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 14 }}>
        <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}><input type="checkbox" checked={p.permiteOrdensServico} onChange={e => isNew ? setNovo({ ...novo, permiteOrdensServico: e.target.checked }) : atualizarPlano(p.id!, { permiteOrdensServico: e.target.checked })} /> Permite Ordens de Serviço</label>
        <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}><input type="checkbox" checked={p.permiteRelatoriosAvancados} onChange={e => isNew ? setNovo({ ...novo, permiteRelatoriosAvancados: e.target.checked }) : atualizarPlano(p.id!, { permiteRelatoriosAvancados: e.target.checked })} /> Relatórios avançados</label>
        <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}><input type="checkbox" checked={p.permiteAssistenteVirtual} onChange={e => isNew ? setNovo({ ...novo, permiteAssistenteVirtual: e.target.checked }) : atualizarPlano(p.id!, { permiteAssistenteVirtual: e.target.checked })} /> Assistente virtual</label>
      </div>

      <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={() => salvar(p)} disabled={salvandoId === (p.id || 'novo') || !p.nome.trim()}>
          <Save size={15} /> {salvandoId === (p.id || 'novo') ? 'Salvando...' : (isNew ? 'Criar plano' : 'Salvar alterações')}
        </button>
        {isNew && <button className="btn btn-secondary" onClick={() => { setMostrarNovo(false); setNovo(vazio()); }}>Cancelar</button>}
      </div>
      {isNew && <p style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)' }}>Após criar, clique em “Salvar alterações” no plano criado para aplicar todos os limites e módulos.</p>}
    </div>
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)' }}>Preços e Planos</h1>
          <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>CRUD de planos configuráveis (limites, módulos e visibilidade na landing page). Alinhado ao backend.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={carregar}><RefreshCw size={15} /> Atualizar</button>
          <button className="btn btn-primary" onClick={() => setMostrarNovo(v => !v)}><PlusCircle size={15} /> Novo plano</button>
        </div>
      </div>

      {erro && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: 12, borderRadius: 8, marginBottom: 12 }}>{erro}</div>}
      {ok && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', padding: 12, borderRadius: 8, marginBottom: 12 }}>{ok}</div>}

      {mostrarNovo && card(novo, true)}

      {loading ? <div style={{ padding: 24, color: 'var(--text-muted)' }}>Carregando planos...</div> : (
        planos.length === 0 ? <div className="card" style={{ padding: 24, color: 'var(--text-muted)' }}>Nenhum plano cadastrado.</div> : planos.map(p => card(p, false))
      )}
    </div>
  );
};
