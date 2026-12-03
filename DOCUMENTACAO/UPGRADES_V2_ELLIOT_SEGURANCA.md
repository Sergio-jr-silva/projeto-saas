# UPGRADES V2 — RELATÓRIO DE AUDITORIA DE SEGURANÇA (FASE 1)
## NEXO COMPRAS — Upgrades, Atualizações, Modernização Visual e Expansão Comercial

**Responsável:** Elliot Alderson (Cybersecurity Engineer)  
**Revisor:** Nick Fury (CTO)  
**Prioridade:** P0  
**Branch:** `feat/nexo-upgrades-expansao`  
**Pasta:** `C:\Users\sergi\OneDrive\Desktop\pedido_compras\NEXO-COMPRAS`  
**Escopo:** Leitura estática de código (somente leitura). Nenhum arquivo `.cs` ou `.tsx` modificado. Nenhum commit/push/deploy. Nenhum teste destrutivo contra produção. Nenhum dado de cliente acessado.  
**Referência:** `DOCUMENTACAO/MISSAO_12_AGENTES_NEXO_COMPRAS.md` (Seção 10 — Fase 1) e `DOCUMENTACAO/RELATORIO_ELLIOT_SEGURANCA_MULTITENANT.md` (relatório anterior)

---

## 1. Resumo Executivo e Parecer de Segurança

**Parecer:** NÃO CONFORME PARA PRODUÇÃO — bloqueadores de segurança identificados nas novas entregas da Fase 1.

A auditoria estática dos controllers alvo da Fase 1 e da landing page confirma o padrão já documentado no relatório anterior: o isolamento multiempresa depende **exclusivamente** de filtros globais de query do EF Core (`NexoDbContext`) e não há validação explícita de propriedade (`TenantId == CurrentTenantId`) após o carregamento por Id em nenhum controller de dados. Dois endpoints de impressão/PDF mantêm `[AllowAnonymous]` combinado com `IgnoreQueryFilters()`, expondo cotações e pedidos de qualquer empresa a qualquer pessoa que conheça o UUID (IDOR crítico sem autenticação).

`ServicosController` continua com `[Authorize]` genérico na classe, o que permite a um `Viewer` criar, enviar, avaliar e aprovar cotações de serviços e alterar status de ordens de serviço — falha de RBAC do mesmo tipo da SEC-06 do relatório anterior.

Achados da Fase 1: **2 Críticos, 4 Altos, 2 Médios, 2 Baixos** (total 10).

---

## 2. Ativos Auditados (Fase 1 — somente leitura)

| Camada | Arquivo | Finalidade na Fase 1 |
|---|---|---|
| Backend — API | `backend/Controllers/ProdutosController.cs` | Cadastro/consulta de produtos (entrada do "Preço anterior") |
| Backend — API | `backend/Controllers/CotacoesController.cs` | Cotações de compra, impressão/PDF, anexos, aprovação |
| Backend — API | `backend/Controllers/PedidosController.cs` | Pedidos de compra, geração a partir de cotação, status, impressão/PDF |
| Backend — API | `backend/Controllers/ServicosController.cs` | Cotações de serviço, envio, propostas, aprovação, ordens de serviço, impressão/PDF |
| Backend — API | `backend/Controllers/FornecedoresController.cs` | Cadastro/consulta de fornecedores |
| Backend — API | `backend/Controllers/RelatoriosController.cs` | Relatórios operacionais, recebimento de itens de pedido |
| Backend — API | `backend/Controllers/HistoricoController.cs` | Histórico de preços, indicadores, comparativo |
| Frontend — Marketing | `landing-page/config.js`, `index.html`, `script.js`, `styles.css`, `privacy.html`, `terms.html`, `README.md` | Formulário comercial de captação de leads |
| Base (contexto) | `backend/Data/NexoDbContext.cs` | Filtros globais de query e guarda em `SaveChangesAsync` |
| Base (contexto) | `backend/MultiTenancy/TenantContextMiddleware.cs` | Extração de claims JWT e contexto de tenant |

---

## 3. Quadro Resumo de Vulibilidades (Fase 1)

| ID | Severidade | OWASP Top 10 | Arquivo (Linhas) | Resumo do Achado |
|---|---|---|---|---|
| **UPG-01** | **CRÍTICO** | A01: Broken Access Control (IDOR) | `CotacoesController.cs` (364–400) | `GET /api/cotacoes/{id}/imprimir` e `/pdf` com `[AllowAnonymous]` + `.IgnoreQueryFilters()` — qualquer UUID expõe dados completos da cotação de outro tenant, sem autenticação |
| **UPG-02** | **CRÍTICO** | A01: Broken Access Control (IDOR) | `PedidosController.cs` (494–518) | `GET /api/pedidos/{id}/imprimir` e `/pdf` com `[AllowAnonymous]` + `.IgnoreQueryFilters()` — mesmo risco para pedidos de compra |
| **UPG-03** | **ALTO** | A01: Broken Access Control | `ServicosController.cs` (15) | Classe decorada apenas com `[Authorize]`: `Viewer` pode criar cotações (`Criar`), enviar (`EnviarParaFornecedores`), adicionar fornecedores (`AdicionarFornecedor`), avaliar propostas (`AvaliarProposta`), aprovar (`AprovarCotacao`) e alterar status de OS (`AtualizarStatusOrdem`) |
| **UPG-04** | **ALTO** | A01: Broken Access Control (IDOR) | `ProdutosController.cs` (89–91, 108, 142); `PedidosController.cs` (201, 425); `FornecedoresController.cs` (42, 93, 113); `RelatoriosController.cs`; `HistoricoController.cs` | Carregamento por `Id` sem validação explícita de `entity.TenantId == CurrentTenantId`; isolamento depende 100% do filtro global de query (quebra se `IgnoreQueryFilters()` ou `BypassRls` for usado) |
| **UPG-05** | **ALTO** | A01: Broken Access Control | `CotacoesController.cs` (88) | `Create()` aceita `FilialId` do corpo da requisição sem validar se a filial pertence ao tenant atual |
| **UPG-06** | **ALTO** | A01: Broken Access Control | `CotacoesController.cs` (145–151) | `DownloadAnexo(anexoId)` carrega anexo por Id sem verificação explícita de pertencimento ao tenant |
| **UPG-07** | **MÉDIO** | A01: Broken Access Control | `FiliaisController.cs` (17–49) | `ObterTenantId()` mantém `IgnoreQueryFilters()` + fallback para o 1º tenant ativo (SEC-02 do relatório anterior ainda aberto; impacta se rotas de filiais forem reexpostas) |
| **UPG-08** | **MÉDIO** | A01: Broken Access Control | `RelatoriosController.cs` (13); `HistoricoController.cs` (11) | Classes `[Authorize]` liberam relatórios e histórico a qualquer autenticado, incluindo `Viewer` (dados de faturamento, custos e margens expostos a papel apenas-leitura) |
| **UPG-09** | **BAIXO** | A04: Insecure Design | `landing-page/config.js`; `script.js` (23–78) | Endpoint de captação vazio (`NEXO_LEAD_ENDPOINT = ""` — captura desativada por padrão, controle positivo); sem rate limiting/CAPTCHA declarados no backend; validação de spam somente no cliente (honeypot presente) |
| **UPG-10** | **BAIXO** | Informativo | `landing-page/index.html`; controllers | Remoção visual do rótulo `TenantAdmin` não afeta autorização (server-side por claims/roles); confirmar que nenhum frontend usa o label para decisões de acesso |

---

## 4. Detalhamento Técnico dos Achados

### UPG-01 (CRÍTICO) — IDOR sem autenticação em impressão/PDF de Cotações de Compra
- **Local:** `CotacoesController.cs:364-400` (`VisualizarImpressao`).
- **Evidência:** `[HttpGet("{id:guid}/imprimir")]`, `[HttpGet("{id:guid}/pdf")]` e `[AllowAnonymous]` (l. 366); consulta com `.IgnoreQueryFilters()` (l. 370) e `FirstOrDefaultAsync(x => x.Id == id)` sem filtro de tenant.
- **Impacto:** qualquer pessoa (não autenticada ou de outra empresa) que conheça o UUID da cotação acessa integralmente itens, valores, fornecedores, respostas e acessos de outra tenant.
- **Mitigação obrigatória:** remover `[AllowAnonymous]` e `.IgnoreQueryFilters()`; exigir JWT válido com filtro automático de `TenantId` via `NexoDbContext`; se o frontend abrir em nova aba sem `Authorization`, usar download autenticado (Blob) ou token assinado de uso único/curta duração vinculado a `TenantId + RecursoId`.

### UPG-02 (CRÍTICO) — IDOR sem autenticação em impressão/PDF de Pedidos de Compra
- **Local:** `PedidosController.cs:494-518` (`VisualizarImpressao`).
- **Evidência:** `[AllowAnonymous]` (l. 496) + `.IgnoreQueryFilters()` (l. 500) em `GET /api/pedidos/{id}/imprimir` e `/pdf`.
- **Impacto:** mesmo risco de UPG-01 aplicado a pedidos de compra (valores, fornecedor, CNPJ, condições de pagamento de outra empresa).
- **Mitigação obrigatória:** idêntica a UPG-01.

### UPG-03 (ALTO) — RBAC ausente em ServicosController: Viewer consegue gravar
- **Local:** `ServicosController.cs:15` (classe `[Authorize]` apenas) e ações `Criar` (212), `EnviarParaFornecedores` (329), `AdicionarFornecedor` (506), `AvaliarProposta` (673), `AprovarCotacao` (702), `AtualizarStatusOrdem` (850).
- **Evidência:** nenhuma ação restringe escrita por papel; a classe herda apenas `[Authorize]`.
- **Impacto:** um `Viewer` (papel apenas-leitura) pode criar cotações de serviço, convidar fornecedores, gerar links de portal, avaliar propostas, aprovar contratações e alterar status de ordens de serviço, violando segregação de funções e o Item 4 da especuição (validação de perfil no servidor).
- **Mitigação obrigatória:** aplicar `[Authorize(Roles = "TenantAdmin,Buyer,PlatformAdmin,AdministradorGeral")]` (ou equivalente que exclua `Viewer`) em todas as ações de mutação; manter `Viewer` apenas em leitura (`Listar`, `ObterPorId`, `ObterComparacao`, `ListarOrdens`, `ObterOrdemPorId`).

### UPG-04 (ALTO) — Isolamento depende exclusivamente de filtros globais de query
- **Local:** `NexoDbContext.cs` (filtros `HasQueryFilter` nas linhas 428–467) e `SaveChangesAsync` (linhas 481–486); carregamentos por Id sem checa explícita nos controllers listados na tabela.
- **Evidência:** `ProdutosController.Get` (l. 91) `FirstOrDefaultAsync(x => x.Id == id)`; `PedidosController.ObterPorId` (l. 201); `FornecedoresController.Get`/`Update`/`Deactivate` (l. 42/93/113) `FindAsync(id)`; nenhum compara `TenantId` com `_tenant.CurrentTenantId` após o carregamento.
- **Impacto:** se o filtro global for desativado (`IgnoreQueryFilters()`) ou o bypass de admin (`BypassRls`) estiver ativo, qualquer UUID acessível por Id vazia dados de outro tenant (IDOR em cadeia).
- **Mitigação obrigatória:** defesa em profundidade — após carregar qualquer entidade operacional por Id, validar explicitamente `entidade.TenantId == _tenant.CurrentTenantId.Value`, retornando `404 Not Found` quando não pertencer ao tenant autenticado.

### UPG-05 (ALTO) — `FilialId` injetado pelo frontend sem validação de tenant
- **Local:** `CotacoesController.cs:88` (`Create`, l. 53–110).
- **Evidência:** `FilialId = r.FilialId` atribuído diretamente ao `Cotacao`, sem consulta ao `_db.Filiais` para verificar pertença ao `tenantId` atual.
- **Impacto:** um comprador pode associar a cotação a uma filial de outra empresa se os filtros de query falharem ou forem contornados.
- **Mitigação obrigatória:** validar `r.FilialId` contra `_db.Filiais` (com filtro de tenant ativo) antes de persistir, ou recusar `FilialId` vindo do cliente e resolver pelo contexto de sessão.

### UPG-06 (ALTO) — Download de anexo sem verificação explícita de tenant
- **Local:** `CotacoesController.cs:145-151` (`DownloadAnexo`).
- **Evidência:** `db.AnexosResposta.AsNoTracking().FirstOrDefaultAsync(x => x.Id == anexoId)` sem filtro explícito de `TenantId` nem navegação pela cotação pai.
- **Impacto:** possível leitura de anexos de respostas de cotação de outra empresa (IDOR), se o filtro global não proteger a navegação indireta.
- **Mitigação obrigatória:** carregar o anexo incluindo `Resposta -> CotacaoFornecedor -> Cotacao` e validar `Cotacao.TenantId == CurrentTenantId`.

### UPG-07 (MÉDIO) — `ObterTenantId()` inseguro ainda presente (SEC-02 persistente)
- **Local:** `FiliaisController.cs:17-49`.
- **Evidência:** `ObterTenantId()` resolve `X-Tenant-Slug`, `X-Tenant-Id`, `?tenantId=` com `IgnoreQueryFilters()` e faz fallback para o primeiro tenant ativo do banco.
- **Impacto:** quebra a confiança exclusiva nas claims assinadas do JWT; em sessões de `PlatformAdmin` (bypass ativo, `CurrentTenantId` nulo), qualquer cabeçalho/query opera sobre tenant arbitrário.
- **Mitigação obrigatória:** eliminar `ObterTenantId()` e qualquer leitura de `X-Tenant-Slug`/`X-Tenant-Id`/`tenantId` em `FiliaisController`; centralizar filiais em rotas admin explícitas com `tenantId` validado para `PlatformAdmin,AdministradorGeral`.

### UPG-08 (MÉDIO) — Relatórios e histórico expostos a `Viewer`
- **Local:** `RelatoriosController.cs` (classe `[Authorize]`, l. 13) e `HistoricoController.cs` (l. 11).
- **Evidência:** nenhuma restrição de papel nas classes; todos os relatórios (compras, economia, fornecedores, produtos, cotações, serviços, OS, pontualidade) e históricos de preço estão disponíveis a qualquer autenticado.
- **Impacto:** exposição de dados sensíveis de negócio (faturamento, custos, margens, volumes) a um papel que deveria ser apenas-leitura operacional.
- **Mitigação recomendada:** restringir relatórios financeiros/indicadores a `TenantAdmin,Buyer,PlatformAdmin,AdministradorGeral`, mantendo `Viewer` apenas em rotinas operacionais essenciais.

### UPG-09 (BAIXO) — Landing page: captação sem endpoint configurado e sem proteção de backend declarada
- **Local:** `landing-page/config.js` (l. 1) e `script.js` (l. 23–78).
- **Evidência:** `window.NEXO_LEAD_ENDPOINT = ""`; o formulário apenas valida no cliente (honeypot `website`, consentimento obrigatório, DDD do WhatsApp) e envia `fetch` com `credentials: 'omit'` somente se o endpoint estiver configurado.
- **Controle positivo confirmado:** nenhum segredo, chave de API ou endpoint de produção hard-coded no frontend; dados nunca são enviados enquanto o endpoint não for aprovado e configurado; links externos usam `rel="noopener noreferrer"`; mensagens de status usam `textContent` (sem `innerHTML` → sem reflected XSS via formulário).
- **Resíduo:** quando o endpoint for configurado, ele deve impor rate limiting/CAPTCHA, validação server-side de todos os campos e sanitização de entrada; a validação somente no cliente não é controle de segurança.

### UPG-10 (BAIXO/INFORMATIVO) — Remoção do rótulo visual `TenantAdmin`
- **Contexto:** a missão solicita remoção visual do rótulo `TenantAdmin` (modernização visual, responsabilidade de Edna Moda/Shuri).
- **Avaliação de segurança:** a autorização no backend é feita exclusivamente por claims/roles do JWT (`[Authorize(Roles=...)]`); remover um rótulo de tela não altera roles, claims ou decisões de acesso. Não há evidência nos arquivos auditados de que o frontend use o label para decidir autorização (a segurança é server-side).
- **Recomendação:** prosseguir com a remoção visual; confirmar com Shuri que nenhum componente de frontend condiciona exibição ou permissão à presença do rótulo `TenantAdmin`.

---

## 5. Controles Positivos Confirmados (Fase 1)

1. `CotacoesController.Create`, `ServicosController.Criar`, `PedidosController.CriarDireto` e `GerarDaCotacao` definem `TenantId = tenant.CurrentTenantId!.Value` explicitamente ao persistir — bom.
2. `ServicosController.PublicPortalBaseUrl()` (l. 31–44) força HTTPS, rejeita `localhost` em produção e valida a URL do portal — correção da causa raiz do relatório de token do portal (HTTP do Railway) já aplicada.
3. `ServicosController.ImprimirCotacaoServico` e `ImprimirOrdemServico` usam `[Authorize]` (não `[AllowAnonymous]`) — não repetem o padrão crítico de `CotacoesController`/`PedidosController`.
4. Filtros globais de query cobrem as novas entidades da V2 (`CotacaoServico`, `AtividadeServico`, `FornecedorServico`, `AcessoFornecedorServico`, `PropostaServico`, `OrdemServico` etc.) — `NexoDbContext.cs` linhas 455–462.
5. Landing page sem segredos no frontend; honeypot e consentimento presentes; captura desativada por padrão.

---

## 6. Avaliação: `TenantId` Exclusivamente do Token/Backend

**Confirmado para operações normais:** `ITenantContext.CurrentTenantId` é extraído de claims assinadas do JWT por `TenantContextMiddleware`; os controllers de dados não leem `tenantId` de query param nem de headers para filtrar dados operacionais (exceto o caminho admin de bypass em `FiliaisController` e `AdminController`, já sinalizado como SEC-02/SEC-09).

**Risco residual:** qualquer uso futuro de `X-Tenant-Id`, `X-Tenant-Slug` ou `?tenantId=` vindo do frontend para decisões de dados viola o requisito. Deve ser bloqueado em revisão de código.

---

## 7. Bloqueadores de Segurança para a Fase 3 (obrigatórios)

Os itens abaixo devem ser corrigidos por Tony Stark (backend) e Shuri (frontend) na Fase 3, antes de qualquer homologação:

1. **UPG-01 / UPG-02 (Crítico):** remover `[AllowAnonymous]` e `.IgnoreQueryFilters()` de `CotacoesController.VisualizarImpressao` e `PedidosController.VisualizarImpressao`; exigir JWT + filtro automático de `TenantId`.
2. **UPG-03 (Alto):** restringir ações de mutação de `ServicosController` a papéis que podem gravar (excluir `Viewer`).
3. **UPG-04 (Alto):** adicionar validação explícita de `entity.TenantId == CurrentTenantId.Value` em todo carregamento por Id de entidades operacionais (Produtos, Pedidos, Fornecedores, Relatórios, Histórico), retornando `404` quando não pertencente ao tenant.
4. **UPG-05 (Alto):** validar `FilialId` contra filiais do tenant atual em `CotacoesController.Create`.
5. **UPG-06 (Alto):** validar pertencimento de tenant no download de anexo (`DownloadAnexo`).
6. **UPG-07 (Médio):** eliminar `ObterTenantId()` e leituras de `X-Tenant-Slug`/`X-Tenant-Id`/`tenantId` em `FiliaisController`.
7. **UPG-08 (Médio):** restringir relatórios financeiros a papéis adequados; excluir `Viewer`.
8. **UPG-09 (Baixo):** ao configurar `NEXO_LEAD_ENDPOINT`, impor rate limiting/CAPTCHA e validação server-side no serviço de captação; manter nenhum segredo no frontend.
9. **Regras gerais (Item 15 da missão):** nenhum arquivo de código alterado nesta Fase 1 (leitura apenas); correções somente via Tony Stark/Shuri; testes em homologação com massa sintética, sem reset de produção e sem envio real a fornecedores.

---

## 8. Matriz de Permissões RBAC (Estado Atual — Fase 1)

| Recurso / Ação | AdministradorGeral / PlatformAdmin | TenantAdmin | Buyer | Viewer | Anônimo | Conformidade |
|---|---|---|---|---|---|---|
| `GET /api/produtos`, `/api/produtos/{id}` | ✓ | ✓ | ✓ | ✓ | ✕ | Conforme (leitura isolada por filtro) |
| `POST/PUT/DELETE /api/produtos` | ✓ | ✓ | ✓ | ✕ | ✕ | Conforme |
| `GET /api/cotacoes`, `/api/cotacoes/{id}` | ✓ | ✓ | ✓ | ✓ | ✕ | Conforme (filtro) |
| `POST/PUT /api/cotacoes`, `/{id}/aprovar` | ✓ | ✓ | ✓ | ✕ | ✕ | Conforme |
| `GET /api/cotacoes/{id}/imprimir\|pdf` | ✓ | ✓ | ✓ | ✓ | **✓** | **NÃO CONFORME** (UPG-01, AllowAnonymous + IgnoreQueryFilters) |
| `GET /api/pedidos`, `/{id}` | ✓ | ✓ | ✓ | ✓ | ✕ | Conforme (filtro) |
| `POST /api/pedidos`, `/{id}/status` | ✓ | ✓ | ✓ | ✕ | ✕ | Conforme |
| `GET /api/pedidos/{id}/imprimir\|pdf` | ✓ | ✓ | ✓ | ✓ | **✓** | **NÃO CONFORME** (UPG-02, AllowAnonymous + IgnoreQueryFilters) |
| `POST /api/servicos` (cotações de serviço) | ✓ | ✓ | ✓ | **✓** | ✕ | **NÃO CONFORME** (UPG-03, Viewer escreve) |
| `POST /api/servicos/{id}/enviar\|aprovar`, `/{id}/fornecedores`, `/avaliar-proposta`, `ordens/{id}/status` | ✓ | ✓ | ✓ | **✓** | ✕ | **NÃO CONFORME** (UPG-03) |
| `GET/POST/PUT/DELETE /api/fornecedores` | ✓ | ✓ | ✓ | ✓ (leitura) / ✕ (grava) | ✕ | Conforme |
| Relatórios (`/api/relatorios/*`) | ✓ | ✓ | ✓ | **✓** | ✕ | **NÃO CONFORME** (UPG-08, Viewer vê dados financeiros) |
| Histórico (`/api/historico/*`) | ✓ | ✓ | ✓ | **✓** | ✕ | **NÃO CONFORME** (mesmo que acima) |
| Landing page: formulário de lead | — | — | — | — | ✓ | Parcial (UPG-09, captura desativada por padrão) |

---

## 9. Conformidade com Regras Obrigatórias (Fase 1)

- Nenhum arquivo `.cs` ou `.tsx` foi modificado (somente leitura). — ✓
- Nenhum commit/push/deploy executado. — ✓
- Nenhum teste destrutivo contra produção. — ✓
- Nenhum banco de dados, credencial ou dado real de cliente acessado. — ✓
- Nenhum dado privado de empresa publicado. — ✓

---

## 10. Próximas Etapas

1. Enviar este relatório a Nick Fury (esta entrega).
2. Tony Stark e Shuri aplicam as correções dos bloqueadores UPG-01 a UPG-09 na Fase 3.
3. Temperance Brennan (QA) executa bateria de testes de segurança em homologação com massa sintética (análoga a TS-01 a TS-10 do relatório anterior, estendida aos endpoints UPG-01/UPG-02/UPG-03).
4. Elliot Alderson revalida as alterações de permissão e dados antes da liberação para produção (Hank Pym).

**Arquivo entregue:** `C:\Users\sergi\OneDrive\Desktop\pedido_compras\DOCUMENTACAO\UPGRADES_V2_ELLIOT_SEGURANCA.md`
