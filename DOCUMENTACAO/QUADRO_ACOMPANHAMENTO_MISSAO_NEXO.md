# Quadro de Acompanhamento — Missão dos 12 Agentes (Nexo Compras)

**Coordenador Geral:** Nick Fury (CTO)  
**Repositório:** `C:\Users\sergi\OneDrive\Desktop\pedido_compras`  
**Especificação da Missão:** `DOCUMENTACAO\MISSAO_12_AGENTES_NEXO_COMPRAS.md`  
**Status Geral:** **ENTREGAS DOS 11 ESPECIALISTAS CONCLUÍDAS — RELATÓRIOS A, B, C E D CONSOLIDADOS; VALIDAÇÃO FUNCIONAL PENDENTE (PostgreSQL de homologação em 127.0.0.1:5433 indisponível) E PUBLICAÇÃO NÃO AUTORIZADA**

**Relatórios consolidados (Item 14):** `RELATORIO_A_CORRECOES_TECNICAS.md`, `RELATORIO_B_PESQUISA_COMERCIAL.md`, `RELATORIO_C_MARKETING_E_PROSPECCAO.md`, `RELATORIO_D_PRODUTO_E_MONETIZACAO.md`.

---

## 1. Diagnóstico Inicial Consolidado (Parte 2 — Correções de Produção)

1. **Item 1 — Botão "Enviar para fornecedor" nas cotações de serviços (`/servicos/:id`):**
   - **Causa identificada:** Em `CotacaoServicoDetalhe.tsx` (linha 135), o botão só era renderizado quando `cotacao.status === 'Rascunho'`, ficava desabilitado silenciosamente quando `cotacao.fornecedores.length === 0`, não permitia vincular/selecionar fornecedores na tela de detalhe e o endpoint `POST /api/servicos/{id}/enviar` (`ServicosController.cs`) não validava contatos (`Email`/`Telefone`) por fornecedor nem retornava o status individual de quais fornecedores receberam o link e quais falharam.
2. **Item 2 — Separação entre Relatórios, Economias e Indicadores:**
   - **Causa identificada:** Em `App.tsx` (linhas 147–149 e 249–251), as rotas `relatorios`, `economia` e `analise-fornecedores` apontavam todas para o mesmo componente `<Relatorios />`, sem páginas dedicadas para **Relatórios** (`/relatorios`), **Economias** (`/economias`) e **Indicadores** (`/indicadores`).
3. **Item 3 — Remover planos disponíveis da tela de assinatura (`/:slug/assinatura`):**
   - **Causa identificada:** Em `Assinatura.tsx` (linhas 426–633), a página do cliente exibia a seção comercial `"Planos Comerciais Disponíveis"` com grid de planos, seletor Mensal/Anual e botões de contratação/troca de plano.
4. **Item 4 — Restringir Filiais e Unidades ao Administrador Geral:**
   - **Causa identificada:** Em `AppLayout.tsx` (linha 194) o menu do cliente exibia `"Filiais e Unidades"` (`/filiais`), em `App.tsx` (linhas 127 e 229) a rota `filiais` estava aberta para clientes, e no backend `FiliaisController.cs` permitia `TenantAdmin,Buyer,PlatformAdmin` e `TenantController.cs` expunha `GET/POST /api/tenant/branches` para `TenantAdmin`.

---

## 2. Matriz de Delegação aos 11 Especialistas

| ID | Agente | Função | Escopo Delegado | Entregáveis | Status |
|---|---|---|---|---|---|
| **NEXO-BACKEND** | **Tony Stark** | Backend (.NET 8) | Correção de `ServicosController.cs` (envio com validação de contato e retorno por fornecedor), `FiliaisController.cs` + `TenantController.cs` + `AdminController.cs` (RBAC exclusivo Admin Geral) e `RelatoriosController.cs` (economia realizada vs potencial e KPIs) | `NEXO-COMPRAS\backend\Controllers\*.cs` | EM EXECUÇÃO |
| **NEXO-FRONTEND** | **Shuri** | Frontend (React/TS) | Correção de `CotacaoServicoDetalhe.tsx`, separação de `Relatorios.tsx` / `Economias.tsx` / `Indicadores.tsx`, remoção de planos em `Assinatura.tsx`, remoção de `/filiais` do cliente + gestão completa em `AdminFiliais.tsx` e criação da `landing-page/` independente | `NEXO-COMPRAS\frontend\src\**` e `landing-page\**` | EM EXECUÇÃO |
| **NEXO-DB** | **Spock** | Database Engineer | Auditoria de integridade referencial, preservação de filiais/planos/histórico sem reset ou migrations destrutivas e validação de `EconomiaRealizada` | `DOCUMENTACAO\RELATORIO_SPOCK_DATABASE_INTEGRIDADE.md` | EM EXECUÇÃO |
| **NEXO-SEC** | **Elliot Alderson** | Cybersecurity | Auditoria RBAC (`PlatformAdmin`/`AdministradorGeral`), prevenção de IDOR em filiais e isolamento multi-tenant no envio de cotações | `DOCUMENTACAO\RELATORIO_ELLIOT_SEGURANCA_MULTITENANT.md` | EM EXECUÇÃO |
| **NEXO-PM** | **Hermione Granger** | Product Manager | Critérios Dado/Quando/Então das 4 correções, escopo funcional de Relatórios/Economias/Indicadores, estrutura de planos e requisitos da Landing Page | `DOCUMENTACAO\RELATORIO_HERMIONE_PRODUTO_E_FLUXOS.md` | EM EXECUÇÃO |
| **NEXO-UX** | **Edna Moda** | UI/UX Designer | Kit visual SVG do Instagram (`logo`, `foto-perfil`, 8 capas de destaques, templates feed/stories) e diretrizes visuais das 3 telas analíticas + Landing Page | `DOCUMENTACAO\marketing-assets\*.svg` e `DOCUMENTACAO\RELATORIO_EDNA_UX_E_IDENTIDADE_COMERCIAL.md` | EM EXECUÇÃO |
| **NEXO-RESEARCH** | **Sherlock Holmes** | Research & Docs | Estudo comparativo e ranking dos 6 segmentos ideais (Item 6) + Base de prospecção de empresas reais em Recife e RMR com fontes públicas (Item 7) | `DOCUMENTACAO\RELATORIO_SHERLOCK_SEGMENTOS_E_MERCADO.md` e `DOCUMENTACAO\BASE_PROSPECCAO_RECIFE_RMR.{md,csv}` | EM EXECUÇÃO |
| **NEXO-GROWTH** | **Saul Goodman** | Marketing & Growth | Estratégia de Instagram com calendário de 30 dias (Item 8), prospecção direta nos 4 canais (Item 9) e funil comercial com 10 indicadores (Item 10) | `DOCUMENTACAO\RELATORIO_SAUL_MARKETING_E_PROSPECCAO.md` | EM EXECUÇÃO |
| **NEXO-FINANCE** | **Bruce Wayne** | Financeiro | Estrutura de planos, limites, precificação sugerida, custos de infra/atendimento, margem de contribuição e estratégia de conversão (Item 11) | `DOCUMENTACAO\RELATORIO_BRUCE_MONETIZACAO_E_PLANOS.md` | EM EXECUÇÃO |
| **NEXO-DEVOPS** | **Hank Pym** | DevOps / Infra | Procedimento de backup pré-deploy, proteção do SINc, separação Dev/Homolog/Prod e proposta de subdomínio para a Landing Page sem alterar DNS | `DOCUMENTACAO\RELATORIO_HANK_DEVOPS_E_DEPLOY.md` | EM EXECUÇÃO |
| **NEXO-QA** | **Heisenberg / Temperance Brennan** | QA Engineer | Matriz de testes funcionais, de segurança e regressão dos Itens 1, 2, 3, 4 e 12 | `DOCUMENTACAO\RELATORIO_QA_TEMPERANCE_HEISENBERG.md` | EM EXECUÇÃO |
