import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { AdminFilialItem, TenantSummary } from '../../types';
import { Store, Search, Copy, Check, Building2, Key } from 'lucide-react';

export const AdminFiliais: React.FC = () => {
  const [filiais, setFiliais] = useState<AdminFilialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [copiadoToken, setCopiadoToken] = useState<string | null>(null);
  const [empresas, setEmpresas] = useState<TenantSummary[]>([]);
  const [form, setForm] = useState({ tenantId: '', nome: '', codigo: '', cnpj: '', cidade: '', uf: '' });
  const [salvando, setSalvando] = useState(false);

  const carregarFiliais = async () => {
    try {
      const res = await api.get<AdminFilialItem[]>('/admin/filiais');
      setFiliais(res);
      const tenants = await api.get<TenantSummary[]>('/admin/tenants');
      setEmpresas(tenants);
    } catch (err: any) {
      alert('Erro ao carregar filiais: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarFiliais();
  }, []);

  const copiarToken = (token: string) => {
    navigator.clipboard.writeText(token);
    setCopiadoToken(token);
    setTimeout(() => setCopiadoToken(null), 2000);
  };

  const criarFilial = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.tenantId) return;
    setSalvando(true);
    try {
      await api.post(`/admin/tenants/${form.tenantId}/filiais`, { nome: form.nome, codigo: form.codigo, cnpj: form.cnpj, cidade: form.cidade, uf: form.uf });
      setForm({ tenantId: '', nome: '', codigo: '', cnpj: '', cidade: '', uf: '' });
      await carregarFiliais();
    } catch (err: any) { alert(err.message || 'Não foi possível cadastrar filial.'); }
    finally { setSalvando(false); }
  };

  const filiaisFiltradas = filiais.filter(
    (f) =>
      (f.nome || '').toLowerCase().includes(busca.toLowerCase()) ||
      (f.empresaNome || '').toLowerCase().includes(busca.toLowerCase()) ||
      (f.codigo || '').toLowerCase().includes(busca.toLowerCase()) ||
      (f.cnpj || '').includes(busca)
  );

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)' }}>
          Filiais Globais Cadastradas
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
          Visão unificada de todas as filiais e lojas físicas de clientes, seus tokens de integração e códigos de sincronização.
        </p>
      </div>

      <div className="card">
        <form onSubmit={criarFilial} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10, padding: 16, marginBottom: 18, border: '1px solid var(--border)', borderRadius: 8 }}>
          <strong style={{ gridColumn: '1 / -1' }}>Cadastrar filial para uma empresa</strong>
          <select required value={form.tenantId} onChange={e => setForm({ ...form, tenantId: e.target.value })}><option value="">Selecione a empresa</option>{empresas.map(empresa => <option key={empresa.id} value={empresa.id}>{empresa.nomeFantasia || empresa.razaoSocial}</option>)}</select>
          <input required placeholder="Nome da filial" value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} />
          <input placeholder="Código" value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} />
          <input placeholder="CNPJ" value={form.cnpj} onChange={e => setForm({ ...form, cnpj: e.target.value })} />
          <input placeholder="Cidade" value={form.cidade} onChange={e => setForm({ ...form, cidade: e.target.value })} />
          <input placeholder="UF" maxLength={2} value={form.uf} onChange={e => setForm({ ...form, uf: e.target.value.toUpperCase() })} />
          <button className="btn btn-primary" disabled={salvando || !form.tenantId}>{salvando ? 'Salvando…' : 'Cadastrar filial'}</button>
        </form>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Store size={18} color="var(--blue-primary)" />
            <span style={{ fontWeight: 700, fontSize: '15px' }}>Total: {filiais.length} filiais registradas</span>
          </div>

          <div style={{ width: '100%', maxWidth: '300px', position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '11px', color: 'var(--text-muted)' }} />
            <input
              placeholder="Buscar por filial, empresa ou CNPJ..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{ paddingLeft: '34px', width: '100%', minHeight: '40px' }}
            />
          </div>
        </div>

        {/* TABELA DESKTOP */}
        <div className="table-container desktop-table-view">
          <table>
            <thead>
              <tr>
                <th>Filial / Código</th>
                <th>Empresa Cliente</th>
                <th>CNPJ / Localização</th>
                <th>Token da Filial (FLK)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Carregando filiais...
                  </td>
                </tr>
              ) : filiaisFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    {filiais.length === 0
                      ? 'Nenhuma filial cadastrada na plataforma ainda. Use o cadastro de empresas para provisionar novas lojas.'
                      : 'Nenhuma filial encontrada com os termos de busca informados.'}
                  </td>
                </tr>
              ) : (
                filiaisFiltradas.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{f.nome}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Código ERP: <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{f.codigo}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 500 }}>
                        <Building2 size={14} color="var(--blue-primary)" />
                        {f.empresaNome || 'Empresa'}
                      </div>
                    </td>
                    <td>
                      <div>{f.cnpj || '—'}</div>
                      {(f.cidade || f.uf) && (
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {f.cidade} / {f.uf}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <code style={{ fontSize: '12px', backgroundColor: '#F1F5F9', padding: '3px 6px', borderRadius: '4px' }}>
                          {f.token}
                        </code>
                        <button
                          type="button"
                          onClick={() => copiarToken(f.token)}
                          title="Copiar token"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}
                        >
                          {copiadoToken === f.token ? <Check size={14} color="var(--green)" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${f.ativa ? 'badge-green' : 'badge-red'}`}>
                        {f.ativa ? 'Ativa' : 'Inativa'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* CARDS MOBILE */}
        <div className="mobile-card-view" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
              Carregando filiais...
            </div>
          ) : filiaisFiltradas.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
              Nenhuma filial encontrada.
            </div>
          ) : (
            filiaisFiltradas.map((f) => (
              <div
                key={f.id}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-main)' }}>{f.nome}</span>
                  <span className={`badge ${f.ativa ? 'badge-green' : 'badge-red'}`} style={{ fontSize: '11px' }}>
                    {f.ativa ? 'Ativa' : 'Inativa'}
                  </span>
                </div>

                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Building2 size={14} color="var(--blue-primary)" />
                  <strong>{f.empresaNome || 'Empresa'}</strong> • Cód: <code style={{ fontFamily: 'monospace' }}>{f.codigo}</code>
                </div>

                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  CNPJ: {f.cnpj || '—'} {f.cidade ? `• ${f.cidade}/${f.uf}` : ''}
                </div>

                {f.token && (
                  <div style={{ padding: '8px 10px', backgroundColor: 'var(--bg-page)', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                    <code style={{ fontSize: '11.5px', fontFamily: 'monospace' }}>{f.token}</code>
                    <button
                      type="button"
                      onClick={() => copiarToken(f.token)}
                      className="btn btn-secondary"
                      style={{ minHeight: '34px', padding: '4px 10px', fontSize: '11.5px' }}
                    >
                      {copiadoToken === f.token ? <Check size={14} color="var(--green)" /> : <Copy size={14} />} Copiar
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

