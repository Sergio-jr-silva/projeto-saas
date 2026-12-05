import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { Produto } from '../../types';
import { formatCurrencyBRL, formatNumberBR } from '../../utils/format';
import {
  Search,
  Plus,
  AlertTriangle,
  Check,
  Edit2,
  Send,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
  Upload
} from 'lucide-react';

type ProdutoForm = {
  codigoErp: string;
  descricao: string;
  unidade: string;
  grupo: string;
  categoria: string;
  precoVenda: string;
  precoAnterior: string;
  custoAtual: string;
  estoqueAtual: string;
  estoqueMinimo: string;
};

const emptyForm: ProdutoForm = {
  codigoErp: '',
  descricao: '',
  unidade: 'UN',
  grupo: '',
  categoria: '',
  precoVenda: '',
  precoAnterior: '',
  custoAtual: '',
  estoqueAtual: '',
  estoqueMinimo: '',
};

export const Produtos: React.FC = () => {
  const navigate = useNavigate();
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [total, setTotal] = useState(0);
  const [busca, setBusca] = useState('');
  const [apenasEstoqueBaixo, setApenasEstoqueBaixo] = useState(false);
  const [loading, setLoading] = useState(true);

  const [paginaAtual, setPaginaAtual] = useState(1);
  const [tamanhoPagina, setTamanhoPagina] = useState(50);
  const totalPaginas = Math.max(1, Math.ceil(total / tamanhoPagina));

  const [selecionados, setSelecionados] = useState<string[]>([]);

  const [editandoMinimoId, setEditandoMinimoId] = useState<string | null>(null);
  const [novoMinimoValor, setNovoMinimoValor] = useState<string>('');

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ProdutoForm>(emptyForm);
  const [salvando, setSalvando] = useState(false);

  const [produtoEditando, setProdutoEditando] = useState<Produto | null>(null);
  const [editForm, setEditForm] = useState<ProdutoForm>(emptyForm);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  const parseDecimal = (value: string) => {
    if (value === '') return 0;
    const normalized = value.replace(/\./g, '').replace(',', '.');
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const loadProdutos = async () => {
    setLoading(true);
    try {
      const query = `/produtos?q=${encodeURIComponent(busca)}&estoqueBaixo=${apenasEstoqueBaixo}&page=${paginaAtual}&size=${tamanhoPagina}`;
      const res = await api.get<{ total: number; itens: Produto[] }>(query);
      setProdutos(res.itens || []);
      setTotal(res.total || 0);
    } catch (err: any) {
      alert('Erro ao carregar produtos: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProdutos();
    }, 250);
    return () => clearTimeout(timer);
  }, [busca, apenasEstoqueBaixo, paginaAtual, tamanhoPagina]);

  const handleBuscaChange = (val: string) => {
    setBusca(val);
    setPaginaAtual(1);
  };

  const handleEstoqueBaixoChange = (val: boolean) => {
    setApenasEstoqueBaixo(val);
    setPaginaAtual(1);
  };

  const toggleSelect = (id: string) => {
    setSelecionados((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    if (selecionados.length === produtos.length) {
      setSelecionados([]);
    } else {
      setSelecionados(produtos.map((p) => p.id));
    }
  };

  const iniciarEdicaoMinimo = (p: Produto) => {
    setEditandoMinimoId(p.id);
    setNovoMinimoValor(p.estoqueMinimo.toString());
  };

  const salvarEstoqueMinimo = async (id: string) => {
    const val = parseFloat(novoMinimoValor);
    if (isNaN(val) || val < 0) {
      alert('Informe um estoque mínimo válido.');
      return;
    }
    try {
      await api.put(`/produtos/${id}/estoque-minimo`, { estoqueMinimo: val });
      setProdutos((prev) =>
        prev.map((p) => (p.id === id ? { ...p, estoqueMinimo: val } : p))
      );
      setEditandoMinimoId(null);
    } catch (err: any) {
      alert('Erro ao atualizar estoque mínimo: ' + err.message);
    }
  };

  const abrirModalCriar = () => {
    setForm(emptyForm);
    setShowModal(true);
  };

  const abrirModalEditar = (p: Produto) => {
    setProdutoEditando(p);
    setEditForm({
      codigoErp: p.codigoErp || '',
      descricao: p.descricao || '',
      unidade: p.unidade || 'UN',
      grupo: p.grupo || '',
      categoria: p.categoria || '',
      precoVenda: String(p.precoVenda ?? 0),
      precoAnterior: String(p.precoAnterior ?? 0),
      custoAtual: String(p.custoAtual ?? 0),
      estoqueAtual: String(p.estoqueAtual ?? 0),
      estoqueMinimo: String(p.estoqueMinimo ?? 0),
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    try {
      await api.post('/produtos', {
        codigoErp: form.codigoErp,
        descricao: form.descricao,
        unidade: form.unidade,
        grupo: form.grupo,
        categoria: form.categoria || 'Geral',
        precoVenda: parseDecimal(form.precoVenda),
        precoAnterior: parseDecimal(form.precoAnterior),
        custoAtual: parseDecimal(form.custoAtual),
        estoqueAtual: parseDecimal(form.estoqueAtual),
        estoqueMinimo: parseDecimal(form.estoqueMinimo),
      });

      setShowModal(false);
      setForm(emptyForm);
      loadProdutos();
    } catch (err: any) {
      alert('Erro ao cadastrar produto: ' + err.message);
    } finally {
      setSalvando(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!produtoEditando) return;
    setSalvandoEdicao(true);
    try {
      const payload = {
        codigoErp: editForm.codigoErp,
        descricao: editForm.descricao,
        unidade: editForm.unidade,
        grupo: editForm.grupo,
        categoria: editForm.categoria || 'Geral',
        precoVenda: parseDecimal(editForm.precoVenda),
        precoAnterior: parseDecimal(editForm.precoAnterior),
        custoAtual: parseDecimal(editForm.custoAtual),
        estoqueAtual: parseDecimal(editForm.estoqueAtual),
        estoqueMinimo: parseDecimal(editForm.estoqueMinimo),
        ativo: produtoEditando.ativo,
      };
      await api.put(`/produtos/${produtoEditando.id}`, payload);
      setProdutoEditando(null);
      await loadProdutos();
    } catch (err: any) {
      alert('Erro ao atualizar produto: ' + err.message);
    } finally {
      setSalvandoEdicao(false);
    }
  };

  const badgeNivel = (nivel: string) => {
    switch (nivel) {
      case 'Zerado':
        return <span className="badge badge-red" style={{ fontWeight: 800 }}>ZERADO</span>;
      case 'Critico':
        return <span className="badge badge-red">CRÍTICO</span>;
      case 'Baixo':
        return <span className="badge badge-yellow">BAIXO</span>;
      case 'Indeterminado':
        return <span className="badge" style={{ background: '#E5E7EB', color: '#374151' }} title="Estoque desconhecido (não informado pelo ERP)">INDETERMINADO</span>;
      default:
        return <span className="badge badge-green">NORMAL</span>;
    }
  };

  const irParaNovaCotacao = () => {
    if (selecionados.length === 0) return;
    navigate(`/cotacoes/nova?itens=${selecionados.join(',')}`);
  };

  const renderFormFields = (value: ProdutoForm, onChange: (next: ProdutoForm) => void) => (
    <>
      <div className="form-grid-responsive-2" style={{ marginBottom: '14px' }}>
        <div>
          <label>Código ERP / Ref.</label>
          <input value={value.codigoErp} onChange={(e) => onChange({ ...value, codigoErp: e.target.value })} placeholder="Ex: PROD-100" />
        </div>
        <div>
          <label>Descrição do Produto *</label>
          <input required value={value.descricao} onChange={(e) => onChange({ ...value, descricao: e.target.value })} placeholder="Ex: Arroz Branco Tipo 1 5kg" />
        </div>
      </div>

      <div className="form-grid-responsive-3" style={{ marginBottom: '14px' }}>
        <div>
          <label>Unidade</label>
          <select value={value.unidade} onChange={(e) => onChange({ ...value, unidade: e.target.value })}>
            <option value="UN">UN</option>
            <option value="KG">KG</option>
            <option value="CX">CX</option>
            <option value="FD">FD</option>
            <option value="PCT">PCT</option>
            <option value="LT">LT</option>
          </select>
        </div>
        <div>
          <label>Grupo / Setor</label>
          <input value={value.grupo} onChange={(e) => onChange({ ...value, grupo: e.target.value })} placeholder="Ex: Alimentos" />
        </div>
        <div>
          <label>Categoria</label>
          <input value={value.categoria} onChange={(e) => onChange({ ...value, categoria: e.target.value })} placeholder="Ex: Grãos" />
        </div>
      </div>

      <div className="form-grid-responsive-3" style={{ marginBottom: '14px' }}>
        <div>
          <label>Preço de Venda (R$)</label>
          <input type="number" step="0.01" min="0" value={value.precoVenda} onChange={(e) => onChange({ ...value, precoVenda: e.target.value })} placeholder="0,00" />
        </div>
        <div>
          <label>Preço anterior (R$)</label>
          <input type="number" step="0.01" min="0" value={value.precoAnterior} onChange={(e) => onChange({ ...value, precoAnterior: e.target.value })} placeholder="0,00" />
        </div>
        <div>
          <label>Custo Atual (R$)</label>
          <input type="number" step="0.01" min="0" value={value.custoAtual} onChange={(e) => onChange({ ...value, custoAtual: e.target.value })} placeholder="0,00" />
        </div>
      </div>

      <div className="form-grid-responsive-2" style={{ marginBottom: '24px' }}>
        <div>
          <label>Estoque Atual</label>
          <input type="number" step="any" value={value.estoqueAtual} onChange={(e) => onChange({ ...value, estoqueAtual: e.target.value })} placeholder="0" />
        </div>
        <div>
          <label>Estoque Mínimo de Segurança</label>
          <input type="number" step="any" min="0" value={value.estoqueMinimo} onChange={(e) => onChange({ ...value, estoqueMinimo: e.target.value })} placeholder="0" />
        </div>
      </div>
    </>
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)' }}>
            Produtos e Monitoramento de Estoque
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
            Catálogo de produtos da empresa ({total} itens registrados).
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {selecionados.length > 0 && (
            <button onClick={irParaNovaCotacao} className="btn btn-primary" style={{ backgroundColor: 'var(--green)' }}>
              <Send size={16} /> Criar Cotação com Selecionados ({selecionados.length})
            </button>
          )}

          <button onClick={() => navigate('importar')} className="btn btn-secondary">
            <Upload size={16} /> Importar planilha
          </button>
          <button onClick={abrirModalCriar} className="btn btn-secondary">
            <Plus size={16} /> Cadastrar Manualmente
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '20px', padding: '14px 18px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 'min(100%, 240px)', position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '11px', color: 'var(--text-muted)' }} />
            <input
              placeholder="Pesquisar por descrição, código ERP ou código de barras..."
              value={busca}
              onChange={(e) => handleBuscaChange(e.target.value)}
              style={{ paddingLeft: '34px' }}
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13.5px', fontWeight: 600, color: 'var(--text-main)' }}>
            <input
              type="checkbox"
              checked={apenasEstoqueBaixo}
              onChange={(e) => handleEstoqueBaixoChange(e.target.checked)}
              style={{ width: 'auto' }}
            />
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--red)' }}>
              <AlertTriangle size={15} /> Apenas produtos em nível Baixo, Crítico ou Zerado
            </span>
          </label>
        </div>
      </div>

      <div className="card">
        <div className="table-container desktop-table-view">
          <table>
            <thead>
              <tr>
                <th style={{ width: '40px', textAlign: 'center' }}>
                  <input
                    type="checkbox"
                    checked={produtos.length > 0 && selecionados.length === produtos.length}
                    onChange={selectAll}
                    style={{ width: 'auto' }}
                  />
                </th>
                <th>Código ERP</th>
                <th>Descrição do Produto</th>
                <th>Nível Estoque</th>
                <th style={{ textAlign: 'right' }}>Estoque Atual</th>
                <th style={{ textAlign: 'right' }}>Estoque Mín.</th>
                <th style={{ textAlign: 'right' }}>Sugestão Compra</th>
                <th style={{ textAlign: 'right' }}>Último Custo</th>
                <th style={{ textAlign: 'right' }}>Preço anterior</th>
                <th style={{ textAlign: 'right' }}>Preço Venda</th>
                <th style={{ textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Consultando estoque e produtos...
                  </td>
                </tr>
              ) : produtos.length === 0 ? (
                <tr>
                  <td colSpan={11} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    Nenhum produto encontrado. Cadastre manualmente ou use a importação por planilha (em breve).
                  </td>
                </tr>
              ) : (
                produtos.map((p) => {
                  const check = selecionados.includes(p.id);
                  const isCritico = p.nivelEstoque === 'Zerado' || p.nivelEstoque === 'Critico';
                  return (
                    <tr key={p.id} style={{ backgroundColor: check ? 'var(--blue-light)' : undefined }}>
                      <td style={{ textAlign: 'center' }}>
                        <input type="checkbox" checked={check} onChange={() => toggleSelect(p.id)} style={{ width: 'auto' }} />
                      </td>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{p.codigoErp || '—'}</td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{p.descricao}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {p.grupo} • {p.unidade} {p.codigoBarras && `• EAN: ${p.codigoBarras}`}
                        </div>
                      </td>
                      <td>{badgeNivel(p.nivelEstoque)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <span style={{ fontWeight: 700, color: isCritico ? 'var(--red)' : 'var(--text-main)' }}>
                          {p.estoqueAtual === null || p.estoqueAtual === undefined ? '—' : formatNumberBR(p.estoqueAtual)}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {editandoMinimoId === p.id ? (
                          <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end', alignItems: 'center' }}>
                            <input
                              type="number"
                              step="any"
                              value={novoMinimoValor}
                              onChange={(e) => setNovoMinimoValor(e.target.value)}
                              style={{ width: '70px', padding: '4px', textAlign: 'right', fontSize: '12px' }}
                              autoFocus
                            />
                            <button onClick={() => salvarEstoqueMinimo(p.id)} className="btn btn-primary" style={{ padding: '4px 6px' }}>
                              <Check size={12} />
                            </button>
                          </div>
                        ) : (
                          <div onClick={() => iniciarEdicaoMinimo(p)} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer', padding: '2px 6px', borderRadius: '4px' }} title="Clique para editar o estoque mínimo">
                            <span>{formatNumberBR(p.estoqueMinimo)}</span>
                            <Edit2 size={12} color="var(--text-muted)" />
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span style={{ fontWeight: 800, color: p.sugestaoCompra > 0 ? 'var(--primary)' : 'var(--text-muted)' }}>
                          {p.sugestaoCompra > 0 ? formatNumberBR(p.sugestaoCompra, 0, 0) : '—'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>{formatCurrencyBRL(p.custoAtual)}</td>
                      <td style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{formatCurrencyBRL(p.precoAnterior)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatCurrencyBRL(p.precoVenda)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '12px' }} onClick={() => abrirModalEditar(p)}>
                          <Edit2 size={13} /> Editar
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="mobile-card-view" style={{ padding: '12px', gap: '12px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>Consultando estoque e produtos...</div>
          ) : produtos.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>Nenhum produto encontrado.</div>
          ) : produtos.map((p) => {
            const check = selecionados.includes(p.id);
            const isCritico = p.nivelEstoque === 'Zerado' || p.nivelEstoque === 'Critico';
            return (
              <div key={p.id} style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '14px', background: check ? 'var(--blue-light)' : '#fff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', alignItems: 'flex-start' }}>
                  <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', margin: 0, flex: 1 }}>
                    <input type="checkbox" checked={check} onChange={() => toggleSelect(p.id)} style={{ width: 'auto', marginTop: '4px' }} />
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{p.descricao}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{p.codigoErp || '—'} • {p.grupo || 'Geral'} • {p.unidade}</div>
                    </div>
                  </label>
                  {badgeNivel(p.nivelEstoque)}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px', fontSize: '13px' }}>
                  <div><span style={{ color: 'var(--text-muted)' }}>Estoque:</span> <strong style={{ color: isCritico ? 'var(--red)' : 'var(--text-main)' }}>{p.estoqueAtual === null ? '—' : formatNumberBR(p.estoqueAtual)}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Mínimo:</span> <strong>{formatNumberBR(p.estoqueMinimo)}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Último custo:</span> <strong>{formatCurrencyBRL(p.custoAtual)}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Preço anterior:</span> <strong>{formatCurrencyBRL(p.precoAnterior)}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Preço venda:</span> <strong>{formatCurrencyBRL(p.precoVenda)}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Sugestão:</span> <strong>{p.sugestaoCompra > 0 ? formatNumberBR(p.sugestaoCompra, 0, 0) : '—'}</strong></div>
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                  <button className="btn btn-secondary" style={{ flex: 1, minHeight: '42px' }} onClick={() => iniciarEdicaoMinimo(p)}>Estoque mín.</button>
                  <button className="btn btn-primary" style={{ flex: 1, minHeight: '42px' }} onClick={() => abrirModalEditar(p)}><Edit2 size={14} /> Editar</button>
                </div>
                {editandoMinimoId === p.id && (
                  <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                    <input type="number" step="any" value={novoMinimoValor} onChange={(e) => setNovoMinimoValor(e.target.value)} style={{ flex: 1 }} />
                    <button className="btn btn-primary" onClick={() => salvarEstoqueMinimo(p.id)}><Check size={14} /> Salvar</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderTop: '1px solid var(--border)', flexWrap: 'wrap', gap: '12px', backgroundColor: '#FFFFFF', fontSize: '13px', color: 'var(--text-muted)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span>
              Exibindo <strong>{produtos.length > 0 ? (paginaAtual - 1) * tamanhoPagina + 1 : 0}</strong> a{' '}
              <strong>{Math.min(paginaAtual * tamanhoPagina, total)}</strong> de <strong>{total}</strong> produtos
            </span>
            <span>Itens por página:</span>
            <select
              value={tamanhoPagina}
              onChange={(e) => { setTamanhoPagina(Number(e.target.value)); setPaginaAtual(1); }}
              style={{ padding: '4px 8px', border: '1px solid var(--border)', borderRadius: '4px', fontSize: '12.5px', backgroundColor: '#fff', cursor: 'pointer', width: 'auto' }}
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <button onClick={() => setPaginaAtual(1)} disabled={paginaAtual <= 1 || loading} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '12px' }}><ChevronsLeft size={14} /></button>
            <button onClick={() => setPaginaAtual((p) => Math.max(1, p - 1))} disabled={paginaAtual <= 1 || loading} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '12px' }}><ChevronLeft size={14} /></button>
            <span style={{ fontSize: '12px', fontWeight: 600 }}>Página {paginaAtual} de {totalPaginas}</span>
            <button onClick={() => setPaginaAtual((p) => Math.min(totalPaginas, p + 1))} disabled={paginaAtual >= totalPaginas || loading} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '12px' }}><ChevronRight size={14} /></button>
            <button onClick={() => setPaginaAtual(totalPaginas)} disabled={paginaAtual >= totalPaginas || loading} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '12px' }}><ChevronsRight size={14} /></button>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content-responsive" style={{ maxWidth: '760px' }}>
            <div style={{ padding: '0 0 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-main)' }}>Novo Produto (Cadastro Manual)</h2>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }} aria-label="Fechar"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreate} style={{ paddingTop: '20px' }}>
              {renderFormFields(form, setForm)}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={salvando}>{salvando ? 'Salvando...' : 'Cadastrar Produto'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {produtoEditando && (
        <div className="modal-overlay">
          <div className="modal-content-responsive" style={{ maxWidth: '760px' }}>
            <div style={{ padding: '0 0 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-main)' }}>Editar Produto</h2>
              <button onClick={() => setProdutoEditando(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }} aria-label="Fechar"><X size={20} /></button>
            </div>
            <form onSubmit={handleUpdate} style={{ paddingTop: '20px' }}>
              {renderFormFields(editForm, setEditForm)}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
                <button type="button" onClick={() => setProdutoEditando(null)} className="btn btn-secondary">Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={salvandoEdicao}>{salvandoEdicao ? 'Salvando...' : 'Salvar Alterações'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
