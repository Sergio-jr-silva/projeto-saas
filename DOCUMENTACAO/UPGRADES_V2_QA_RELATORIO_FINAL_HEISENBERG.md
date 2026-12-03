# UPGRADES V2 — RELATÓRIO FINAL DE QA (SEÇÃO 11.7)

**Projeto:** Nexo Compras — Upgrades, Atualizações, Modernização Visual e Expansão Comercial
**Branch:** `feat/nexo-upgrades-expansao`
**Responsável:** Heisenberg (QA Engineer)
**Revisor:** Nick Fury (CTO)
**Data:** 02/12/2026
**Escopo:** Validação independente da Fase 5 — builds, testes, auditoria estática e critérios de aceitação das Seções 3, 4, 5, 6, 7, 8, 9 e 10.
**Modo:** Somente leitura no código-fonte. Nenhum código alterado, nenhum dado real acessado, nenhuma migration executada, nenhum commit/push/deploy.
**Plano de referência:** `DOCUMENTACAO/UPGRADES_V2_QA_PLANO_HEISENBERG.md`

---

## 1. Parecer executivo

**Status: APROVADO PARA HOMOLOGAÇÃO COM PENDÊNCIAS. NÃO APROVADO PARA PRODUÇÃO.**

- Backend, projeto de testes e frontend compilam sem erros.
- Os 5 testes de contrato dos Upgrades V2 passaram.
- A suíte completa executou 44 testes: **20 aprovados e 24 bloqueados por infraestrutura**, todos com erro de conexão recusada em `127.0.0.1:5433`. Não houve falha funcional comprovada nesses 24; também não há aprovação deles.
- A auditoria estática confirma as entregas centrais das Seções 3, 8, 9, 6/7, 4/5 e 10, com ressalvas registradas na Seção 5 deste relatório.
- A validação de responsividade em navegador nas 11 resoluções não foi executada por ausência de banco e de ferramenta E2E; foi feita apenas análise estática de CSS/componentes.
- Nenhum bug Crítico ou Alto foi encontrado. Há uma divergência funcional Média na landing page e riscos de configuração de publicação.

---

## 2. Builds e testes executados

### 2.1 Comandos e resultados

| Verificação | Comando | Resultado |
|---|---|---|
| Build backend | `dotnet build backend\Nexo.Api.csproj` | Êxito — 0 erros, 0 avisos |
| Build testes | `dotnet build backend.tests\Nexo.Api.Tests.csproj` | Êxito — 0 erros, 0 avisos |
| Testes de contrato V2 | `dotnet test --filter "FullyQualifiedName~UpgradesV2BackendContractTests"` | **5/5 aprovados** |
| Suíte completa | `dotnet test backend.tests\Nexo.Api.Tests.csproj --no-build` | **20 aprovados, 24 bloqueados, 44 total** |
| Build frontend | `npm run build` (`tsc && vite build`) | Êxito em 2,81 s; avisos `MODULE_LEVEL_DIRECTIVE` apenas de dependências (`react-router`, `lucide-react`) |
| PostgreSQL 5433 | `Test-NetConnection 127.0.0.1 -Port 5433` | `False` — conexão recusada |
| PostgreSQL 5432 | `Test-NetConnection 127.0.0.1 -Port 5432` | `True`, mas não é a porta usada pelos testes |
| Planilha | Leitura do `.xlsx` | Íntegra; 6 abas; aba 1 com 100 empresas |

### 2.2 Testes de contrato aprovados (5/5)

1. `Produto_Persists_PrecoAnterior_WithTwoDecimalPlaces_AndZeroDefault`
2. `CreateProdutoRequest_Defaults_PrecoAnterior_ToZero`
3. `LeadComercial_IsNotTenantScoped_AndMapsRequestedFields`
4. `LeadsController_RejectsHoneypot_AndMissingConsent_WithoutPersistence`
5. `NewMutationEndpoints_RequireExpectedAuthorizationAndLeadProtections`

### 2.3 Testes bloqueados (24)

Todos falharam no mesmo ponto: `Npgsql.NpgsqlException: Failed to connect to 127.0.0.1:5433` durante `DbInitializer.InitializeAsync` / `WebApplicationFactory`. Distribuição:

| Classe | Testes bloqueados |
|---|---|
| `MultiTenancyIsolationTests` | 8 |
| `ServiceAndPdfTests` | 4 |
| `SaasMultiTenantSlugAndPricingTests` | 3 |
| `EstoqueFiltroTests` | 3 |
| `QuotationAndAgentLifecycleTests` | 2 |
| `Fase8Fase9Tests` | 2 |
| `RelatoriosAndComparativoTests` | 1 |
| `ResetOperacionalTests` | 1 |

Esses testes cobrem isolamento multi-tenant, RBAC, fluxo de cotação/propostas/comparativo/aprovação, pedidos, relatórios, PDFs, filiais, assinatura e reset operacional. **Permanecem não executados e não aprovados.**

---

## 3. Auditoria por critério de aceitação

### 3.1 Seção 3 — Preço anterior em Produtos: APROVADO ESTATICAMENTE

| Critério | Evidência | Situação |
|---|---|---|
| Coluna na listagem | `Produtos.tsx` linha 375 e linha 443 com `formatCurrencyBRL` | ✓ |
| `R$ 0,00` quando ausente | `formatCurrencyBRL` converte `null`/inválido em `0`; renderiza `R$ 0,00` | ✓ |
| Duas casas decimais | `formatCurrencyBRL` fixa 2 casas; backend arredonda `PrecoAnterior` para 2 | ✓ |
| Cadastro e edição | `ProdutosController.Create` e `PUT /api/produtos/{id}` aceitam e persistem `PrecoAnterior` | ✓ |
| Preço atual preservado | `p.PrecoVenda` e `p.PrecoAnterior` são gravados de forma independente; não há cálculo derivado | ✓ |
| Validação | Rejeita negativo, acima de 999.999.999 e mais de 2 casas | ✓ |
| Migration | `MIGRATION_UPGRADES_V2.sql`: `numeric(18,2) NOT NULL DEFAULT 0`, aditiva e não automática | ✓ (não executada) |
| Isolamento por tenant | `Update` filtra por `TenantId`; listagem usa consulta filtrada | ✓ (teste de integração pendente) |
| Persistência real e mobile | Dependem de banco e navegador | **BLOQUEADO** |

### 3.2 Seção 8 — Aplicar recomendação: APROVADO ESTATICAMENTE

| Critério | Evidência | Situação |
|---|---|---|
| Endpoint | `POST /api/cotacoes/{id}/aplicar-recomendacao`, `CotacoesController.cs` linha 237 | ✓ |
| Permissão | `[Authorize(Roles = "TenantAdmin,Buyer")]` | ✓ |
| Cotação válida | Exige status `Aberta`, pertencente ao tenant e com recomendação do servidor | ✓ |
| Oferta e item válidos | Valida item, fornecedor-cotação, cotação e oferta disponível | ✓ |
| Persistência | `ExecuteUpdateAsync` por item, dentro de transação | ✓ |
| Sem aprovação automática | Não altera status para aprovada nem cria pedido | ✓ |
| Auditoria | Registra `RecomendacaoAplicada` quando há alteração | ✓ |
| Duplo clique | Frontend bloqueia por estado e `disabled`; backend ignora itens já iguais | ✓ (teste de concorrência pendente) |
| Erro inline | `feedbackRecomendacao` com mensagens 403/conexão; sem `alert()` | ✓ |
| Atualização da tela | `await carregarComparativo()` após sucesso | ✓ |
| Slug | `tenantPath` preserva slug na navegação; endpoint usa o ID da cotação | ✓ |
| Cross-tenant e persistência real | Dependem de banco | **BLOQUEADO** |

### 3.3 Seção 9 — Remoção visual de `TenantAdmin`: APROVADO ESTATICAMENTE

- `AppLayout.tsx` não contém mais o texto `TenantAdmin`.
- Nome, e-mail, avatar e menu do perfil permanecem (linhas 315–335).
- Nenhuma alteração em role, JWT, guards ou backend foi feita para essa remoção; a auditoria de segurança de Elliot confirma manutenção de RBAC.
- Teste com os quatro perfis em runtime depende de banco/login: **BLOQUEADO**.

### 3.4 Seções 6 e 7 — Design, pedido, nova cotação e responsividade: PARCIAL

| Item | Evidência | Situação |
|---|---|---|
| Design system | `styles/theme.css` com tokens de cor, tipografia, espaçamento, botões, cards, modais e tabelas | ✓ |
| Pedido DANFE 55 | `Pedidos.tsx` linhas 752–800: bloco de itens com item, UN, qtd, unitário, desconto, líquido, ST e subtotal; visão desktop e cards mobile | ✓ |
| Nova cotação em 8 etapas | `NovaCotacaoServico.tsx`: `STEPS` com 8 etapas, progresso, validação por etapa, revisão e envio | ✓ |
| Histórico | `Historico.tsx`: abas roláveis, tabela desktop e cards mobile | ✓ |
| Breakpoints | `theme.css`: 1024, 768, 640 e 430 px; tabelas viram cards em ≤768 px; grids e cabeçalhos reorganizados | ✓ estático |
| 320–1920 px em navegador | Sem Playwright/Puppeteer e sem banco para autenticar | **BLOQUEADO** |
| Sem rolagem horizontal | Há `min-width: 580px` em `.horizontal-tabs-scroll`, com rolagem interna intencional; não foi medida a página inteira | **NÃO VERIFICADO** |

### 3.5 Seções 4 e 5 — Landing page, leads e planilha: APROVADO COM RESSALVAS

| Critério | Evidência | Situação |
|---|---|---|
| Isolamento do painel | `NEXO-COMPRAS/landing-page` independente, HTML/CSS/JS estático | ✓ |
| 8 seções | Hero, problemas, como funciona, segmentos, demonstração, formulário, FAQ e rodapé | ✓ |
| Sem depoimentos/números inventados | Não há depoimentos, clientes ou métricas comerciais apresentadas como reais; mockups identificados como ilustrativos | ✓ |
| Consentimento LGPD | Checkbox obrigatório; payload envia `consentimentoLgpd` booleano | ✓ |
| Honeypot | Campo `website` oculto; backend rejeita sem persistir | ✓ |
| Backend de leads | `POST /api/leads`, `[AllowAnonymous]`, rate limit, validação de WhatsApp/DDD, CORS restrito por `LEADS_ALLOWED_ORIGINS` | ✓ |
| Endpoint | `config.js`: `/api/leads` | ✓ com ressalva de publicação |
| Campos do formulário | Nome, empresa, WhatsApp, segmento, cidade e **dificuldade**; falta "quantidade aproximada de produtos" exigida na Seção 4.2 | **DIVERGÊNCIA MÉDIA** |
| Planilha | `.xlsx` íntegro, 6 abas, 100 empresas na aba 1 | ✓ estrutural |
| Fontes comerciais | Não conferidas nesta auditoria | **NÃO VERIFICADO** |

### 3.6 Seção 10 — Segurança multi-tenant: PARCIAL

- Revisão estática confirma filtros explícitos de `TenantId` em produtos, cotações, recomendações, pedidos, serviços e anexos, conforme também registrado por Elliot Alderson.
- `LeadsComerciais` é intencionalmente global, sem `TenantId`, e sem filtro de tenant.
- Testes negativos de IDOR/cross-tenant estão entre os 24 bloqueados; **não foram executados nesta rodada**.
- Parecer de segurança de Elliot: aprovado com ressalvas, sem bloqueadores Críticos/Altos.

---

## 4. Regressão

| Fluxo | Situação |
|---|---|
| Build e compilação | Aprovado |
| Contratos de produto e lead | Aprovado |
| Login, cotações, propostas, pedidos, serviços, relatórios, filiais | **BLOQUEADO** por banco |
| Portal do fornecedor | Não reexecutado nesta rodada; coberto por relatório anterior |
| Landing page estática | Aprovada em inspeção; sem execução em navegador |

Não há evidência nova de regressão funcional. Também não há evidência de ausência de regressão nos fluxos bloqueados.

---

## 5. Bugs e divergências encontrados

| ID | Gravidade | Descrição | Evidência | Responsável sugerido |
|---|---|---|---|---|
| BUG-U2-01 | **Média** | Formulário da landing não possui o campo "Quantidade aproximada de produtos" exigido na Seção 4.2; em seu lugar coleta "Principal desafio". O backend aceita `QuantidadeProdutos`, mas o frontend não o envia. | `landing-page/index.html` (form `#lead-form`); `LeadsController.cs`; `script.js` | Edna Moda / Saul Goodman |
| BUG-U2-02 | **Média** | Endpoint de leads é relativo (`/api/leads`). Se a landing for publicada em subdomínio separado, a requisição pode ir para o host errado; exige proxy reverso ou URL absoluta e `LEADS_ALLOWED_ORIGINS`. | `landing-page/config.js`; `Program.cs` linhas 156–162 | Edna Moda / Hank Pym |
| BUG-U2-03 | **Baixa** | `landing-page/README.md` está desatualizado: fala em 12 seções, "sete campos" e endpoint vazio; o arquivo tem 8 seções, 6 campos de dados e endpoint `/api/leads`. | `landing-page/README.md` vs. `index.html`/`config.js` | Edna Moda / Hermione |
| BUG-U2-04 | **Baixa** | Proteção de duplo clique em "Aplicar recomendação" é apenas estado React; não há teste automatizado de concorrência. O backend é idempotente ao ignorar escolhas já aplicadas, mas a evidência é estática. | `ComparacaoCotacao.tsx` linhas 72–101; `CotacoesController.cs` linhas 269–279 | Tony Stark / Shuri |
| BUG-U2-05 | **Baixa** | `.horizontal-tabs-scroll` usa `min-width: 580px`, gerando rolagem horizontal interna em telas de 320–430 px. É intencional para abas, mas não foi validado visualmente que a página inteira não rola. | `theme.css` linha 394 | Shuri |
| BUG-U2-06 | **Informativo** | Migration `MIGRATION_UPGRADES_V2.sql` não foi executada; não há evidência de aplicação em banco de homologação. | Arquivo em `DOCUMENTACAO/` | Spock / Hank Pym |

Nenhum bug Crítico ou Alto foi identificado na auditoria estática.

---

## 6. Pendências e riscos residuais

1. **Banco de testes ausente em `127.0.0.1:5433`.** 24 testes de integração não executaram; persistência real, isolamento cross-tenant, RBAC e fluxos completos permanecem sem evidência nesta rodada.
2. **Responsividade não medida em navegador.** As 11 resoluções (320, 360, 390, 430, 768, 1024, 1280, 1366, 1440, 1600, 1920 px) exigem execução visual; a análise de CSS não substitui a medição.
3. **Sem Playwright/Puppeteer instalado.** Não há automação E2E disponível; testes de interface e viewport teriam de ser manuais ou exigiriam instalação de ferramenta.
4. **Divergência de campo na landing.** A ausência de "Quantidade aproximada de produtos" precisa ser corrigida ou formalmente aceita por produto/comercial.
5. **Configuração de publicação da landing.** Endpoint relativo, CORS por variável de ambiente e aviso de privacidade incompleto são riscos de implantação, não de código local.
6. **Migration não aplicada.** A coluna `PrecoAnterior` e a tabela `LeadsComerciais` só existirão no banco após execução controlada e backup.
7. **Dados da planilha.** A integridade estrutural foi confirmada; a veracidade e a fonte de cada empresa não foram auditadas nesta rodada.
8. **Ressalvas de segurança de Elliot.** Permanecem ressalvas Médias de defesa em profundidade e exposição de relatórios a `Viewer`; não são bloqueadores Críticos/Altos, mas devem ser tratadas antes da produção.

---

## 7. Recomendação formal de liberação

**APROVADO PARA HOMOLOGAÇÃO COM PENDÊNCIA DE TESTES DE INTEGRAÇÃO NO POSTGRESQL. NÃO APROVADO PARA PRODUÇÃO.**

Condições para manter a recomendação:

1. Subir PostgreSQL isolado em `127.0.0.1:5433` e reexecutar a suíte completa; os 24 testes bloqueados precisam passar.
2. Executar a matriz de responsividade nas 11 resoluções e anexar evidências.
3. Corrigir ou aceitar formalmente a divergência do campo "Quantidade aproximada de produtos".
4. Aplicar `MIGRATION_UPGRADES_V2.sql` em banco descartável e validar `PrecoAnterior` e `LeadsComerciais`.
5. Definir URL absoluta/proxy e `LEADS_ALLOWED_ORIGINS` antes de publicar a landing em subdomínio.
6. Reexecutar os testes negativos de IDOR/multi-tenant com dois tenants sintéticos.

**Critério de aprovação final (Seção 11.7):** todos os itens acima concluídos, nenhum bug Crítico/Alto aberto e evidência anexada. Sem isso, a entrega permanece em homologação, não em produção.

---

## 8. Arquivos e artefatos gerados

- Este relatório: `DOCUMENTACAO/UPGRADES_V2_QA_RELATORIO_FINAL_HEISENBERG.md`
- Plano mestre: `DOCUMENTACAO/UPGRADES_V2_QA_PLANO_HEISENBERG.md`
- Log temporário da suíte completa: `C:\Users\sergi\AppData\Local\Temp\opencode\nexo-full-test.log`
- Artefatos de build: `NEXO-COMPRAS/backend/bin`, `NEXO-COMPRAS/backend.tests/bin`, `NEXO-COMPRAS/frontend/dist` (gerados pelos comandos de build; nenhum arquivo-fonte alterado).
