import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Mail } from 'lucide-react';

interface PublicPageLayoutProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const PublicPageLayout: React.FC<PublicPageLayoutProps> = ({
  eyebrow,
  title,
  subtitle,
  children,
}) => {
  return (
    <div style={{ fontFamily: 'Inter, system-ui, -apple-system, sans-serif', color: '#0f172a', background: '#f8fbff', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(255,255,255,.96)', borderBottom: '1px solid #e8eef6', backdropFilter: 'blur(8px)' }}>
        <div style={{ maxWidth: 1180, margin: '0 auto', padding: '10px 20px', minHeight: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 18 }}>N</div>
            <span style={{ fontWeight: 800, fontSize: 18, color: '#0b244f' }}>NEXO <span style={{ color: '#2563eb' }}>COMPRAS</span></span>
          </Link>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <Link to="/" style={{ color: '#475569', fontWeight: 600, textDecoration: 'none', fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ArrowLeft size={15} /> Voltar ao início
            </Link>
            <Link to="/login" style={{ color: '#0b244f', fontWeight: 700, textDecoration: 'none', fontSize: 14, padding: '8px 10px' }}>Entrar</Link>
            <Link to="/comece-agora" style={{ borderRadius: 999, padding: '10px 18px', fontWeight: 700, fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none', background: '#2563eb', color: '#fff', boxShadow: '0 8px 20px rgba(37,99,235,.22)' }}>
              Começar agora <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      <main style={{ flex: 1, padding: '44px 20px 64px' }}>
        <div style={{ maxWidth: 880, margin: '0 auto' }}>
          <div style={{ marginBottom: 24 }}>
            <span style={{ display: 'inline-block', fontSize: 12, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: '#2563eb', background: '#dbeafe', padding: '4px 12px', borderRadius: 999, marginBottom: 12 }}>
              {eyebrow}
            </span>
            <h1 style={{ fontSize: 'clamp(28px, 4vw, 38px)', fontWeight: 800, color: '#0b244f', lineHeight: 1.15, margin: '0 0 10px' }}>{title}</h1>
            {subtitle && <p style={{ fontSize: 16, color: '#64748b', lineHeight: 1.7, margin: 0 }}>{subtitle}</p>}
          </div>

          <div style={{ background: '#fff', border: '1px solid #e5eaf2', borderRadius: 16, padding: 'clamp(20px, 4vw, 36px)', boxShadow: '0 4px 18px rgba(15,23,42,.04)', lineHeight: 1.75, color: '#334155', fontSize: 15 }}>
            {children}
          </div>
        </div>
      </main>

      <footer style={{ padding: '28px 20px', background: '#fff', borderTop: '1px solid #e5eaf2' }}>
        <div style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', fontSize: 13, color: '#64748b' }}>
          <span>© {new Date().getFullYear()} Nexo Compras. Todos os direitos reservados.</span>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center' }}>
            <Link to="/legal" style={{ color: '#64748b', textDecoration: 'none' }}>Legal</Link>
            <Link to="/termos-de-uso" style={{ color: '#64748b', textDecoration: 'none' }}>Termos de Uso</Link>
            <Link to="/politica-de-privacidade" style={{ color: '#64748b', textDecoration: 'none' }}>Política de Privacidade</Link>
            <Link to="/contato" style={{ color: '#64748b', textDecoration: 'none' }}>Contato</Link>
            <a href="mailto:nexoscomprasoficial@gmail.com" style={{ color: '#2563eb', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
              <Mail size={14} /> nexoscomprasoficial@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
