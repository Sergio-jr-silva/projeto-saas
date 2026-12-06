import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, FileText, ShieldCheck } from 'lucide-react';
import { PublicPageLayout } from '../../components/PublicPageLayout';

export const Contato: React.FC = () => {
  return (
    <PublicPageLayout
      eyebrow="Atendimento"
      title="Contato — Nexo Compras"
      subtitle="Canal oficial de suporte técnico, dúvidas comerciais e solicitações de privacidade."
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18, marginBottom: 24 }}>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 14, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#1d4ed8', fontWeight: 800, marginBottom: 8 }}>
            <Mail size={18} /> E-mail oficial de suporte
          </div>
          <p style={{ margin: '0 0 12px', fontSize: 14, color: '#334155' }}>
            O suporte do Nexo Compras é realizado exclusivamente por e-mail para garantir registro, rastreabilidade e segurança no atendimento.
          </p>
          <a
            href="mailto:nexoscomprasoficial@gmail.com"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#2563eb', color: '#fff', padding: '10px 16px', borderRadius: 8, fontWeight: 700, fontSize: 14, textDecoration: 'none' }}
          >
            <Mail size={15} /> nexoscomprasoficial@gmail.com
          </a>
        </div>

        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 14, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0b244f', fontWeight: 800, marginBottom: 8 }}>
            <FileText size={18} /> Orientações para abrir chamado
          </div>
          <ul style={{ paddingLeft: 18, margin: 0, fontSize: 14, color: '#475569', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <li>Informe o nome ou CNPJ da empresa cadastrada.</li>
            <li>Descreva a tela ou operação realizada e o comportamento observado.</li>
            <li>Se possível, inclua o horário aproximado ou captura da mensagem exibida.</li>
            <li>Nunca envie sua senha por e-mail.</li>
          </ul>
        </div>
      </div>

      <div style={{ borderTop: '1px solid #e5eaf2', paddingTop: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', fontSize: 14 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#475569' }}>
          <ShieldCheck size={16} color="#16a34a" /> Clientes autenticados também podem acompanhar chamados em <strong>Ajuda e Suporte</strong> no painel.
        </span>
        <Link to="/legal" style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>Ver informações legais</Link>
      </div>
    </PublicPageLayout>
  );
};
