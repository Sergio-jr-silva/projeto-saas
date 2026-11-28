# RELATÓRIO DE AUDITORIA DE SEGURANÇA — NEXO COMPRAS
## RBAC de Filiais (Administrador Geral), Prevenção de IDOR e Isolamento Multiempresa

**Responsável:** Elliot Alderson (Cybersecurity Engineer)  
**Revisor:** Nick Fury (CTO)  
**Prioridade:** P0  
**Data:** 28/11/2026  
**Escopo:** Auditoria estática de código-fonte (sem alteração de arquivos `.cs` ou `.tsx` durante o ciclo de patches de Tony Stark e Shuri)  
**Referência:** `DOCUMENTACAO/MISSAO_12_AGENTES_NEXO_COMPRAS.md` (Parte 2 — Itens 1 e 4; Parte 6 — Itens 14 e 15)

---

## 1. Resumo Executivo e Parecer de Segurança (Relatório A)

**Parecer atual:** **REPROVADO PARA PRODUÇÃO (com bloqueadores P0 identificados)** até a aplicação e validação das correções nos controladores backend e rotas frontend.

A auditoria estática dos controladores, middleware multi-tenant, `DbContext` e roteamento React identificou **10 achados de segurança** (2 Críticos, 5 Altos, 2 Médios e 1 Baixo). Os dois requisitos obrigatórios P0 da missão — **Item 4 (Restringir Filiais e Unidades ao Administrador Geral)** e **Item 1 (Envio de cotação de serviços / Portal público)** — apresentam lacunas objetivas no código atual:

1. **Filiais ainda abertas a clientes (UI e API):** usuários clientes (`TenantAdmin`, `Buyer`, `Viewer`) ainda conseguem listar ou operar filiais via `/api/filiais`, `/api/tenant/branches` (que inclusive expõe `Filial.Token`) e acessar `/filiais` e `/:slug/filiais` no frontend.
2. **Resolução insegura de tenant em `FiliaisController`:** `ObterTenantId()` aceita `X-Tenant-Slug`, `X-Tenant-Id`, `?tenantId=` e faz fallback para o primeiro tenant ativo do banco via `IgnoreQueryFilters()`.
3. **Vazamento cross-tenant sem autenticação em serviços (IDOR Crítico):** `/api/servicos/{id}/imprimir|pdf` e `/api/servicos/ordens/{ordemId}/imprimir|pdf` estão marcados com `[AllowAnonymous]` e `.IgnoreQueryFilters()`, expondo documentos comerciais de qualquer empresa apenas pelo UUID.
4. **Lacunas de RBAC e validação no fluxo de serviços e portal público:** `ServicosController` não restringe escrita para `Viewer`, não valida posse de `FornecedoresIds`/`FilialId` na criação, e `PortalServicoController` não exige validação do código de 6 dígitos (`CodigoHash`), não valida expiração em todos os endpoints e não valida se `AtividadeServicoId` pertence à cotação/tenant do token.

> **Importante:** Nenhum arquivo `.cs`, `.tsx` ou banco de dados foi modificado nesta auditoria. Nenhuma base de produção foi acessada e nenhum teste destrutivo ou envio real a fornecedores foi executado.

---

## 2. Ativos e Arquivos Auditados

| Camada | Arquivo | Finalidade Auditada |
|---|---|---|
| Backend — API | `NEXO-COMPRAS/backend/Controllers/FiliaisController.cs` | RBAC de filiais, resolução de `TenantId`, tokens e estoque |
| Backend — API | `NEXO-COMPRAS/backend/Controllers/TenantController.cs` | Endpoints `/api/tenant/branches`, resolução de slug e logo |
| Backend — API | `NEXO-COMPRAS/backend/Controllers/AdminController.cs` | Operações exclusivas de `PlatformAdmin` / `AdministradorGeral` |
| Backend — API | `NEXO-COMPRAS/backend/Controllers/ServicosController.cs` | Criação, envio (`/api/servicos/{id}/enviar`), aprovação e impressão |
| Backend — API | `NEXO-COMPRAS/backend/Controllers/PortalServicoController.cs` | Portal público `/api/portal-servico/{token}/*` |
| Backend — Multi-tenancy | `NEXO-COMPRAS/backend/MultiTenancy/TenantContextMiddleware.cs` | Extração de claims JWT, `X-Tenant-Id`, `X-Tenant-Slug` e status |
| Backend — Dados | `NEXO-COMPRAS/backend/Data/NexoDbContext.cs` | Global Query Filters e defesa em `SaveChangesAsync` |
| Backend — Serviço | `NEXO-COMPRAS/backend/Services/FilialService.cs` | Regras de negócio, vínculo de `AgenteId` e uso de `IgnoreQueryFilters` |
| Frontend — Rotas/UI | `NEXO-COMPRAS/frontend/src/App.tsx` | Rotas `/filiais`, `/:slug/filiais`, `/admin/filiais`, `/portal-servico/:token` |
| Frontend — Menu | `NEXO-COMPRAS/frontend/src/layouts/AppLayout.tsx` | Exibição do item "Filiais e Unidades" no painel do cliente |

---

## 3. Quadro Resumo de Vulnerabilidades

| ID | Severidade | OWASP Top 10 | Arquivo (Linhas) | Resumo do Achado | Status |
|---|---|---|---|---|---|
| **SEC-01** | **CRÍTICO** | A01: Broken Access Control (IDOR) | `ServicosController.cs` (853–902) | Endpoints `imprimir`/`pdf` de cotações e ordens de serviço com `[AllowAnonymous]` e `IgnoreQueryFilters()` | Aberto (Patch Tony) |
| **SEC-02** | **CRÍTICO** | A01: Broken Access Control / IDOR | `FiliaisController.cs` (17–49) | `ObterTenantId()` aceita `X-Tenant-Slug`, `X-Tenant-Id`, `?tenantId=` e fallback para 1º tenant ativo com `IgnoreQueryFilters()` | Aberto (Patch Tony) |
| **SEC-03** | **ALTO** | A01: Broken Access Control | `FiliaisController.cs` (14) | `[Authorize(Roles = "TenantAdmin,Buyer,PlatformAdmin")]` permite clientes operarem filiais e omite `AdministradorGeral` | Aberto (Patch Tony) |
| **SEC-04** | **ALTO** | A01: Broken Access Control | `TenantController.cs` (193–227) | `/api/tenant/branches` (GET e POST) acessível a clientes; GET expõe `Filial.Token` em texto claro e POST cria filiais sem auditoria | Aberto (Patch Tony) |
| **SEC-05** | **ALTO** | A01: Broken Access Control | `App.tsx` (127, 229) e `AppLayout.tsx` (194) | Menu e rotas `/filiais` e `/:slug/filiais` continuam expostos no painel do cliente | Aberto (Patch Shuri) |
| **SEC-06** | **ALTO** | A01: Broken Access Control | `ServicosController.cs` (15, 223, 279–302) | `ServicosController` usa apenas `[Authorize]` (permite `Viewer` criar/enviar/aprovar); `Criar()` não valida posse de `FornecedoresIds`/`FilialId` | Aberto (Patch Tony) |
| **SEC-07** | **ALTO** | A07: Identification and Authentication Failures / IDOR | `PortalServicoController.cs` (24–326) | Código de 6 dígitos (`CodigoHash`) nunca validado; `ExpiraEm` ignorado em `/detalhes` e `/recusar`; `AtividadeServicoId` sem validação de pertencimento à cotação/tenant; sobrescrita pós-envio e auditoria sem `TenantId` | Aberto (Patch Tony) |
| **SEC-08** | **MÉDIO** | A01: Broken Access Control | `TenantContextMiddleware.cs` (49–83) | Bloqueio de empresa `Suspenso`/`Bloqueado`/`Inativo` só executa se o header `X-Tenant-Slug` for enviado | Aberto (Patch Tony) |
| **SEC-09** | **MÉDIO** | A01 / A10: SSRF & Cobertura Admin | `AdminController.cs` (662–777) e `FilialService.cs` (79, 91) | Falta CRUD completo de filiais sob `/api/admin/filiais/{id}` com auditoria; `FilialService` não valida tenant do `AgenteId`; `testar-conexao-erp` abre TCP arbitrário | Recomendação |
| **SEC-10** | **BAIXO** | A03: Injection (XSS) / Enumeração | `TenantController.cs` (297–312, 346–370) | Upload SVG usa blocklist simples de XSS e `GET /api/tenant/logo?tenantId=` permite enumeração anônima | Recomendação |

---

## 4. Detalhamento Técnico dos Achados e Mitigações

### SEC-01 (CRÍTICO) — IDOR sem autenticação em impressão/PDF de Cotações e Ordens de Serviço
- **Local:** `NEXO-COMPRAS/backend/Controllers/ServicosController.cs:853-902`
- **Evidência:**
  - `GET /api/servicos/{id}/imprimir` e `/pdf` (`ImprimirCotacaoServico`, l. 853–875) possuem `[AllowAnonymous]` e `.IgnoreQueryFilters()`.
  - `GET /api/servicos/ordens/{ordemId}/imprimir` e `/pdf` (`ImprimirOrdemServico`, l. 877–902) possuem `[AllowAnonymous]` e `.IgnoreQueryFilters()`.
- **Impacto:** Qualquer usuário não autenticado ou de outra empresa que conheça ou obtenha um UUID de cotação/OS acessa integralmente dados contratuais, valores, atividades, fornecedor e comprador de outro tenant.
- **Mitigação obrigatória:**
  1. Remover `[AllowAnonymous]` e `.IgnoreQueryFilters()` de ambos os endpoints.
  2. Exigir JWT válido com filtro automático de `TenantId` via `NexoDbContext`.
  3. Caso o frontend abra em nova aba sem header `Authorization`, fazer download via `fetch` autenticado (Blob) ou emitir token assinado de uso único/curta duração (ex.: 60s) vinculado a `TenantId + RecursoId`.

### SEC-02 (CRÍTICO) — Resolução insegura de `TenantId` em `FiliaisController`
- **Local:** `NEXO-COMPRAS/backend/Controllers/FiliaisController.cs:17-49`
- **Evidência:** `ObterTenantId()` tenta resolver o tenant em cascata a partir de `X-Tenant-Slug` (l. 23), `X-Tenant-Id` (l. 34), query param `tenantId` (l. 41) usando `db.Tenants.IgnoreQueryFilters()` e termina com fallback global para o primeiro tenant ativo encontrado no banco (l. 47).
- **Impacto:**
  - Quebra do princípio de confiança exclusiva nas claims assinadas do JWT (`ITenantContext.CurrentTenantId`).
  - Em sessões de `PlatformAdmin` (onde `EnablePlatformBypass()` desativa os query filters e `CurrentTenantId` é `null` sem `X-Tenant-Id`), qualquer `?tenantId=` ou ausência de cabeçalho opera sobre um tenant arbitrário (ou o primeiro ativo do banco), criando risco grave de corrupção de dados entre empresas.
- **Mitigação obrigatória:**
  1. Eliminar `ObterTenantId()` e qualquer leitura de `X-Tenant-Slug`, `X-Tenant-Id`, `tenantId` query param ou `FirstOrDefault` em `FiliaisController`.
  2. Centralizar o gerenciamento de filiais em rotas administrativas explícitas (`/api/admin/filiais` e `/api/admin/tenants/{tenantId:guid}/filiais`) onde o `tenantId` é validado explicitamente para `PlatformAdmin,AdministradorGeral`.

### SEC-03 (ALTO) — `FiliaisController` autoriza clientes e omite `AdministradorGeral`
- **Local:** `NEXO-COMPRAS/backend/Controllers/FiliaisController.cs:14`
- **Evidência:** `[Authorize(Roles = "TenantAdmin,Buyer,PlatformAdmin")]`.
- **Impacto:** Viola diretamente o Item 4 da especificação: `TenantAdmin` e `Buyer` conseguem listar, criar, editar, desativar filiais, manipular estoque de filial e renovar/revogar tokens SINc. Ao mesmo tempo, `AdministradorGeral` recebe `403`.
- **Mitigação obrigatória:**
  - Alterar para `[Authorize(Roles = "PlatformAdmin,AdministradorGeral")]` (ou desativar o controller para área cliente, retornando `403 Forbidden` para `TenantAdmin`, `Buyer` e `Viewer`).

### SEC-04 (ALTO) — Endpoints `/api/tenant/branches` abertos a clientes e vazando `Filial.Token`
- **Local:** `NEXO-COMPRAS/backend/Controllers/TenantController.cs:193-227`
- **Evidência:**
  - `GET /api/tenant/branches` (l. 193–194) herda `[Authorize(Roles = "TenantAdmin,Buyer,Viewer,PlatformAdmin,AdministradorGeral")]` e retorna `db.Filiais.ToListAsync()` — expondo a entidade completa, incluindo `Token` de integração.
  - `POST /api/tenant/branches` (l. 196–227) permite que `TenantAdmin` crie filiais diretamente pela API, sem sequer registrar evento em `audit.Add(...)`.
- **Impacto:** Contorna completamente a remoção da tela no frontend; qualquer cliente pode criar ou consultar filiais e extrair tokens de sincronização via API.
- **Mitigação obrigatória:**
  - Restringir `GET` e `POST /api/tenant/branches` a `[Authorize(Roles = "PlatformAdmin,AdministradorGeral")]` (ou removê-los e direcionar o painel admin para `/api/admin/filiais`).
  - Se alguma tela operacional futura precisar apenas de um seletor somente-leitura de unidades (ex.: filtro de cotação), criar um DTO mínimo `{ id, codigo, nome }` sem `Token`, somente se explicitamente autorizado pelo produto; caso contrário, bloquear totalmente conforme Item 4.

### SEC-05 (ALTO) — Rotas e menu "Filiais e Unidades" expostos no painel do cliente
- **Local:** `NEXO-COMPRAS/frontend/src/App.tsx:127,229` e `NEXO-COMPRAS/frontend/src/layouts/AppLayout.tsx:194`
- **Evidência:**
  - `AppLayout.tsx:194` renderiza `<NavItem to="/filiais" icon={Store} label="Filiais e Unidades" />` no ambiente cliente.
  - `App.tsx:127` e `App.tsx:229` montam `<Route path="filiais" element={<Filiais />} />` sem guarda `adminOnly`.
- **Mitigação obrigatória:**
  - Remover o item "Filiais e Unidades" de `AppLayout.tsx` (e qualquer atalho/botão em outras páginas do cliente).
  - Remover as rotas `filiais` em `App.tsx` (sob `/` e `/:slug`), garantindo que acesso direto a `/filiais` ou `/:slug/filiais` redirecione ou exiba `403 Acesso Não Autorizado` para não-admins.
  - Manter `/admin/filiais` protegida por `<ProtectedRoute adminOnly>`.

### SEC-06 (ALTO) — `ServicosController`: RBAC ausente (`Viewer` pode gravar/enviar) e IDOR na criação
- **Local:** `NEXO-COMPRAS/backend/Controllers/ServicosController.cs:15, 223, 279-302, 312-478`
- **Evidência:**
  - Classe decorada apenas com `[Authorize]` (l. 15). Nenhuma ação restringe escrita por perfil.
  - Em `Criar()` (l. 223 e 279–302), `r.FilialId` e `r.FornecedoresIds` são inseridos diretamente sem verificar se pertencem ao `tenantId` atual.
  - Em `EnviarParaFornecedores()` (l. 312–478), o isolamento de `Fornecedores` **está corretamente protegido** pelo query filter de `_db.Fornecedores` (l. 347–366) e registra auditoria (`CotacaoServicoEnvioPreparado`, l. 458). Porém:
    - O link de acesso é montado com `Request.Host` (l. 105 e 353), sujeito a Host Header Injection caso o reverse proxy não valide `Host`.
    - Reenvios rotacionam `acesso.Token` e `acesso.CodigoHash` incondicionalmente (l. 419–427), podendo invalidar um link já em uso por fornecedor ou gerar duplicidade se não houver idempotência.
- **Mitigação obrigatória:**
  1. Aplicar `[Authorize(Roles = "TenantAdmin,Buyer,PlatformAdmin,AdministradorGeral")]` em todas as ações de mutação (`Criar`, `EnviarParaFornecedores`, `AdicionarFornecedor`, `AvaliarProposta`, `AprovarCotacao`, `AtualizarStatusOrdem`), mantendo `Viewer` apenas em leitura (`Listar`, `ObterPorId`, `ObterComparacao`, `ListarOrdens`, `ObterOrdemPorId`).
  2. Em `Criar()`, validar `r.FilialId` contra `_db.Filiais` e `r.FornecedoresIds` contra `_db.Fornecedores` (com query filter ativo) antes de persistir.
  3. Construir `linkAcesso` usando URL base configurada (`App:PublicBaseUrl`) em vez de `Request.Host` bruto.
  4. Garantir idempotência/proteção contra cliques duplicados e preservar token válido (ou confirmar revogação explícita) no reenvio.

### SEC-07 (ALTO) — `PortalServicoController`: Falhas de autenticação, expiração e isolamento de etapas
- **Local:** `NEXO-COMPRAS/backend/Controllers/PortalServicoController.cs:12, 24-326`
- **Evidência:**
  1. **Ausência de validação do código de acesso:** `ServicosController` gera `CodigoHash` (BCrypt de 6 dígitos), mas nenhum endpoint de `PortalServicoController` exige ou valida o código, nem verifica `acesso.Tentativas` / `acesso.BloqueadoAte`.
  2. **Expiração ignorada:** `ObterDetalhes` (l. 69–85) e `RecusarCotacao` (l. 305–315) não verificam `acesso.ExpiraEm < DateTime.UtcNow`.
  3. **Risco de IDOR em `AtividadeServicoId`:** Em `SalvarProposta` (l. 257–274), `et.AtividadeServicoId` não é validado contra a lista de atividades daquela cotação (`cs.Id` e `cs.TenantId`).
  4. **Sobrescrita após envio e auditoria sem tenant:** `SalvarProposta` não bloqueia edição quando `proposta.Status == "Enviada"`/`"Vencedora"` ou quando `cs.Status` não aceita mais propostas; `_audit.Add(...)` (l. 282) omite `cs.TenantId`, gravando log sem tenant em contexto anônimo.
- **Ponto positivo confirmado:** O portal carrega exclusivamente o registro `FornecedorServico` vinculado ao `token` (256 bits via `RandomNumberGenerator`), não expondo outros fornecedores, propostas concorrentes nem dados de outras empresas.
- **Mitigação obrigatória:**
  1. Exigir verificação do código de acesso (ou sessão de portal autenticada) com controle de `Tentativas` e `BloqueadoAte` (rate limiting / lockout).
  2. Validar `acesso.ExpiraEm >= DateTime.UtcNow` e status ativo do tenant/cotação em **todos** os endpoints (`/validar`, `/detalhes`, `/proposta`, `/recusar`).
  3. Validar que todos os `et.AtividadeServicoId` pertencem a `cs.Atividades` (`CotacaoServicoId == cs.Id && TenantId == cs.TenantId`).
  4. Bloquear mutações em propostas já finalizadas/contratadas e passar `cs.TenantId` explicitamente em `_audit.Add(...)`.

### SEC-08 (MÉDIO) — Bypass da checagem de empresa suspensa sem header `X-Tenant-Slug`
- **Local:** `NEXO-COMPRAS/backend/MultiTenancy/TenantContextMiddleware.cs:49-83`
- **Evidência:** A consulta ao registro do tenant e o bloqueio de status `Suspenso`/`Bloqueado`/`Inativo`/`Encerrado` (l. 66–71) só ocorrem dentro do `if (context.Request.Headers.TryGetValue("X-Tenant-Slug", ...))` (l. 55).
- **Impacto:** Um usuário de empresa suspensa com JWT ainda não expirado pode chamar a API diretamente omitindo o header `X-Tenant-Slug` e continuar operando até a expiração do token.
- **Mitigação recomendada:** Validar o status do tenant (com cache curto em memória, ex.: 30–60s) para toda requisição autenticada de não-admin com `tenantId.HasValue`, independentemente da presença de `X-Tenant-Slug`.

### SEC-09 (MÉDIO) — Cobertura administrativa de filiais, validação de `AgenteId` e SSRF em `AdminController`
- **Local:** `AdminController.cs:662-777` e `FilialService.cs:79, 91`
- **Evidência:**
  - `AdminController` expõe `GET /api/admin/filiais` e `POST /api/admin/tenants/{tenantId}/filiais`, mas não possui endpoints dedicados para editar, desativar, vincular ou rotacionar token sob `/api/admin/filiais/{id}`.
  - `FilialService.SalvarFilialAsync` (l. 79) atribui `filial.AgenteId = req.AgenteId` sem checar se o agente pertence ao mesmo `tenantId`.
  - `POST /api/admin/testar-conexao-erp` (l. 662) conecta via `TcpClient` em `host:port` livremente informados.
- **Mitigação recomendada:**
  - Consolidar todo o CRUD administrativo de filiais (listar, detalhar, criar, editar, ativar/desativar, renovar/revogar token) em `AdminController` com `audit.Add(...)` em cada operação.
  - Validar `AgenteId` pertence ao mesmo `TenantId` antes de vincular.
  - Restringir `TestarConexaoErp` a portas permitidas (3050/5432) e bloquear ranges de metadados de nuvem (ex.: `169.254.169.254`).

### SEC-10 (BAIXO) — Sanitização SVG por blocklist e enumeração em `/api/tenant/logo`
- **Local:** `NEXO-COMPRAS/backend/Controllers/TenantController.cs:297-312, 346-370`
- **Evidência:** `UploadLogo` aceita `.svg` com verificação por lista de substrings proibidas (`forbidden`) e `GetLogo` serve `image/svg+xml` com `[AllowAnonymous]` e `IgnoreQueryFilters()` aceitando `?tenantId=`.
- **Mitigação recomendada:** Desabilitar upload de `.svg` (aceitar apenas PNG/JPG/WEBP) ou servir arquivos com header `Content-Security-Policy: default-src 'none'; sandbox` e `X-Content-Type-Options: nosniff`.

---

## 5. Matriz de Permissões RBAC (Atual vs. Obrigatório)

Legenda: **✓** Permitido | **✕** Negado (`403 Forbidden` / bloqueado)

| Recurso / Endpoint / Rota | `AdministradorGeral` / `PlatformAdmin` | `TenantAdmin` | `Buyer` | `Viewer` | Anônimo / Fornecedor | Estado Atual (Conformidade) |
|---|---|---|---|---|---|---|
| **UI:** Menu "Filiais e Unidades" | ✕ (usa `/admin/filiais`) | **✕** | **✕** | **✕** | ✕ | **NÃO CONFORME** (visível ao cliente) |
| **UI:** `/filiais` e `/:slug/filiais` | ✕ (redireciona `/admin/filiais`) | **✕** | **✕** | **✕** | ✕ | **NÃO CONFORME** (acessível ao cliente) |
| **UI:** `/admin/filiais` | **✓** | **✕** | **✕** | **✕** | ✕ | Conforme (`ProtectedRoute adminOnly`) |
| **API:** `/api/admin/filiais` e `/api/admin/tenants/{id}/filiais` | **✓** | **✕** | **✕** | **✕** | ✕ | Conforme (`Authorize` na classe) |
| **API:** `/api/filiais/*` (GET/POST/PUT/DELETE/tokens) | **✓** (ou migrar p/ `/api/admin`) | **✕** | **✕** | **✕** | ✕ | **NÃO CONFORME** (`TenantAdmin,Buyer` liberados; `AdministradorGeral` ausente) |
| **API:** `GET/POST /api/tenant/branches` | **✓** (ou remover) | **✕** | **✕** | **✕** | ✕ | **NÃO CONFORME** (`TenantAdmin/Buyer/Viewer` leem token; `TenantAdmin` cria) |
| **API:** `GET /api/servicos` e `GET /api/servicos/{id}` | **✓** (com escopo) | **✓** (próprio tenant) | **✓** (próprio tenant) | **✓** (próprio tenant) | ✕ | Conforme (query filter ativo) |
| **API:** `POST /api/servicos`, `/{id}/enviar`, `/{id}/aprovar` | **✓** (com escopo) | **✓** (próprio tenant) | **✓** (próprio tenant) | **✕** | ✕ | **NÃO CONFORME** (`Viewer` consegue mutar/enviar) |
| **API:** `GET /api/servicos/{id}/imprimir\|pdf` e `ordens/{id}/imprimir\|pdf` | **✓** | **✓** (próprio tenant) | **✓** (próprio tenant) | **✓** (próprio tenant) | **✕** | **NÃO CONFORME** (`[AllowAnonymous]` + `IgnoreQueryFilters()`) |
| **API:** `/api/portal-servico/{token}/*` | N/A | N/A | N/A | N/A | **✓** (somente token válido + código + não expirado) | **PARCIAL** (isola fornecedor, mas falta código, expiração e validação de etapas) |

---

## 6. Avaliação de Isolamento Multiempresa

| Camada de Defesa | Situação Atual | Diagnóstico |
|---|---|---|
| **1. Autenticação JWT (`TenantContextMiddleware`)** | **Forte** (com 1 lacuna média) | `tenant_id` vem exclusivamente de claims assinadas. `X-Tenant-Id` só tem efeito para `PlatformAdmin`/`AdministradorGeral`. Validação de `X-Tenant-Slug` bloqueia cruzamento de rotas `/:slug`. **Lacuna:** status `Suspenso`/`Bloqueado` só é validado se `X-Tenant-Slug` for enviado (SEC-08). |
| **2. EF Core Global Query Filters (`NexoDbContext`)** | **Forte** | Todas as entidades operacionais (inclusive módulo de serviços e filiais) têm `HasQueryFilter(e => _t.BypassRls || e.TenantId == _t.CurrentTenantId)` e guarda anti-cross-tenant em `SaveChangesAsync`. |
| **3. Uso de `IgnoreQueryFilters()` nos Controllers** | **Crítico** | Uso indevido em `FiliaisController.ObterTenantId()` (SEC-02) e em `ServicosController` (`imprimir`/`pdf`, SEC-01) anula a camada de isolamento do EF Core. |
| **4. Portal Público de Serviços** | **Parcial** | Token de 256 bits isola a visualização ao único `FornecedorServico` vinculado (sem expor concorrentes ou outras empresas), mas falta validação de `AtividadeServicoId` cross-tenant em `SalvarProposta`, validação de expiração em todos os métodos e segundo fator (`CodigoHash`) (SEC-07). |

---

## 7. Plano de Testes de Segurança (Critérios de Aceite pós-Patch)

Os testes abaixo devem ser executados em ambiente de desenvolvimento/homologação (com massa de dados sintética, **sem** envio real a fornecedores e **sem** reset de produção) após Tony Stark e Shuri concluírem os patches:

| ID | Cenário de Teste | Ator / Sessão | Ação | Resultado Esperado (Aceite) |
|---|---|---|---|---|
| **TS-01** | Bloqueio de UI de Filiais | `TenantAdmin`, `Buyer`, `Viewer` | Acessar menu lateral e navegar diretamente para `/filiais` e `/:slug/filiais` | Item ausente no menu; URL direta redireciona ou retorna 403 |
| **TS-02** | Bloqueio de API `/api/filiais` | `TenantAdmin`, `Buyer`, `Viewer` | `GET/POST/PUT/DELETE /api/filiais` e `POST /api/filiais/{id}/renovar-token` | HTTP `403 Forbidden` em todos os verbos |
| **TS-03** | Bloqueio de API `/api/tenant/branches` | `TenantAdmin`, `Buyer`, `Viewer` | `GET /api/tenant/branches` e `POST /api/tenant/branches` | HTTP `403 Forbidden` (ou `404` se removido); zero exposição de `Filial.Token` |
| **TS-04** | Acesso exclusivo do Administrador Geral | `AdministradorGeral` e `PlatformAdmin` | Listar, criar, editar e desativar filiais via `/admin/filiais` e `/api/admin/*` | HTTP `200/201` + registro gravado em `LogsAuditoria` |
| **TS-05** | Prevenção de IDOR via Headers/Query | `TenantAdmin` (Empresa A) | Enviar `X-Tenant-Id: <EmpresaB>`, `X-Tenant-Slug: <slugB>` e `?tenantId=<EmpresaB>` em `/api/filiais` e `/api/servicos` | HTTP `403` (`ISOLAMENTO_VIOLADO`) ou dados restritos à Empresa A; nunca retorna dados da Empresa B |
| **TS-06** | Prevenção de IDOR em impressão/PDF | Anônimo e `TenantAdmin` (Empresa B) | `GET /api/servicos/{idEmpresaA}/imprimir` e `ordens/{idEmpresaA}/pdf` | `401 Unauthorized` (anônimo) e `404 Not Found` (Empresa B) |
| **TS-07** | RBAC em Cotações de Serviços | `Viewer` (Empresa A) | `POST /api/servicos`, `POST /api/servicos/{id}/enviar`, `POST /api/servicos/{id}/aprovar` | HTTP `403 Forbidden` em todas as mutações |
| **TS-08** | Isolamento no envio de serviços | `Buyer` (Empresa A) | `POST /api/servicos/{id}/enviar` passando `FornecedoresIds` contendo UUID de fornecedor da Empresa B | Fornecedor da Empresa B rejeitado (`Fornecedor não encontrado neste tenant`); nenhum `AcessoFornecedorServico` criado para ele |
| **TS-09** | Isolamento e integridade no Portal Público | Fornecedor (Token da Cotação A) | (a) Ler `/detalhes` com token expirado; (b) Enviar `/proposta` com `AtividadeServicoId` de outra cotação; (c) Tentar reenviar após `FinalizarEnvio=true` | (a) `400/403`; (b) `400 BadRequest`; (c) `400/409`; resposta nunca contém dados de outros fornecedores ou empresas |
| **TS-10** | Empresa suspensa sem `X-Tenant-Slug` | `TenantAdmin` de empresa `Suspenso` | Chamar `GET /api/servicos` com JWT válido omitindo `X-Tenant-Slug` | HTTP `403 Forbidden` (`EMPRESA_SUSPENSA`) |

---

## 8. Conformidade com Regras de Segurança e Publicação (Item 15) e Pendências

- **Conformidade desta entrega:**
  - Nenhum dado de cliente foi apagado, nenhuma migration destrutiva foi executada e nenhum reset de PostgreSQL foi realizado.
  - Nenhuma credencial ou segredo real foi exposto.
  - Nenhum código `.cs` ou `.tsx` foi alterado em paralelo a Tony Stark e Shuri.
- **Pendências para aprovação final de segurança (antes do deploy por Hank Pym):**
  1. **Tony Stark (Backend):** Corrigir SEC-01, SEC-02, SEC-03, SEC-04, SEC-06, SEC-07 e SEC-08 (e avaliar SEC-09/SEC-10).
  2. **Shuri (Frontend):** Corrigir SEC-05 (remoção completa de "Filiais e Unidades" do menu e rotas cliente).
  3. **Temperance Brennan (QA) + Elliot Alderson (Sec):** Executar e evidenciar a bateria TS-01 a TS-10 em ambiente de homologação antes de liberar publicação em produção.
