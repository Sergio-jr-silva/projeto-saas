import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import { CnpjInput } from '../../components/CnpjInput';
import { cleanCnpj, validarCnpj } from '../../utils/cnpj';
import { Check, ArrowRight, Copy, QrCode } from 'lucide-react';

type Plano = { id: string; nome: string; mensalidade: number; maxUsuarios?: number; maxFiliais?: number; maxFornecedores?: number; maxProdutos?: number; maxCotacoesMes?: number };
type Pagamento = { cadastroId: string; status: string; valor: number; pixQrCode: string; pixCopiaECola: string; urlPagamento: string; expiraEm: string; aviso: string };

export const RegisterTenant: React.FC = () => {
  const [params] = useSearchParams();
  const [razaoSocial, setRazaoSocial] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [emailEmpresa, setEmailEmpresa] = useState('');
  const [telefone, setTelefone] = useState('');
  const [adminNome, setAdminNome] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminSenha, setAdminSenha] = useState('');
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [planoId, setPlanoId] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [pagamento, setPagamento] = useState<Pagamento | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    api.get<Plano[]>('/assinaturas/planos').then((res) => {
      const list = Array.isArray(res) ? res : [];
      setPlanos(list);
      const wanted = (params.get('plano') || '').toLowerCase();
      const byName = list.find(p => p.nome.toLowerCase() === wanted);
      setPlanoId(byName?.id || list[0]?.id || '');
    }).catch(() => {
      // fallback: tenta endpoint público
      api.get<Plano[]>('/plans').then((res) => { const list = Array.isArray(res) ? res : []; setPlanos(list); setPlanoId(list[0]?.id || ''); }).catch(() => {});
    });
  }, [params]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setErro(''); setLoading(true);
    if (!validarCnpj(cnpj)) { setErro('O CNPJ informado é inválido. Verifique os números e dígitos verificadores.'); setLoading(false); return; }
    try {
      const res = await api.post<Pagamento>('/auth/register-tenant', {
        razaoSocial, nomeFantasia, cnpj: cleanCnpj(cnpj), email: emailEmpresa, telefone,
        adminNome, adminEmail, adminSenha, planoId: planoId || null,
      });
      setPagamento(res);
    } catch (err: any) {
      setErro(err.message || 'Erro ao cadastrar empresa.');
    } finally { setLoading(false); }
  };

  const copiar = async () => {
    if (!pagamento?.pixCopiaECola) return;
    await navigator.clipboard.writeText(pagamento.pixCopiaECola);
    setCopiado(true); setTimeout(() => setCopiado(false), 2000);
  };

  if (pagamento) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-page)', padding: '24px 12px', display: 'flex', justifyContent: 'center' }}>
        <div style={{ width: '100%', maxWidth: 720 }}>
          <div className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <QrCode size={24} color="var(--blue-primary)" />
              <h1 style={{ fontSize: 24, fontWeight: 800 }}>Pagamento Pix para ativar sua conta</h1>
            </div>
            <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Cadastro recebido. A assinatura só é ativada após a confirmação do pagamento pelo sistema (webhook do provedor). Não feche esta página antes de copiar o Pix.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,260px),1fr))', gap: 20 }}>
              <div style={{ textAlign: 'center' }}>
                {pagamento.pixQrCode ? <img src={pagamento.pixQrCode} alt="QR Code Pix" style={{ maxWidth: 260, width: '100%', border: '1px solid var(--border)', borderRadius: 8 }} /> : <div style={{ padding: 20, background: '#f8fafc', borderRadius: 8 }}>QR Code indisponível.</div>}
              </div>
              <div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Valor</div>
                <div style={{ fontSize: 28, fontWeight: 800, marginBottom: 10 }}>R$ {Number(pagamento.valor || 0).toFixed(2).replace('.', ',')}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Status</div>
                <div style={{ fontWeight: 700, marginBottom: 10 }}>{pagamento.status || 'Pendente'}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Expira em</div>
                <div style={{ marginBottom: 12 }}>{pagamento.expiraEm ? new Date(pagamento.expiraEm).toLocaleString('pt-BR') : '—'}</div>
                <label style={{ fontSize: 12, fontWeight: 700, display: 'block', marginBottom: 6 }}>Pix Copia e Cola</label>
                <textarea readOnly value={pagamento.pixCopiaECola || ''} style={{ width: '100%', minHeight: 90, padding: 10, borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }} />
                <button className="btn btn-primary" onClick={copiar} style={{ marginTop: 10 }}><Copy size={15} /> {copiado ? 'Copiado!' : 'Copiar código Pix'}</button>
              </div>
            </div>
            {pagamento.aviso && <div style={{ marginTop: 16, padding: 12, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, fontSize: 13 }}>{pagamento.aviso}</div>}
            <div style={{ marginTop: 18, padding: 14, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, fontSize: 13 }}>
              Após a confirmação do pagamento, acesse sua conta pelo login: <Link to="/login" style={{ fontWeight: 700, color: 'var(--blue-primary)' }}>Ir para o login</Link>.
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', padding: '24px 12px', display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: 860 }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-main)' }}>Crie sua conta no Nexo Compras</h1>
          <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>Cadastre sua empresa, escolha o plano e conclua o pagamento por Pix para ativar o acesso.</p>
        </div>
        <div className="card">
          {erro && <div style={{ padding: '12px 16px', background: 'var(--red-light)', color: 'var(--red-text)', borderRadius: 8, marginBottom: 16 }}>{erro}</div>}
          <form onSubmit={handleSubmit}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--blue-primary)', borderBottom: '1px solid var(--border-light)', paddingBottom: 8, marginBottom: 16 }}>1. Dados da empresa</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 12 }}>
              <div className="form-group"><label>Razão Social *</label><input required value={razaoSocial} onChange={e => setRazaoSocial(e.target.value)} /></div>
              <div className="form-group"><label>Nome Fantasia</label><input value={nomeFantasia} onChange={e => setNomeFantasia(e.target.value)} /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 12 }}>
              <div className="form-group"><CnpjInput label="CNPJ *" required value={cnpj} onChange={setCnpj} /></div>
              <div className="form-group"><label>E-mail da empresa *</label><input type="email" required value={emailEmpresa} onChange={e => setEmailEmpresa(e.target.value)} /></div>
              <div className="form-group"><label>Telefone / WhatsApp</label><input value={telefone} onChange={e => setTelefone(e.target.value)} /></div>
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--blue-primary)', borderBottom: '1px solid var(--border-light)', paddingBottom: 8, marginTop: 24, marginBottom: 16 }}>2. Administrador da conta</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 12 }}>
              <div className="form-group"><label>Nome completo *</label><input required value={adminNome} onChange={e => setAdminNome(e.target.value)} /></div>
              <div className="form-group"><label>E-mail de login *</label><input type="email" required value={adminEmail} onChange={e => setAdminEmail(e.target.value)} /></div>
              <div className="form-group"><label>Senha *</label><input type="password" required minLength={8} value={adminSenha} onChange={e => setAdminSenha(e.target.value)} /></div>
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--blue-primary)', borderBottom: '1px solid var(--border-light)', paddingBottom: 8, marginTop: 24, marginBottom: 16 }}>3. Plano</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 12, marginBottom: 24 }}>
              {planos.map(p => {
                const selected = planoId === p.id;
                return (
                  <div key={p.id} onClick={() => setPlanoId(p.id)} style={{ border: selected ? '2px solid var(--blue-primary)' : '1px solid var(--border)', background: selected ? 'var(--blue-soft)' : '#fff', borderRadius: 10, padding: 16, cursor: 'pointer' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span style={{ fontWeight: 700 }}>{p.nome}</span>{selected && <span className="badge badge-blue"><Check size={12} /> Selecionado</span>}</div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--blue-primary)', margin: '8px 0' }}>R$ {Number(p.mensalidade || 0).toFixed(2).replace('.', ',')}<span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)' }}>/mês</span></div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.7 }}>
                      • Até {p.maxUsuarios ?? '—'} usuários<br />• {p.maxFiliais ?? '—'} filiais<br />• {p.maxProdutos ? `${Number(p.maxProdutos).toLocaleString('pt-BR')} produtos` : 'Produtos conforme plano'}<br />• {p.maxCotacoesMes ?? '—'} cotações/mês
                    </div>
                  </div>
                );
              })}
              {planos.length === 0 && <div style={{ color: 'var(--text-muted)' }}>Nenhum plano disponível no momento. Tente novamente em instantes.</div>}
            </div>
            <button type="submit" disabled={loading || !planoId} className="btn btn-primary" style={{ width: '100%', padding: 12, fontSize: 16 }}>
              {loading ? 'Gerando cadastro e cobrança Pix...' : 'Continuar para pagamento Pix'} <ArrowRight size={18} />
            </button>
          </form>
          <div style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: 'var(--text-muted)' }}>Já tem uma conta? <Link to="/login" style={{ color: 'var(--blue-primary)', fontWeight: 600 }}>Entrar</Link></div>
        </div>
      </div>
    </div>
  );
};
