import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, ShieldCheck, Mail, ArrowRight } from 'lucide-react';
import { PublicPageLayout } from '../../components/PublicPageLayout';

export const Legal: React.FC = () => {
  return (
    <PublicPageLayout
      eyebrow="Informações Institucionais"
      title="Informações Legais"
      subtitle="Central de documentos jurídicos, privacidade e canais oficiais do Nexo Compras."
    >
      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, marginBottom: 24 }}>
        <div style={{ fontWeight: 800, color: '#0b244f', marginBottom: 6 }}>Identificação comercial disponível</div>
        <div style={{ fontSize: 14, color: '#334155', lineHeight: 1.7 }}>
          <div><strong>Marca / Plataforma:</strong> Nexo Compras</div>
          <div><strong>Domínio oficial:</strong> nexoscompras.com.br</div>
          <div><strong>Canal oficial de contato:</strong> <a href="mailto:nexoscomprasoficial@gmail.com" style={{ color: '#2563eb', fontWeight: 600 }}>nexoscomprasoficial@gmail.com</a></div>
          <div style={{ color: '#64748b', marginTop: 6 }}>
            A razão social e o CNPJ definitivo serão publicados nesta seção após a conclusão da formalização societária.
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <Link to="/termos-de-uso" style={{ border: '1px solid #e2e8f0', borderRadius: 14, padding: 18, textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#0b244f', marginBottom: 6 }}>
              <FileText size={18} color="#2563eb" /> Termos de Uso
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>Regras de utilização, planos, teste de 7 dias, pagamentos Pix e cancelamento.</p>
          </div>
          <span style={{ color: '#2563eb', fontWeight: 700, fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 4 }}>Ler termos <ArrowRight size={14} /></span>
        </Link>

        <Link to="/politica-de-privacidade" style={{ border: '1px solid #e2e8f0', borderRadius: 14, padding: 18, textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#0b244f', marginBottom: 6 }}>
              <ShieldCheck size={18} color="#2563eb" /> Política de Privacidade
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>Tratamento de dados, segurança, retenção e direitos dos titulares pela LGPD.</p>
          </div>
          <span style={{ color: '#2563eb', fontWeight: 700, fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 4 }}>Ler política <ArrowRight size={14} /></span>
        </Link>

        <Link to="/contato" style={{ border: '1px solid #e2e8f0', borderRadius: 14, padding: 18, textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#0b244f', marginBottom: 6 }}>
              <Mail size={18} color="#2563eb" /> Contato
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>Canal oficial de suporte por e-mail e orientações para abertura de chamados.</p>
          </div>
          <span style={{ color: '#2563eb', fontWeight: 700, fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 4 }}>Ver contato <ArrowRight size={14} /></span>
        </Link>
      </div>
    </PublicPageLayout>
  );
};
