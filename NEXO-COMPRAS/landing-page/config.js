/**
 * NEXO COMPRAS — Configuração da Landing Page
 * - API_URL: base da API (sem barra final). Ex.: "https://api.nexoscompras.com.br"
 * - APP_URL: base do aplicativo web para cadastro/checkout. Ex.: "https://app.nexoscompras.com.br"
 * Deixe em branco para detecção automática no mesmo domínio.
 */
window.NEXO_CONFIG = {
  API_URL: "",
  APP_URL: "",
  SUPPORT_EMAIL: "nexoscomprasoficial@gmail.com",
  PLANS_FALLBACK: [
    {
      nome: "Essencial",
      descricao: "Para organizar compras e cotações com rapidez.",
      destaque: false,
      limites: ["Usuários conforme plano", "Produtos e fornecedores conforme plano", "Cotações e pedidos", "Importação por planilha Excel/CSV", "Suporte por e-mail"],
      cta: "Começar com o Essencial"
    },
    {
      nome: "Crescimento",
      descricao: "Para operações com mais volume e controle de equipe.",
      destaque: true,
      limites: ["Tudo do Essencial", "Mais usuários e filiais", "Ordens de serviço e relatórios avançados", "Indicadores e economias", "Suporte por e-mail com protocolo"],
      cta: "Escolher Crescimento"
    },
    {
      nome: "Empresarial",
      descricao: "Para empresas que precisam de escala e governança.",
      destaque: false,
      limites: ["Tudo do Crescimento", "Maior capacidade operacional", "Gestão de equipe e permissões", "Acompanhamento gerencial", "Condições comerciais sob consulta"],
      cta: "Falar sobre o Empresarial"
    }
  ]
};
