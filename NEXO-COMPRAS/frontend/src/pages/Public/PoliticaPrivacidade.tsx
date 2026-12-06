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

export const PoliticaPrivacidade: React.FC = () => {
  return (
    <PublicPageLayout
      eyebrow="Privacidade & LGPD"
      title="Política de Privacidade"
      subtitle="Transparência sobre coleta, uso, armazenamento e proteção de dados no Nexo Compras."
    >
      <p>
        Esta Política de Privacidade explica como o <strong>Nexo Compras</strong> trata dados pessoais e empresariais no contexto da plataforma SaaS B2B de gestão de compras, em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD).
      </p>

      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, marginTop: 18, fontSize: 14 }}>
        <div><strong>Plataforma:</strong> Nexo Compras (nexoscompras.com.br)</div>
        <div><strong>Canal de privacidade e suporte:</strong> <a href="mailto:nexoscomprasoficial@gmail.com" style={{ color: '#2563eb', fontWeight: 600 }}>nexoscomprasoficial@gmail.com</a></div>
        <div style={{ color: '#64748b', marginTop: 4 }}>Este documento será revisado e complementado com os dados societários definitivos após a formalização jurídica da empresa.</div>
      </div>

      <h2 style={h2Style}>1. Dados cadastrais</h2>
      <p>Coletamos informações necessárias à criação e gestão da conta, como nome do responsável, e-mail de acesso, telefone com DDD e credenciais protegidas por hash criptográfico.</p>

      <h2 style={h2Style}>2. Dados empresariais</h2>
      <p>Tratamos razão social, nome fantasia, CNPJ, e-mail corporativo, UF e configurações operacionais da empresa contratante para provisionamento do ambiente isolado (multi-tenant).</p>

      <h2 style={h2Style}>3. Dados dos usuários</h2>
      <p>Registramos nome, e-mail corporativo, perfil de acesso e histórico operacional dos usuários autorizados pelo administrador de cada empresa.</p>

      <h2 style={h2Style}>4. Dados de utilização</h2>
      <p>Armazenamos produtos, fornecedores, cotações, propostas, pedidos, ordens de serviço e registros técnicos de acesso (como IP, data/hora e logs de segurança) necessários à auditoria e prevenção a fraudes.</p>

      <h2 style={h2Style}>5. Dados de pagamentos recebidos pelo intermediador</h2>
      <p>
        As cobranças de assinatura via Pix são processadas por intermediador de pagamentos autorizado. O Nexo Compras registra identificadores da cobrança, status, valores e confirmações de pagamento, sem armazenar dados desnecessários de cartão ou credenciais bancárias dos clientes.
      </p>

      <h2 style={h2Style}>6. Finalidades do tratamento</h2>
      <ul style={ulStyle}>
        <li>Executar o contrato de prestação de serviço SaaS e liberar funcionalidades conforme o plano.</li>
        <li>Autenticar usuários, manter o isolamento multi-tenant e prevenir acessos não autorizados.</li>
        <li>Processar assinaturas, cobranças Pix, notificações operacionais e atendimento de suporte.</li>
        <li>Cumprir obrigações legais, fiscais e regulatórias aplicáveis.</li>
      </ul>

      <h2 style={h2Style}>7. Compartilhamento com prestadores de serviços</h2>
      <p>
        Os dados podem ser processados por operadores essenciais à operação da plataforma, incluindo infraestrutura em nuvem, banco de dados, serviço de envio de e-mails transacionais e intermediador de pagamentos Pix, sempre sob dever de confidencialidade e segurança. Não comercializamos dados pessoais.
      </p>

      <h2 style={h2Style}>8. Segurança</h2>
      <p>
        Adotamos criptografia em trânsito (HTTPS/TLS), hash seguro de senhas (BCrypt), controle de acesso por perfil, segregação lógica por empresa (multi-tenant) e monitoramento de eventos de autenticação e webhook.
      </p>

      <h2 style={h2Style}>9. Retenção</h2>
      <p>
        Os dados permanecem armazenados pelo período necessário ao cumprimento das finalidades contratadas, preservação de histórico operacional do cliente e atendimento a prazos legais e regulatórios.
      </p>

      <h2 style={h2Style}>10. Direitos dos titulares (LGPD)</h2>
      <p>
        Nos termos da LGPD, o titular pode solicitar confirmação de tratamento, acesso, correção de dados incompletos ou desatualizados, anonimização, portabilidade, eliminação quando aplicável e informações sobre compartilhamento.
      </p>

      <h2 style={h2Style}>11. Cookies e armazenamento local</h2>
      <p>
        Utilizamos armazenamento técnico estritamente necessário no navegador (como sessão autenticada e seleção temporária de plano) para funcionamento da aplicação, sem rastreamento publicitário de terceiros.
      </p>

      <h2 style={h2Style}>12. Canal de contato para privacidade</h2>
      <p>
        Solicitações relacionadas à privacidade e proteção de dados devem ser enviadas para{' '}
        <a href="mailto:nexoscomprasoficial@gmail.com" style={{ color: '#2563eb', fontWeight: 600 }}>nexoscomprasoficial@gmail.com</a>. Mais detalhes na página de{' '}
        <Link to="/contato" style={{ color: '#2563eb', fontWeight: 600 }}>Contato</Link>.
      </p>
    </PublicPageLayout>
  );
};
