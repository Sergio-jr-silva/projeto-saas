# NEXO COMPRAS — UPGRADES V2: REQUISITOS, CRITÉRIOS DE ACEITE E PLANO DE EXECUÇÃO

| Campo | Valor |
|---|---|
| **Projeto** | Nexo Compras — Upgrades, Atualizações, Modernização Visual e Expansão Comercial (V2) |
| **Fase** | Fase 1 — Diagnóstico e Requisitos |
| **Branch de trabalho** | `feat/nexo-upgrades-expansao` |
| **Responsável** | Hermione Granger (Product Manager) |
| **Revisor / Coordenador** | Nick Fury (CTO) |
| **Data** | 02/12/2026 |
| **Status** | ENTREGUE — PARA REVISÃO |
| **Restrição cumprida** | Inspeção somente leitura do código; nenhum código-fonte alterado; nenhum commit, push ou deploy realizado. |

---

## 1. Sumário Executivo e Diagnóstico do Estado Atual

A inspeção da documentação em `DOCUMENTACAO/`, da landing page em `NEXO-COMPRAS/landing-page/` e do código-fonte em `NEXO-COMPRAS/backend/` e `NEXO-COMPRAS/frontend/` confirmou que parte relevante da fundação já existe e deve ser **reaproveitada para evitar retrabalho**, enquanto há **lacunas objetivas** em todas as frentes da V2:

1. **Produtos (`Preço anterior` — Seção 3):** A entidade `Produto`, o `ProdutosController` e `Produtos.tsx` não possuem o campo `PrecoAnterior`, nem coluna na tabela, nem endpoint `PUT /api/produtos/{id}` ou modal de edição de produto.
2. **Landing Page + Domínio (Seção 4):** Existe uma landing page estática independente (`NEXO-COMPRAS/landing-page/`), porém com **12 seções** (em vez das **8 seções** especificadas para V2), **mockups CSS ilustrativos** (sem capturas reais), **7 campos** no formulário (em vez de **6**), endpoint **desativado** (`config.js` vazio e nenhum endpoint no backend) e sem estudo comparativo de domínio.
3. **Pesquisa de Mercado e Prospecção (Seção 5):** Existem `BASE_PROSPECCAO_RECIFE_RMR.csv` (100 empresas de Recife/RMR), `RELATORIO_SHERLOCK_SEGMENTOS_E_MERCADO.md` e `RELATORIO_SAUL_MARKETING_E_PROSPECCAO.md` (plano de 30 dias), mas **não existe** a planilha `Nexo_Compras_Prospeccao_Comercial.xlsx` (6 abas), faltam dados reais do **interior de Pernambuco** e **Nordeste**, e falta o **plano 30/60/90 dias** consolidado com conformidade LGPD formal.
4. **Padronização Visual (Seção 6):** `Pedidos.tsx` e `PdfDocumentService.cs` ainda seguem o layout legado (`Modelo ProSyst`), `NovaCotacaoServico.tsx` possui 1.041 linhas com estilos inline densos, e `theme.css` carece de um Design System global sóbrio completo.
5. **Responsividade em 11 Resoluções (Seção 7):** `theme.css` cobre apenas 3 breakpoints genéricos (`1024px`, `768px`, `640px`), e várias telas usam larguras e paddings inline que quebram ou comprimem em `320px–430px` e subaproveitam `1600px–1920px`.
6. **Botão `"Aplicar esta recomendação"` (Seção 8):** Em `ComparacaoCotacao.tsx` (linhas 62–66), o clique apenas executa `setEscolhas(...)` em memória local do React — **não existe chamada HTTP nem endpoint no backend** para persistir as escolhas no PostgreSQL, nem feedback visual ou registro de auditoria.
7. **Remoção visual de `TenantAdmin` (Seção 9):** Localizado exatamente em `AppLayout.tsx` (linha 318), onde `{user?.perfil}` é exibido ao lado de `{user?.email}` no cabeçalho superior direito.
8. **Segurança Multi-Tenant e QA (Seções 10 e 11):** Existem auditoria prévia do Elliot (`RELATORIO_ELLIOT_SEGURANCA_MULTITENANT.md`) e baseline de QA do Heisenberg (`RELATORIO_QA_TEMPERANCE_HEISENBERG.md`), que precisam ser estendidos às novas entregas com PostgreSQL ativo para aprovação obrigatória antes de qualquer merge/deploy.

---

## 2. Inventário de Ativos Existentes (Reaproveitamento sem Retrabalho)

| Frente | Ativos já existentes no repositório | Como reaproveitar na V2 |
|---|---|---|
| **Seção 3 (Produtos)** | `Models/OperationModels.cs` (`Produto`), `Controllers/ProdutosController.cs`, `DTOs/AuthAndAdminDtos.cs` (`ProdutoDto`, `CreateProdutoRequest`), `frontend/src/pages/Tenant/Produtos.tsx` | Estender entidade, migration, DTOs, controller e tela de Produtos preservando filtros, paginação, estoque e cálculo de margem. |
| **Seção 4 (Landing Page)** | `NEXO-COMPRAS/landing-page/` (`index.html`, `styles.css`, `script.js`, `config.js`, `privacy.html`, `terms.html`, `assets/logo-comercial.svg`), `DOCUMENTACAO/marketing-assets/` | Reaproveitar identidade visual SVG, estrutura estática desacoplada, máscara de telefone, honeypot, páginas legais e CSS base; adaptar às 8 seções, 6 campos, capturas reais e endpoint seguro. |
| **Seção 5 (Mercado/Comercial)** | `DOCUMENTACAO/BASE_PROSPECCAO_RECIFE_RMR.csv` (100 registros), `BASE_PROSPECCAO_RECIFE_RMR.md`, `RELATORIO_SHERLOCK_SEGMENTOS_E_MERCADO.md`, `RELATORIO_SAUL_MARKETING_E_PROSPECCAO.md` | Aproveitar os 100 leads já validados de Recife/RMR e os roteiros base; expandir pesquisa real para interior de PE e Nordeste, gerar o `.xlsx` de 6 abas e consolidar o plano 30/60/90 dias + LGPD. |
| **Seção 6 (Design/UI)** | `frontend/src/styles/theme.css`, `DOCUMENTACAO/RELATORIO_EDNA_UX_E_IDENTIDADE_COMERCIAL.md`, `Pedidos.tsx`, `PdfDocumentService.cs`, `NovaCotacaoServico.tsx` | Evoluir `theme.css` para Design System sóbrio; refatorar layout do Pedido (tela e PDF) e de Nova Cotação de Serviços sobre a mesma base de dados e APIs. |
| **Seção 7 (Responsividade)** | `theme.css` (drawer mobile, `.page-container-responsive`, `.kpi-grid-responsive`, `.two-col-responsive`), `AppLayout.tsx` | Expandir utilitários e breakpoints para cobrir rigorosamente as 11 resoluções em todas as 7 áreas/telas exigidas. |
| **Seção 8 (Comparação)** | `ComparacaoCotacao.tsx`, `CotacoesController.cs` (`Comparacao`, `Aprovar`), `ComparacaoService.cs`, campo `CotacaoItem.CotacaoFornecedorEscolhidoId` | Reutilizar o cálculo de recomendação de `ComparacaoService` e a coluna `CotacaoFornecedorEscolhidoId` já existente no modelo para persistir a aplicação da recomendação no PostgreSQL. |
| **Seção 9 (Cabeçalho)** | `frontend/src/layouts/AppLayout.tsx` (linha 318) | Ajustar exclusivamente a renderização visual do perfil no cabeçalho sem tocar em `AuthContext` nem no backend. |
| **Seções 10 e 11 (Segurança/QA)** | `RELATORIO_ELLIOT_SEGURANCA_MULTITENANT.md`, `RELATORIO_QA_TEMPERANCE_HEISENBERG.md`, `NexoDbContext.cs`, `TenantContextMiddleware.cs`, `backend.tests/` | Incorporar os novos requisitos à matriz de segurança multi-tenant e à suíte de QA de homologação obrigatória. |

---

## 3. Requisitos Funcionais, Não Funcionais e Critérios de Aceite por Frente

---

### 3.1. Seção 3 — Produtos (`https://nexoscompras.com.br/produtos`) — Coluna "Preço anterior"

#### Problema e Público Afetado
Compradores e gestores (`TenantAdmin`, `Buyer`, `Viewer`) precisam consultar rapidamente o **Preço anterior** do produto ao lado do preço atual para identificar variações de preço e apoiar decisões de cotação. Hoje o campo não existe no banco, na API nem na interface.

#### Requisitos Funcionais (RF-03)
- **RF-03.1 (Persistência):** Adicionar o campo `PrecoAnterior` na entidade `Produto` e na tabela PostgreSQL correspondente, do tipo numérico decimal com 2 casas (`numeric(18,2)`), `NOT NULL DEFAULT 0.00`, com backfill automático para `0.00` em todos os registros existentes.
- **RF-03.2 (Regra de ausência/zero):** Quando o preço anterior for ausente, não informado ou nulo na entrada, o sistema deve persistir e retornar obrigatoriamente `0.00` e exibir `R$ 0,00` na interface. Nunca exibir `null`, `undefined`, vazio, `NaN` ou `-`.
- **RF-03.3 (Preservação do preço atual):** A introdução, leitura ou atualização de `PrecoAnterior` não pode sobrescrever, zerar ou corromper o preço atual (`PrecoVenda` / `UltimoCusto` / `CustoAtual`). Na edição de um produto, se o preço atual for alterado e o usuário não informar manualmente um novo preço anterior, definir regra clara e consistente de atualização/preservação sem perda de dados.
- **RF-03.4 (Listagem):** Exibir a coluna **`Preço anterior`** na tabela da tela de Produtos (`/produtos` e `/:slug/produtos`), alinhada à direita, formatada em moeda BRL com 2 casas decimais (`R$ 0,00`), inclusive em visualização mobile.
- **RF-03.5 (Cadastro e Edição):** Disponibilizar o campo **`Preço anterior`** no modal de cadastro manual e implementar o fluxo de **edição de produto** (`PUT /api/produtos/{id}` + modal na UI) com validação de valores não negativos (`>= 0`, até `999_999_999.99`), preservando o preço atual e aplicando default `0.00` quando vazio.
- **RF-03.6 (Contrato de API e SINc):** Incluir `precoAnterior` (decimal, nunca null) em `ProdutoDto` (`GET /api/produtos`, `GET /api/produtos/{id}`), `CreateProdutoRequest` (`POST /api/produtos`) e `UpdateProdutoRequest` (`PUT /api/produtos/{id}`). Garantir que a sincronização do ERP (`AgentController`) não sobrescreva `PrecoAnterior` com nulo.
- **RF-03.7 (Isolamento Multi-Tenant e Auditoria):** Todas as leituras e edições devem respeitar estritamente `TenantId` (Global Query Filter + RLS) e registrar auditoria (`IAuditService`) nas alterações de preço.

#### Requisitos Não Funcionais (RNF-03)
- **RNF-03.1:** Migration idempotente, sem downtime destrutivo e sem perda de registros existentes.
- **RNF-03.2:** Precisão monetária com `decimal` no C# e `numeric(18,2)` no PostgreSQL (nunca `float`/`double`).
- **RNF-03.3:** Escrita restrita a `TenantAdmin` e `Buyer`; `Viewer` somente leitura.

#### Critérios de Aceite (Dado / Quando / Então)
- **CA-03.1:** **Dado** um produto já existente no banco sem preço anterior cadastrado, **Quando** o usuário acessa `/produtos` ou consulta `GET /api/produtos`, **Então** a API retorna `precoAnterior: 0` (nunca `null`) e a tabela exibe `R$ 0,00` na coluna `Preço anterior`, mantendo intacto o preço atual.
- **CA-03.2:** **Dado** o modal de cadastro de produto, **Quando** o usuário cadastra um produto deixando `Preço anterior` em branco, **Então** o registro é salvo com `0.00` e exibido como `R$ 0,00`.
- **CA-03.3:** **Dado** o modal de edição de produto, **Quando** o usuário informa um `Preço anterior` válido (ex.: `14,50`) e salva, **Então** o valor é persistido no PostgreSQL, exibido como `R$ 14,50`, o preço atual permanece preservado e o evento é registrado em auditoria.
- **CA-03.4:** **Dado** uma tentativa de enviar valor negativo ou de editar um `produtoId` pertencente a outro tenant, **Quando** a requisição chega à API, **Então** a API retorna `400 Bad Request` (valor negativo) ou `404 Not Found` (outro tenant), sem alterar nenhum registro.

---

### 3.2. Seção 4 — Landing Page de Conversão Independente + Análise de Domínio

#### Problema e Público Afetado
Empresas prospectadas (decisores e compradores B2B) precisam de uma página comercial independente, clara, confiável e focada em conversão, sem misturar o site público com a aplicação operacional autenticada.

#### Requisitos Funcionais (RF-04)
- **RF-04.1 (Arquitetura Independente):** Manter a landing page desacoplada do aplicativo SaaS operacional (HTML/CSS/JS estático em `NEXO-COMPRAS/landing-page/`), sem expor dados internos de clientes nem depender de autenticação de tenant.
- **RF-04.2 (Estrutura Obrigatória de 8 Seções):** Reestruturar `index.html` para exatamente **8 seções bem definidas**:
  1. **Hero:** proposta de valor clara, subtítulo objetivo, CTA principal para demonstração e apoio visual real.
  2. **Problemas:** dores reais do processo manual de compras (planilhas, mensagens dispersas, falta de rastreabilidade).
  3. **Como funciona (7 passos):** jornada sequencial real do Nexo Compras em **7 etapas** (ex.: 1. Cadastro/Sincronização de itens e fornecedores → 2. Criação da cotação → 3. Envio de link seguro ao fornecedor → 4. Recebimento estruturado no portal → 5. Mapa comparativo de custo efetivo → 6. Aprovação e geração do Pedido de Compra → 7. Acompanhamento, histórico e relatórios/economias).
  4. **Segmentos:** aderência aos segmentos-alvo (supermercados/mercadinhos, padarias/confeitarias, distribuidoras, autopeças, materiais de construção, manutenção/serviços).
  5. **Demonstração com capturas reais:** substituir os blocos CSS ilustrativos atuais por **capturas reais** do sistema (com dados de demonstração/anonimizados, sem dados privados de clientes reais).
  6. **Formulário comercial (6 campos) → Endpoint seguro:** ajustar o formulário para **exatamente 6 campos comerciais** (ex.: Nome completo, Empresa, Segmento, Cidade/UF, WhatsApp comercial com DDD, Principal dificuldade — ou e-mail comercial conforme fechamento com Saul/Edna) + checkbox de consentimento LGPD + honeypot anti-spam, integrado a um **endpoint backend seguro** (validação server-side, rate limiting, CORS restrito, persistência com timestamp e consentimento, retorno claro de sucesso/erro, bloqueio contra duplo envio).
  7. **FAQ:** perguntas frequentes reais e honestas sobre ERP/SINc, segurança multi-tenant, implantação, demonstração e condições comerciais.
  8. **Rodapé:** identidade visual, links legais (`privacy.html`, `terms.html`), canais oficiais confirmados e copyright.
- **RF-04.3 (Veracidade Comercial):** Proibido inventar depoimentos de clientes, logotipos de clientes inexistentes, números de empresas atendidas ou percentuais fictícios de economia.
- **RF-04.4 (Análise de Domínio):** Produzir documento técnico-comercial comparando 3 estratégias de publicação:
  - **Opção A — Subdomínios** (ex.: `www.nexoscompras.com.br` para landing e `app.nexoscompras.com.br` para o SaaS, ou `comercial.nexoscompras.com.br`).
  - **Opção B — Diretórios no mesmo domínio** (ex.: `nexoscompras.com.br/` para landing e `/app` para SaaS).
  - **Opção C — Domínio independente** (ex.: domínio dedicado para captação comercial).
  A análise deve cobrir SEO, isolamento de cookies/sessões/CORS, impacto em links existentes de tenants (`/:slug`), SSL/DNS, custo e recomendação fundamentada.

#### Requisitos Não Funcionais (RNF-04)
- **RNF-04.1:** Responsividade completa de `320px` a `1920px`, sem overflow horizontal e com tempo de carregamento otimizado (imagens comprimidas WebP/PNG).
- **RNF-04.2:** Endpoint de leads completamente isolado das tabelas de tenants, protegido contra spam (rate limit + honeypot + sanitização contra XSS/injeção) e em conformidade com LGPD.
- **RNF-04.3:** Nenhuma alteração de DNS ou publicação em produção sem aprovação explícita.

#### Critérios de Aceite (Dado / Quando / Então)
- **CA-04.1:** **Dado** o acesso à landing page, **Quando** a página é inspecionada, **Então** contém exatamente as 8 seções obrigatórias, incluindo os 7 passos em "Como funciona", capturas reais do sistema (sem dados reais de clientes) e zero depoimentos ou números inventados.
- **CA-04.2:** **Dado** o formulário comercial com 6 campos, **Quando** o visitante preenche dados válidos, marca o consentimento LGPD e envia, **Então** a requisição `POST` chega ao endpoint seguro, persiste o lead com timestamp e consentimento, retorna sucesso real e previne envios duplicados.
- **CA-04.3:** **Dado** campos inválidos, consentimento desmarcado ou preenchimento do honeypot, **Quando** ocorre submissão, **Então** o envio é bloqueado com feedback claro (ou descartado silenciosamente no caso do honeypot) sem gravar lixo no banco.
- **CA-04.4:** **Dado** a entrega da análise de domínio, **Quando** revisada pelo CTO/usuário, **Então** apresenta comparativo objetivo entre subdomínios, diretórios e domínio independente, com riscos, pré-requisitos e recomendação clara.

---

### 3.3. Seção 5 — Pesquisa de Mercado Real, Planilha 6 Abas, Plano 30/60/90 Dias, Roteiros e LGPD

#### Problema e Público Afetado
A expansão comercial precisa de base real e auditável além de Recife/RMR (incluindo interior de Pernambuco e polos estratégicos do Nordeste), organizada em uma planilha operacional pronta para uso e acompanhada de um plano tático 30/60/90 dias em conformidade com a LGPD.

#### Requisitos Funcionais (RF-05)
- **RF-05.1 (Pesquisa de Mercado Real):** Expandir a pesquisa já existente de Recife/RMR (`BASE_PROSPECCAO_RECIFE_RMR.csv`, 100 empresas) com empresas reais e publicamente verificáveis do **interior de Pernambuco** (ex.: Caruaru, Petrolina, Garanhuns, Santa Cruz do Capibaribe, Vitória de Santo Antão) e **outros polos do Nordeste** (ex.: João Pessoa, Natal, Maceió, Fortaleza, Salvador), registrando fonte pública verificável de cada registro. Proibido inventar empresas, telefones, e-mails ou CNPJs.
- **RF-05.2 (Planilha `Nexo_Compras_Prospeccao_Comercial.xlsx` — 6 Abas):** Gerar arquivo Excel formatado e pronto para operação comercial contendo **6 abas estruturadas**:
  1. `Resumo_Executivo` (visão consolidada por região, segmento e prioridade — usando fórmulas dinâmicas sobre os dados reais, sem números inventados).
  2. `Leads_Recife_RMR` (base validada de Recife e Região Metropolitana).
  3. `Leads_Interior_PE` (base pesquisada e verificada do interior de Pernambuco).
  4. `Leads_Nordeste` (base pesquisada e verificada de outros polos do Nordeste).
  5. `Roteiros_e_Cadencia` (scripts de abordagem inicial, follow-up, tratamento de objeções e canais).
  6. `Controle_Funil_LGPD` (colunas de acompanhamento de status de contato, base legal, registro de opt-out e governança de dados).
- **RF-05.3 (Plano Comercial 30/60/90 Dias):** Consolidar cronograma objetivo por fase (Dias 1–30: estruturação, ativação de canais e primeiros contatos em Recife/RMR; Dias 31–60: cadência ativa, demonstrações e expansão para interior de PE; Dias 61–90: escala para polos do Nordeste, revisão de objeções reais e otimização de funil), definindo metas de **atividade** (esforço) sem fabricar taxas históricas de conversão.
- **RF-05.4 (Roteiros e Conformidade LGPD):** Padronizar roteiros B2B (WhatsApp, e-mail, telefone/visita, Instagram Direct) e documentar regras de LGPD: uso exclusivo de dados empresariais públicos/institucionais, identificação clara do remetente, finalidade legítima, canal simples de descadastro (*opt-out*), política de retenção e proibição de compra de listas ilícitas.

#### Requisitos Não Funcionais (RNF-05)
- **RNF-05.1:** 100% dos registros na planilha devem conter coluna de fonte pública verificável e data de coleta.
- **RNF-05.2:** Nenhuma mensagem real será enviada a terceiros durante a fase de pesquisa e planejamento.

#### Critérios de Aceite (Dado / Quando / Então)
- **CA-05.1:** **Dado** o arquivo `Nexo_Compras_Prospeccao_Comercial.xlsx`, **Quando** aberto em Excel/LibreOffice, **Então** exibe exatamente as 6 abas nomeadas, sem erros de fórmula, com dados reais de Recife/RMR, interior de PE e Nordeste e coluna de fonte preenchida em 100% das linhas.
- **CA-05.2:** **Dado** o documento do plano 30/60/90 dias e roteiros, **Quando** revisado, **Então** distingue claramente metas de atividade de resultados reais, contém roteiros por canal e inclui diretrizes práticas de conformidade LGPD e opt-out.

---

### 3.4. Seção 6 — Padronização Visual com Edna Moda

#### Problema e Público Afetado
O sistema apresenta inconsistência visual entre telas antigas (com referências legadas como `"Modelo ProSyst"` e estilos inline extensos) e telas mais recentes, prejudicando a clareza operacional e a percepção de maturidade corporativa do produto.

#### Requisitos Funcionais (RF-06)
- **RF-06.1 (Pedido de Compra — Organização inspirada na NF-e Modelo 55):** Redesenhar a visualização detalhada em `Pedidos.tsx` e o documento imprimível/PDF em `PdfDocumentService.cs` seguindo a clareza estrutural de quadros/blocos da **NF-e modelo 55**:
  - **Bloco 1 — Cabeçalho / Identificação do Documento:** Logo da empresa (vazio se não cadastrada), título `PEDIDO DE COMPRA`, número sequencial (`PED-YYYY-NNNN`), data de emissão, previsão de entrega e status.
  - **Bloco 2 — Dados do Comprador (Emitente):** Razão social, CNPJ, IE (se houver), endereço completo, telefone, e-mail e comprador responsável.
  - **Bloco 3 — Dados do Fornecedor (Destinatário):** Razão social/fantasia, CNPJ, contato/vendedor, telefone/WhatsApp, endereço completo.
  - **Bloco 4 — Condições Comerciais e Entrega:** Condição de pagamento, modalidade de frete (CIF/FOB), valor de frete, outras despesas, prazo/previsão de entrega.
  - **Bloco 5 — Quadro de Itens:** Tabela limpa com código, descrição, unidade, quantidade, valor unitário, desconto, valor total do item (alinhamento numérico rigoroso à direita).
  - **Bloco 6 — Totais do Pedido:** Subtotal, descontos, frete/despesas e **Valor Total do Pedido** em destaque sóbrio.
  - **Bloco 7 — Observações e Aprovação:** Observações comerciais e campo de assinatura/aprovação.
  - **Exclusões obrigatórias:** **NÃO** incluir elementos fiscais desnecessários (chave de acesso de 44 dígitos, código de barras DANFE, protocolo de autorização SEFAZ, quadro de cálculo tributário complexo de DANFE, nem menções legadas como `"Modelo ProSyst"`).
- **RF-06.2 (Nova Cotação de Serviços — `/:slug/servicos/nova`, ex.: `/binhos/servicos/nova`):** Reorganizar visualmente `NovaCotacaoServico.tsx` em blocos claros e escaneáveis (1. Identificação e Prazos, 2. Escopo e Motivação, 3. Local de Execução, 4. Requisitos e Condições, 5. Critérios Ponderados com indicador claro da soma = 100%, 6. Atividades do Escopo, 7. Seleção de Fornecedores e Resumo), substituindo estilos inline redundantes por classes do Design System sem quebrar nenhuma validação ou payload da API.
- **RF-06.3 (Design System Global Sóbrio):** Consolidar em `theme.css` (e guia visual da Edna Moda) tokens corporativos sóbrios: paleta neutra/profissional, escala tipográfica, espaçamentos, superfícies/bordas, botões, badges de status, tabelas com números tabulares (`tabular-nums`), inputs e modais consistentes em todo o aplicativo.

#### Requisitos Não Funcionais (RNF-06)
- **RNF-06.1:** Contraste mínimo WCAG AA (≥ 4.5:1 para texto normal) em toda a interface e legibilidade limpa em impressão A4 (retrato) no PDF do Pedido de Compra.
- **RNF-06.2:** Zero quebra de contratos de API ou regressão nos fluxos de criação de cotação de serviço e emissão/impressão de pedidos.

#### Critérios de Aceite (Dado / Quando / Então)
- **CA-06.1:** **Dado** um Pedido de Compra existente, **Quando** o usuário abre o detalhe na tela ou gera o PDF (`/api/pedidos/{id}/pdf`), **Então** o documento apresenta os blocos organizados inspirados na NF-e modelo 55, sem elementos fiscais desnecessários (sem chave/DANFE/SEFAZ) e sem a string `"Modelo ProSyst"`.
- **CA-06.2:** **Dado** o acesso a `/binhos/servicos/nova` (ou `/:slug/servicos/nova`), **Quando** o usuário preenche e cria uma cotação de serviço, **Então** a tela exibe hierarquia visual sóbria, alinhada ao Design System global, mantendo todas as validações e o envio funcional intacto.
- **CA-06.3:** **Dado** a navegação pelas telas principais do sistema, **Quando** inspecionados botões, cabeçalhos, tabelas, badges e formulários, **Então** utilizam os mesmos tokens de cor, tipografia, borda e espaçamento definidos no Design System global.

---

### 3.5. Seção 7 — Responsividade Completa nas 11 Resoluções

#### Problema e Público Afetado
Compradores e gestores acessam o Nexo Compras tanto em celulares compactos quanto em tablets, notebooks corporativos e monitores Full HD. Quebras de layout, overflow horizontal ou botões inacessíveis comprometem o uso diário.

#### Requisitos Funcionais (RF-07)
- **RF-07.1 (Matriz das 11 Resoluções Obrigatórias):** Garantir adaptação limpa, sem rolagem horizontal indesejada na página (`document.documentElement.scrollWidth <= window.innerWidth`), sem sobreposição de elementos e sem corte de texto/botões em:
  - **Mobile:** `320px`, `360px`, `390px`, `430px`
  - **Tablet:** `768px`, `1024px`
  - **Desktop:** `1280px`, `1366px`, `1440px`, `1600px`, `1920px`
- **RF-07.2 (Escopo Obrigatório de Telas):** Aplicar e validar a responsividade nas 7 áreas/telas:
  1. **Nova cotação** (`NovaCotacao.tsx`)
  2. **Cotações em andamento** (`CotacoesEmAndamento.tsx`)
  3. **Comparação** (`ComparacaoLista.tsx` e `ComparacaoCotacao.tsx`)
  4. **Pedidos** (`Pedidos.tsx`, incluindo modal de detalhes)
  5. **Histórico** (`Historico.tsx`)
  6. **Todas as abas/telas de Serviços** (`NovaCotacaoServico.tsx`, `CotacoesServicoLista.tsx`, `CotacaoServicoDetalhe.tsx`, `ComparacaoServico.tsx`, `OrdensServicoLista.tsx`)
  7. **Dashboard** (`Dashboard.tsx`)
- **RF-07.3 (Padrões de Adaptação):**
  - Em `320px–430px`: drawer lateral funcional, cards empilhados em 1 coluna, botões de ação com área de toque ≥ 44px, tabelas convertidas em cards ou contidas em wrapper com rolagem horizontal interna controlada, modais ajustados à viewport.
  - Em `768px–1024px`: grids em 2 colunas, barras de filtro com quebra limpa (`flex-wrap`), navegação lateral em drawer ou colapsada sem esmagar conteúdo.
  - Em `1280px–1920px`: aproveitamento proporcional de largura (sem conteúdo excessivamente estreito ou distorcido em `1600px`/`1920px`), cabeçalhos e colunas de tabela bem distribuídos.

#### Requisitos Não Funcionais (RNF-07)
- **RNF-07.1:** Zero erros de console relacionados a layout e zero elementos cortados ou inacessíveis por toque/teclado em qualquer uma das 11 larguras.

#### Critérios de Aceite (Dado / Quando / Então)
- **CA-07.1:** **Dado** cada uma das 7 áreas/telas listadas em RF-07.2, **Quando** renderizadas nas 11 resoluções (`320, 360, 390, 430, 768, 1024, 1280, 1366, 1440, 1600, 1920px`), **Então** não há overflow horizontal na janela principal, todos os botões/campos/filtros/modais permanecem visíveis e clicáveis, e os dados mantêm legibilidade.
- **CA-07.2:** **Dado** o uso em `320px` e `360px` (pior caso mobile), **Quando** o usuário abre formulários (`NovaCotacao`, `NovaCotacaoServico`), tabelas (`Comparacao`, `Pedidos`, `Historico`) ou modais, **Então** não há sobreposição de textos, inputs cortados nem bloqueio de ações primárias.

---

### 3.6. Seção 8 — Correção do Botão `"Aplicar esta recomendação"` em `/cotacoes/{id}/comparacao`

#### Problema e Causa Raiz Confirmada no Código
Em `ComparacaoCotacao.tsx` (linhas 62–66 e 243–245), o botão **`Aplicar Esta Recomendação`** chama apenas `setEscolhas(comparativo.recomendacao.escolhas)` em memória local do React:
- Não existe chamada ao backend;
- Nada é salvo no PostgreSQL (ao recarregar a página, o estado se perde);
- Como o `useEffect` já pré-preenche `escolhas` com `res.recomendacao.escolhas` ao carregar a tela, o usuário clica no botão e **nada acontece visivelmente**;
- Não há proteção de status (`Aprovada`/`Cancelada`), bloqueio contra duplo clique nem registro de auditoria;
- Adicionalmente, `ComparacaoCotacao.tsx` usa `navigate('/cotacoes')`, `navigate('/pedidos')` e `navigate('/cotacoes/${id}')` sem respeitar o prefixo `/:slug` do tenant.

#### Requisitos Funcionais (RF-08)
- **RF-08.1 (Endpoint Backend + Persistência PostgreSQL):** Criar endpoint autenticado no `CotacoesController` (ex.: `POST /api/cotacoes/{id}/aplicar-recomendacao`, restrito a `[Authorize(Roles = "TenantAdmin,Buyer")]`) que:
  1. Carrega a cotação completa do tenant autenticado (isolamento multi-tenant obrigatório).
  2. Valida que a cotação existe (`404`), está `Aberta` (`400` se `Aprovada`/`Cancelada`) e possui propostas/recomendação válida (`400` caso contrário).
  3. Calcula a recomendação oficial via `ComparacaoService.Comparar(...)` no servidor (não confiar cegamente em payload do cliente).
  4. Persiste `CotacaoItem.CotacaoFornecedorEscolhidoId` no PostgreSQL dentro de transação para cada item da recomendação.
  5. Registra evento de auditoria (`RecomendacaoAplicada`) via `IAuditService` com ator, data/hora, tipo de recomendação e resumo das escolhas.
  6. Retorna o `ComparacaoDto` atualizado (com `escolhas` refletindo o estado persistido no banco).
- **RF-08.2 (Comportamento Frontend):** Em `ComparacaoCotacao.tsx`:
  1. Ao clicar em **`Aplicar esta recomendação`**, disparar `POST /api/cotacoes/{id}/aplicar-recomendacao` com estado de carregamento (`loading`) e botão desabilitado contra duplo clique.
  2. Atualizar o estado da tela com a resposta real do backend (escolhas selecionadas na grade, totais e economia recalculados).
  3. Exibir feedback visual claro e não intrusivo (banner/toast de confirmação ou mensagem de erro recuperável — substituindo `alert()`).
  4. Ocultar ou desabilitar o botão quando a cotação já estiver `Aprovada` ou `Cancelada` ou quando não houver recomendação.
  5. Ao recarregar a tela (`GET /api/cotacoes/{id}/comparacao`), priorizar `res.escolhas` salvas no banco sobre o fallback automático, garantindo persistência real.
  6. Corrigir navegações internas de `ComparacaoCotacao.tsx` para preservar o prefixo `/:slug` quando presente na URL.

#### Requisitos Não Funcionais (RNF-08)
- **RNF-08.1:** Operação idempotente (aplicar a recomendação mais de uma vez sobre a mesma cotação aberta resulta no mesmo estado consistente sem duplicar dados).
- **RNF-08.2:** Tempo de resposta adequado e isolamento rigoroso por `TenantId`.

#### Critérios de Aceite (Dado / Quando / Então)
- **CA-08.1:** **Dado** uma cotação `Aberta` com propostas válidas em `/cotacoes/{id}/comparacao` (ou `/:slug/cotacoes/{id}/comparacao`), **Quando** o usuário clica em `"Aplicar esta recomendação"`, **Então** o frontend chama o endpoint backend, exibe loading, atualiza os itens selecionados e os totais, exibe confirmação visual e grava `CotacaoFornecedorEscolhidoId` no PostgreSQL.
- **CA-08.2:** **Dado** que a recomendação foi aplicada com sucesso, **Quando** o usuário recarrega a página (F5), **Então** as escolhas aplicadas continuam selecionadas exatamente como gravadas no PostgreSQL.
- **CA-08.3:** **Dado** uma cotação já `Aprovada` ou `Cancelada`, **Quando** o usuário acessa a tela ou chama o endpoint diretamente, **Então** o botão fica indisponível na UI e o backend recusa com `400 Bad Request`.
- **CA-08.4:** **Dado** um usuário `Viewer` ou um usuário de outro tenant tentando chamar o endpoint, **Quando** a requisição chega ao backend, **Então** retorna `403 Forbidden` (Viewer) ou `404 Not Found` (outro tenant) sem alterar o banco.

---

### 3.7. Seção 9 — Remoção Exclusiva do Texto `TenantAdmin` do Cabeçalho do Perfil

#### Problema e Localização Exata
Em `NEXO-COMPRAS/frontend/src/layouts/AppLayout.tsx` (linha 318), o cabeçalho superior direito exibe `{user?.email} • <strong>{user?.perfil}</strong>`, expondo o identificador técnico `TenantAdmin` para usuários clientes.

#### Requisitos Funcionais (RF-09)
- **RF-09.1 (Alteração Exclusivamente Visual):** Remover apenas a renderização do texto `TenantAdmin` (e o separador `•` associado quando oculto) no cabeçalho do perfil em `AppLayout.tsx`.
- **RF-09.2 (Preservação Integral de Autorização):** **NÃO** alterar `AuthContext.tsx`, payload/claims JWT, `user.perfil`, rotas protegidas, menus condicionais, controllers backend, atributos `[Authorize(Roles = "TenantAdmin,...")]` ou banco de dados.

#### Critérios de Aceite (Dado / Quando / Então)
- **CA-09.1:** **Dado** um usuário autenticado com perfil `TenantAdmin`, **Quando** acessa qualquer tela autenticada do sistema, **Então** o cabeçalho do perfil exibe nome e e-mail do usuário **sem** o texto `TenantAdmin` e **sem** separador `•` sobrando.
- **CA-09.2:** **Dado** o mesmo usuário `TenantAdmin`, **Quando** executa ações administrativas do tenant (criar produtos, aprovar cotações, gerenciar usuários do tenant), **Então** todas as permissões, JWT e verificações de role funcionam exatamente como antes.

---

### 3.8. Seções 10 e 11 — Segurança Multi-Tenant e Aprovação Obrigatória de QA (Heisenberg)

#### Requisitos de Segurança Multi-Tenant (RF-10 / RNF-10)
- **SEC-V2-01 (Isolamento de Dados):** Toda query e mutação das frentes V2 (`Produtos`, `Aplicar recomendação`, `Pedidos`) deve operar estritamente sob `TenantId` derivado do JWT/contexto autenticado, nunca aceitando `tenantId` arbitrário de query/body/header para clientes.
- **SEC-V2-02 (RBAC):**
  - `Produtos`: leitura para `TenantAdmin,Buyer,Viewer,PlatformAdmin`; escrita (`POST`, `PUT`) apenas `TenantAdmin,Buyer`.
  - `Aplicar recomendação`: apenas `TenantAdmin,Buyer`.
  - `TenantAdmin` no cabeçalho: remoção exclusivamente cosmética no frontend; zero afrouxamento de autorização.
- **SEC-V2-03 (Endpoint Público de Leads — Landing Page):** Isolado de dados de tenants, sem acesso a tabelas multi-tenant de clientes, com validação rigorosa, proteção anti-spam (rate limiting + honeypot), CORS explícito apenas para origens aprovadas e registro de consentimento LGPD.
- **SEC-V2-04 (Pendências Prévias do Elliot):** Garantir que nenhuma alteração da V2 reintroduza ou agrave os achados já mapeados em `RELATORIO_ELLIOT_SEGURANCA_MULTITENANT.md`.

#### Requisitos de Qualidade e Gate Obrigatório de QA (RF-11)
- **QA-V2-01 (Gate Obrigatório):** Nenhuma entrega da V2 pode ir para merge em `main` ou deploy sem parecer **`APROVADO`** do Heisenberg com evidências executáveis.
- **QA-V2-02 (Banco Real de Testes):** Executar a suíte `dotnet test` com PostgreSQL ativo (resolver a indisponibilidade local em `127.0.0.1:5433` registrada no relatório anterior).
- **QA-V2-03 (Cobertura Mínima Obrigatória):**
  - Testes de integração/API para `PrecoAnterior` (null→0,00, preservação de preço atual, multi-tenant, RBAC) e `POST /api/cotacoes/{id}/aplicar-recomendacao` (persistência real no PostgreSQL, reload, cotação encerrada, IDOR/RBAC).
  - Validação visual/E2E da matriz das **11 resoluções** nas **7 áreas/telas** (Seção 7) com evidência de zero overflow horizontal.
  - Validação do Pedido de Compra (tela + PDF estilo NF-e 55 sem elementos fiscais), Nova Cotação de Serviços, remoção visual de `TenantAdmin` mantendo permissões, e Landing Page (8 seções, 6 campos, endpoint seguro, sem dados inventados).
  - Revisão de integridade da planilha `Nexo_Compras_Prospeccao_Comercial.xlsx` (6 abas, fórmulas, fontes públicas verificáveis).

---

## 4. Matriz de Rastreabilidade (Existente vs. A Criar / Corrigir)

| Seção | Entrega | Estado Atual no Repositório | O que precisa ser Criado / Corrigido | Responsáveis Sugeridos |
|---|---|---|---|---|
| **3** | Produtos — Coluna `Preço anterior` | **Inexistente.** `Produto`, `ProdutoDto`, `ProdutosController` e `Produtos.tsx` não têm o campo nem edição completa de produto. | Criar coluna `PrecoAnterior` (`numeric(18,2) NOT NULL DEFAULT 0.00`) + migration/backfill; incluir no DTO/POST; criar `PUT /api/produtos/{id}`; adicionar coluna `Preço anterior` (`R$ 0,00`) e cadastro/edição em `Produtos.tsx`; ajustar SINc (`AgentController`) se aplicável. | Spock (DB), Tony (Backend), Shuri (Frontend) |
| **4** | Landing Page (8 seções, 6 campos, capturas reais, endpoint seguro) + Análise de Domínio | **Parcial.** `landing-page/` existe com 12 seções, mockups CSS, 7 campos, `config.js` vazio e sem endpoint backend nem análise de domínio. | Reestruturar para 8 seções (com 7 passos e capturas reais); ajustar formulário para 6 campos + LGPD; criar endpoint público seguro no backend; redigir análise de domínio (subdomínios vs. diretórios vs. domínio independente). | Edna (UI/UX), Shuri (Landing), Tony (Endpoint), Elliot (Segurança), Hank (Domínio/Infra), Saul (Copy) |
| **5** | Pesquisa Real (Recife/RMR, Interior PE, Nordeste) + `.xlsx` 6 abas + Plano 30/60/90 + LGPD | **Parcial.** Existe CSV de 100 leads de Recife/RMR e plano de 30 dias; faltam Interior PE, Nordeste, `.xlsx` de 6 abas e plano 30/60/90 + LGPD. | Pesquisar empresas reais (Interior PE + Nordeste) com fonte verificável; gerar `Nexo_Compras_Prospeccao_Comercial.xlsx` (6 abas); consolidar plano 30/60/90 dias, roteiros e seção LGPD. | Sherlock (Pesquisa/Dados), Saul (Plano/Roteiros), Bruce/Hermione (Revisão) |
| **6** | Padronização Visual (Pedido NF-e 55, `/servicos/nova`, Design System) | **Parcial/Legado.** `Pedidos.tsx` e `PdfDocumentService.cs` usam layout legado (`Modelo ProSyst`); `NovaCotacaoServico.tsx` tem 1041 linhas inline; `theme.css` é básico. | Definir Design System sóbrio; redesenhar Pedido de Compra (tela + PDF estilo NF-e 55 sem elementos fiscais); refatorar visual de `NovaCotacaoServico.tsx`; padronizar tokens em `theme.css`. | Edna (Design System/Layouts), Shuri (Frontend), Tony (`PdfDocumentService.cs`) |
| **7** | Responsividade nas 11 resoluções em 7 áreas/telas | **Parcial.** `theme.css` só cobre `1024/768/640px`; telas têm estilos inline que falham em `320–430px` e não otimizam `1600–1920px`. | Auditar e corrigir CSS/layout das 7 áreas (incluindo todas as abas de serviços) em `320, 360, 390, 430, 768, 1024, 1280, 1366, 1440, 1600, 1920px`. | Edna (Specs), Shuri (Frontend), Heisenberg (QA) |
| **8** | Botão `"Aplicar esta recomendação"` em `/cotacoes/{id}/comparacao` | **Quebrado (somente estado local).** `ComparacaoCotacao.tsx:62-66` só chama `setEscolhas`; não existe endpoint backend nem persistência no PostgreSQL. | Criar `POST /api/cotacoes/{id}/aplicar-recomendacao` (persistindo `CotacaoFornecedorEscolhidoId` + auditoria + RBAC/tenant); conectar frontend com loading, feedback, bloqueio de status e correção de rotas `/:slug`. | Tony (Backend), Shuri (Frontend), Spock (Validação DB) |
| **9** | Remover texto `TenantAdmin` do cabeçalho do perfil | **Pendente.** `AppLayout.tsx:318` renderiza `{user?.perfil}` literalmente no cabeçalho. | Remover apenas a exibição visual de `TenantAdmin` (e separador `•`) em `AppLayout.tsx`, preservando 100% do JWT/role/permissões. | Shuri (Frontend) |
| **10–11** | Segurança Multi-Tenant + QA Obrigatório | **Baseline parcial.** Auditoria prévia do Elliot e plano do Heisenberg existem, mas testes de integração estavam bloqueados sem PostgreSQL local. | Revisar segurança de todas as novas rotas/campos; subir PostgreSQL de testes; executar suíte completa (API, multi-tenant, 11 resoluções, landing, planilha) e emitir parecer final. | Elliot (Segurança), Hank (Ambiente DB/CI), Heisenberg (QA) |

---

## 5. Dependências entre Frentes e Sequenciamento Sugerido

```mermaid
flowchart TD
    F1["Fase 1: Requisitos e Plano (Hermione)"] --> DB["Seção 3 DB: Migration PrecoAnterior (Spock)"]
    F1 --> DS["Seção 6 Design: Design System + Pedido NF-e 55 + /servicos/nova (Edna)"]
    F1 --> S8B["Seção 8 Backend: Endpoint Aplicar Recomendação (Tony)"]
    F1 --> S9["Seção 9 Frontend: Ocultar texto TenantAdmin (Shuri)"]
    F1 --> S5["Seção 5 Comercial: Pesquisa PE/NE + XLSX 6 abas + Plano 30/60/90 (Sherlock/Saul)"]
    F1 --> S4D["Seção 4 Domínio: Análise de Domínio + Endpoint Leads (Hank/Tony)"]

    DB --> S3B["Seção 3 Backend: ProdutosController + DTOs + PUT (Tony)"]
    S3B --> S3F["Seção 3 Frontend: Coluna Preço Anterior + Edição (Shuri)"]

    S8B --> S8F["Seção 8 Frontend: ComparacaoCotacao + persistência (Shuri)"]

    DS --> S6F["Seção 6 Implementação: Pedido NF-e 55 tela/PDF + /servicos/nova + theme.css (Shuri/Tony)"]
    S6F --> S7["Seção 7: Responsividade nas 11 resoluções nas 7 áreas (Shuri)"]
    S3F --> S7
    S8F --> S7

    S7 --> CAP["Capturas reais do sistema modernizado"]
    CAP --> S4L["Seção 4 Landing Page: 8 seções + 6 campos + Endpoint seguro (Edna/Shuri)"]
    S4D --> S4L

    S4L --> SEC["Seção 10: Auditoria Segurança Multi-Tenant + Endpoint Público (Elliot)"]
    S7 --> SEC
    S9 --> SEC
    SEC --> QA["Seção 11: QA Obrigatório + Regressão + 11 Resoluções (Heisenberg)"]
    S5 --> QA
```

### Principais Dependências Críticas
1. **Spock → Tony → Shuri (Seção 3):** a migration de `PrecoAnterior` precede a atualização do `ProdutosController` e da tela `Produtos.tsx`.
2. **Edna → Shuri/Tony → Seção 7 (Seções 6 → 7):** o Design System sóbrio, o novo Pedido de Compra e a reorganização de `NovaCotacaoServico.tsx` devem ser fechados antes do ajuste fino das 11 resoluções para evitar retrabalho de CSS.
3. **Seções 6 e 7 → Capturas reais → Landing Page (Seção 4):** as capturas reais da Seção 4 devem ser tiradas **após** a padronização visual (Seção 6) e remoção do texto `TenantAdmin` (Seção 9), garantindo que a landing page exiba o produto já modernizado.
4. **Tony/Elliot → Landing Page (Seção 4):** o endpoint seguro de leads e as diretrizes CORS/LGPD devem estar definidos antes da integração final de `script.js`/`config.js`.
5. **Elliot + Heisenberg (Seções 10 e 11):** revisão de segurança e QA com PostgreSQL ativo são **gate obrigatório** antes de qualquer merge ou deploy.

---

## 6. Riscos e Pendências que Exigem Definição

| ID | Pendência / Risco | Impacto | Ação Necessária |
|---|---|---|---|
| **P-01** | **Semântica de atualização automática do `Preço anterior` (Seção 3):** definir se `PrecoAnterior` espelha o histórico de `PrecoVenda` ou de `UltimoCusto` quando o preço atual é alterado manualmente ou sincronizado pelo SINc. | Evitar divergência entre valor esperado pelo comprador e o que o ERP/edição grava. | Confirmar regra com o usuário/CTO antes de codificar o `PUT /api/produtos/{id}` e o `AgentController`. |
| **P-02** | **Dados do controlador LGPD e titularidade de canais na Landing Page (Seção 4):** razão social/CNPJ do controlador, e-mail do encarregado (DPO/contato LGPD), prazo de retenção em `privacy.html` e confirmação do número de WhatsApp comercial. | Bloqueia coleta real de leads em produção em conformidade com a LGPD. | Usuário confirmar dados oficiais antes da publicação. |
| **P-03** | **Escolha definitiva dos 6 campos do formulário da Landing Page (Seção 4):** a landing atual tem 7 campos (`nome`, `empresa`, `segmento`, `cidade`, `whatsapp`, `fornecedores`, `dificuldade`); na V2 são 6 campos. | Alinhar contrato entre formulário frontend e endpoint backend. | Alinhar com Saul/Edna qual campo remover (sugestão: consolidar ou remover `fornecedores` mantendo os 6 de maior qualificação). |
| **P-04** | **PostgreSQL local de testes (`127.0.0.1:5433`):** no ciclo anterior, o QA ficou bloqueado por recusa de conexão local. | Impede aprovação real da suíte `dotnet test` na Fase de QA. | Hank/Heisenberg garantirem instância PostgreSQL de teste disponível antes da Seção 11. |
| **P-05** | **Decisão de domínio para publicação (Seção 4):** publicar a landing page exige aprovação humana após entrega da análise de domínio (sem alterar DNS antecipadamente). | Governança de infraestrutura e zero impacto no sistema em produção. | Entregar análise comparativa primeiro; aguardar decisão do usuário para qualquer ação de DNS/deploy. |

---

*Documento elaborado em modo somente leitura na branch `feat/nexo-upgrades-expansao`. Nenhum arquivo de código-fonte foi alterado e nenhuma publicação ou alteração de ambiente foi executada.*
