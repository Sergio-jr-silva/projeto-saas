import React from 'react';
import { Link } from 'react-router-dom';
import { PublicPageLayout } from '../../components/PublicPageLayout';

const h2Style: React.CSSProperties = {
  fontSize: 19,
  fontWeight: 800,
  color: '#0b244f',
  marginTop: 26,
  marginBottom: 10,
};

const ulStyle: React.CSSProperties = {
  paddingLeft: 20,
  margin: '8px 0 14px',
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
};

export const TermosDeUso: React.FC = () => {
  return (
    <PublicPageLayout
      eyebrow="Documentos Legais"
      title="Termos de Uso"
      subtitle="Condições gerais de contratação e utilização da plataforma Nexo Compras."
    >
      <p>
        Estes Termos de Uso regulam o acesso e a utilização do <strong>Nexo Compras</strong>, plataforma SaaS B2B voltada à gestão de compras empresariais, cotações, pedidos, ordens de serviço e relatórios. Ao criar uma conta ou utilizar a plataforma, a empresa contratante e seus usuários declaram ciência e concordância com estas condições.
      </p>

      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, marginTop: 18, fontSize: 14 }}>
        <div><strong>Identificação do serviço:</strong> Nexo Compras (nexoscompras.com.br)</div>
        <div><strong>Canal oficial de atendimento:</strong> <a href="mailto:nexoscomprasoficial@gmail.com" style={{ color: '#2563eb', fontWeight: 600 }}>nexoscomprasoficial@gmail.com</a> (suporte exclusivamente por e-mail)</div>
        <div style={{ color: '#64748b', marginTop: 4 }}>Nota: informações societárias completas serão atualizadas neste documento após a conclusão da formalização empresarial.</div>
      </div>

      <h2 style={h2Style}>1. Identificação e objeto do serviço</h2>
      <p>
        O Nexo Compras disponibiliza ambiente online multiempresa para organização de produtos, fornecedores, cotações, comparação de propostas, pedidos de compra, ordens de serviço, histórico e indicadores de economia.
      </p>

      <h2 style={h2Style}>2. Condições de utilização</h2>
      <ul style={ulStyle}>
        <li>O uso da plataforma destina-se exclusivamente a atividades empresariais e operacionais lícitas.</li>
        <li>É proibido tentar acessar dados de outras empresas, contornar limites técnicos dos planos, realizar engenharia reversa ou comprometer a segurança da infraestrutura.</li>
      </ul>

      <h2 style={h2Style}>3. Cadastro empresarial</h2>
      <ul style={ulStyle}>
        <li>A contratante deve informar dados verdadeiros e atualizados, incluindo razão social, CNPJ válido, e-mail empresarial, telefone com DDD e dados do administrador responsável.</li>
        <li>O administrador é responsável pela criação de usuários internos, atribuição de perfis e guarda das credenciais de acesso.</li>
      </ul>

      <h2 style={h2Style}>4. Responsabilidades do usuário</h2>
      <ul style={ulStyle}>
        <li>Manter a confidencialidade de senhas e tokens de acesso.</li>
        <li>Responder pela veracidade e legalidade dos dados, catálogos, cotações e documentos inseridos em seu ambiente.</li>
      </ul>

      <h2 style={h2Style}>5. Planos e preços</h2>
      <p>
        Os planos disponíveis (Básico, Intermediário e Plus), seus valores mensais e limites operacionais são apresentados na página inicial e na área de assinatura do painel. Os valores e condições vigentes no momento da contratação prevalecem para o ciclo contratado.
      </p>

      <h2 style={h2Style}>6. Período de teste gratuito de 7 dias</h2>
      <p>
        Ao concluir o cadastro, a empresa recebe 7 (sete) dias corridos de teste gratuito com base nos limites do plano selecionado, sem necessidade de pagamento antecipado ou cadastro de cartão de crédito.
      </p>

      <h2 style={h2Style}>7. Pagamentos e renovações</h2>
      <ul style={ulStyle}>
        <li>A contratação após o teste e as renovações mensais são realizadas via Pix, processadas por intermediador de pagamentos autorizado.</li>
        <li>A ativação ou renovação da assinatura ocorre automaticamente após a confirmação do pagamento pelo intermediador.</li>
      </ul>

      <h2 style={h2Style}>8. Cancelamento</h2>
      <p>
        A empresa contratante pode solicitar o cancelamento da assinatura diretamente pela área <strong>Minha assinatura</strong> no painel, observadas as regras do ciclo vigente.
      </p>

      <h2 style={h2Style}>9. Suspensão por inadimplência</h2>
      <p>
        Encerrado o período de teste gratuito ou o ciclo pago sem confirmação de pagamento, o acesso operacional poderá ser suspenso e direcionado à tela de renovação. Os dados cadastrados permanecem preservados durante o bloqueio operacional, sem exclusão automática imediata.
      </p>

      <h2 style={h2Style}>10. Limites dos planos</h2>
      <p>
        Cada plano possui limites específicos de produtos, fornecedores e recursos conforme tabela publicada no momento da contratação. Solicitações de alteração de plano podem ser feitas no painel da empresa.
      </p>

      <h2 style={h2Style}>11. Propriedade intelectual</h2>
      <p>
        O software, marca, interface, código-fonte e materiais institucionais do Nexo Compras são protegidos por direitos de propriedade intelectual. A assinatura concede licença de uso não exclusiva, temporária e intransferível durante a vigência contratual.
      </p>

      <h2 style={h2Style}>12. Limitações de responsabilidade</h2>
      <p>
        O Nexo Compras atua como ferramenta de apoio à gestão de compras, não sendo parte nas negociações comerciais, entregas ou obrigações assumidas entre a empresa contratante e seus fornecedores. Manutenções programadas ou indisponibilidades externas de infraestrutura serão comunicadas e tratadas com prioridade.
      </p>

      <h2 style={h2Style}>13. Atendimento e suporte</h2>
      <p>
        O atendimento e o suporte técnico são prestados exclusivamente por e-mail em{' '}
        <a href="mailto:nexoscomprasoficial@gmail.com" style={{ color: '#2563eb', fontWeight: 600 }}>nexoscomprasoficial@gmail.com</a>. Consulte também nossa página de{' '}
        <Link to="/contato" style={{ color: '#2563eb', fontWeight: 600 }}>Contato</Link>.
      </p>

      <h2 style={h2Style}>14. Alterações dos termos</h2>
      <p>
        Estes Termos podem ser atualizados para refletir melhorias do serviço, ajustes operacionais ou exigências legais. A versão vigente permanecerá sempre acessível nesta página.
      </p>
    </PublicPageLayout>
  );
};
