# UPGRADES V2 — VALIDAÇÃO DE SEGURANÇA FASE 5 (PÓS-IMPLEMENTAÇÃO)
## NEXO COMPRAS — Upgrades, Atualizações, Modernização Visual e Expansão Comercial

**Responsável:** Elliot Alderson (Cybersecurity Engineer)  
**Revisor:** Nick Fury (CTO)  
**Prioridade:** P0  
**Branch:** `feat/nexo-upgrades-expansao`  
**Pasta:** `C:\Users\sergi\OneDrive\Desktop\pedido_compras\NEXO-COMPRAS`  
**Escopo:** Somente leitura e auditoria (git diff + leitura direta dos arquivos alterados). Nenhum código editado, nenhum commit/push/deploy, nenhum teste destrutivo contra produção, nenhum dado real acessado.  
**Referência:** `DOCUMENTACAO/UPGRADES_V2_ELLIOT_SEGURANCA.md` (bloqueadores da Fase 1)

---

## 1. Parecer Final de Segurança — FASE 5

**Status: APROVADO COM RESSALVAS**

Todos os bloqueadores **Críticos** e **Altos** da Fase 1 foram efetivamente corrigidos na implementação de Tony Stark (backend) e Edna Moda (landing-page). Não há bloqueador restante de severidade Crítica ou Alta. As ressalvas restantes são de severidade Média (defesa em profundidade e exposição de relatórios a `Viewer`) e um item pré-existing fora do escopo Crítico/Alto da Fase 1 (`FiliaisController.ObterTenantId`).

Recomendo liberação para homologação sujeita à correção das ressalvas antes da produção.

---

## 2. Arquivos Alterados Relevantes (git diff)

Backend alterados: `CotacoesController.cs`, `PedidosController.cs`, `ServicosController.cs`, `ProdutosController.cs`, `FornecedoresController.cs`, `HistoricoController.cs`, `RelatoriosController.cs`, `LeadsController.cs` (novo), `NexoDbContext.cs`, `Program.cs`, `DTOs/AuthAndAdminDtos.cs`, `Models/OperationModels.cs`, `Models/TenantModels.cs`.  
Frontend alterados: `AppLayout.tsx` e páginas Tenant.  
Landing-page alteradas: `config.js`, `index.html`, `script.js`, `styles.css`.

---

## 3. Validação dos Bloqueadores da Fase 1

### UPG-01 — CRÍTICO — IDOR sem autenticação em impressão/PDF de Cotações de Compra — CORRIGIDO
- **Antes:** `[AllowAnonymous]` + `.IgnoreQueryFilters()` em `GET /api/cotacoes/{id}/imprimir` e `/pdf`.
- **Depois:** `[Authorize(Roles = "TenantAdmin,Buyer,Viewer,PlatformAdmin")]`; removido `IgnoreQueryFilters()`; consulta `FirstOrDefaultAsync(x => x.Id == id && x.TenantId == tenantId)`; validação explícita de tenant em `Itens`, `Fornecedores`, `Fornecedor`, `Resposta` e `Resposta.Itens`; tenantInfo/comprador filtrados por `tenantId`.
- **Evidência:** `CotacoesController.cs` linhas 452–491.

### UPG-02 — CRÍTICO — IDOR sem autenticação em impressão/PDF de Pedidos de Compra — CORRIGIDO
- **Antes:** `[AllowAnonymous]` + `.IgnoreQueryFilters()` em `GET /api/pedidos/{id}/imprimir` e `/pdf`.
- **Depois:** `[Authorize(Roles = "TenantAdmin,Buyer,Viewer,PlatformAdmin")]`; removido `IgnoreQueryFilters()`; consulta `...FirstOrDefaultAsync(x => x.Id == id && x.TenantId == tenantId)`; validação explícita de `p.Fornecedor.TenantId`, `p.Cotacao.TenantId`, `p.Itens[i].TenantId` e `i.Produto.TenantId`.
- **Evidência:** `PedidosController.cs` linhas 502–529.

### UPG-03 — ALTO — RBAC ausente no ServicosController (Viewer podia gravar) — CORRIGIDO
- **Antes:** classe `[Authorize]` genérica; `Viewer` podia criar/enviar/aprovar/avaliar/alterar-status.
- **Depois:** classe mantém `[Authorize]`, mas todas as ações de gravação têm `[Authorize(Roles = "TenantAdmin,Buyer")]`: `Criar` (212), `EnviarParaFornecedores` (333), `AdicionarFornecedor` (511), `AvaliarProposta` (679), `AprovarCotacao` (709), `AtualizarStatusOrdem` (858). Leitura (`Listar`, `ObterPorId`, `ObterComparacao`, `ListarOrdens`, `ObterOrdemPorId`) permanece aberta a autenticados.
- **Evidência:** `ServicosController.cs` (grep de `[Authorize`).

### UPG-04 — ALTO — Isolamento estrito de TenantId — CORRIGIDO nos pontos avaliados
- `PUT /api/produtos/{id}` (`ProdutosController.Update`): `tenant.CurrentTenantId` + `FirstOrDefaultAsync(x => x.Id == id && x.TenantId == tenantId)`. (l. 174–176)
- `POST /api/cotacoes/{id}/aplicar-recomendacao` (`CotacoesController.AplicarRecomendacao`): `tenantId` + `Full().FirstOrDefaultAsync(c => c.Id == id && c.TenantId == tenantId)` + validação de que itens e fornecedores-cotação pertencem à cotação/tenant (`x.CotacaoId == id && x.TenantId == tenantId`). (l. 241–266)
- Download de anexos (`CotacoesController.DownloadAnexo`): `tenantId` + filtro `x.TenantId == tenantId` na navegação `AnexosResposta -> Resposta -> CotacaoFornecedor -> Cotacao` + checa explícita de `TenantId` em resposta/fornecedorServico/cotação. (l. 152–164)
- `PedidosController.ObterPorId`, `AtualizarStatus`, `GerarDaCotacao`, `CriarDireto`: todos filtram por `TenantId == tenantId`.
- **Evidência:** `ProdutosController.cs` (l. 93–95, 112–113, 127–128, 174–176), `CotacoesController.cs` (l. 241–266, 152–164), `PedidosController.cs` (l. 203–210, 289–298, 431–435, 114–121).

### UPG-05 — ALTO — Validação de FilialId — CORRIGIDO
- `CotacoesController.Create`: `if (r.FilialId.HasValue && !await db.Filiais.AnyAsync(f => f.Id == r.FilialId.Value && f.TenantId == tenantId)) return BadRequest(...)`.
- **Evidência:** `CotacoesController.cs` l. 63–64.

### UPG-06 — ALTO — Download de anexo sem checa de tenant — CORRIGIDO
- Veja UPG-04 (mesmo endpoint `DownloadAnexo`, agora com validação explícita de tenant em toda a cadeia).
- **Evidência:** `CotacoesController.cs` l. 149–166.

### UPG-09 — BAIXO — Segurança de POST /api/leads (landing page) — CORRIGIDO
- Novo `LeadsController` (`[AllowAnonymous]`, intencional para captura pública) com:
  - `[EnableRateLimiting("leads")]`: 5 req/min por IP (fixed window, `Program.cs`).
  - `[EnableCors("landing-leads")]`: apenas origens de `LEADS_ALLOWED_ORIGINS`, método POST (Program.cs).
  - Honeypot: campo `website` não-vazio rejeita a requisição (l. 32–33).
  - Consentimento LGPD obrigatório (l. 34–35).
  - Validação server-side de todos os 6 campos, tamanhos máximos, rejeição de caracteres de controle, WhatsApp com DDD 11–99 e 10–11 dígitos (l. 36–45).
  - Nenhum segredo, chave ou endpoint de produção hard-coded no frontend.
- Landing-page: `config.js` define `window.NEXO_LEAD_ENDPOINT = "/api/leads"` (sem segredo); `script.js` valida cliente, honeypot, consentimento, envia com `credentials: 'omit'`, usa `textContent` (sem `innerHTML` → sem reflected XSS via formulário).
- **Evidência:** `LeadsController.cs` (l. 1–66), `Program.cs` (políticas `leads` e `landing-leads`), `landing-page/config.js`, `landing-page/script.js`.

---

## 4. Ressalvas Restantes (não bloqueiam homologação, devem ser tratadas antes da produção)

| # | Severidade | Item | Local | Observação |
|---|---|---|---|---|
| R-01 | MÉDIO | Relatórios acessíveis a `Viewer` | `RelatoriosController.cs` (classe `[Authorize]`, l. 13) | `Viewer` consegue ver relatórios financeiros/operacionais (compras, economia, fornecedores, produtos, cotações, serviços, OS, pontualidade). Recomendado restringir a `TenantAdmin,Buyer,PlatformAdmin,AdministradorGeral`. |
| R-02 | MÉDIO | Histórico acessível a `Viewer` | `HistoricoController.cs` (classe `[Authorize]`, l. 11) | `Viewer` acessa histórico de preços e indicadores de compras. Mesma recomendação de R-01. |
| R-03 | MÉDIO | Impressões de Serviço/OS sem checa explícita de tenant | `ServicosController.cs` `ImprimirCotacaoServico` (l. 880) e `ImprimirOrdemServico` (l. 903) | `[Authorize]` genérico e carregam por Id sem `&& x.TenantId == tenantId` (rely apenas no global query filter). Funcionam enquanto o filtro global estiver ativo, mas perdem defesa em profundidade se `IgnoreQueryFilters()`/`BypassRls` for usado. Alinhar com o padrão corrigido em UPG-01/UPG-02. |
| R-04 | MÉDIO (pré-existing) | `FiliaisController.ObterTenantId()` inseguro | `FiliaisController.cs` (l. 17–49) | Mantém `IgnoreQueryFilters()` + fallback para 1º tenant ativo (SEC-02/UPG-07 do relatório anterior). Fora do escopo Crítico/Alto da Fase 1, mas permanece como risco conhecido. |

---

## 5. Confirmação: Remoção do rótulo `TenantAdmin` (UPG-10)

A remoção visual do rótulo `TenantAdmin` em `AppLayout.tsx` não alterou nenhuma regra de autorização/JWT/role. A autorização continua sendo exclusivamente server-side via `[Authorize(Roles=...)]` nos controllers. Nenhum componente de frontend condiciona exibição ou permissão à presença do rótulo `TenantAdmin`.  
**Conforme.** Não há impacto na autorização.

---

## 6. Controles Positivos Confirmados (Fase 5)

1. `CotacoesController.Create`, `ServicosController.Criar`, `PedidosController.CriarDireto`/`GerarDaCotacao` definem `TenantId = tenant.CurrentTenantId.Value` explicitamente ao persistir.
2. `ServicosController.PublicPortalBaseUrl()` mantém força HTTPS, rejeita `localhost` em produção (causa raiz do relatório de token do portal já corrigida).
3. `CotacoesController` e `PedidosController` impressões/PDF usam `[Authorize]` (não `[AllowAnonymous]`).
4. Filtros globais de query cobrem entidades da V2 (`CotacaoServico`, `AtividadeServico`, `FornecedorServico`, `AcessoFornecedorServico`, `PropostaServico`, `OrdemServico`, `Produto.PrecoAnterior`).
5. Rate limiting (5 req/min/IP) e CORS restrito por origem para `/api/leads`.
6. Nenhum segredo/chave/credencial no frontend ou landing-page.

---

## 7. Conformidade com Regras Obrigatórias (Fase 5)

- Nenhum arquivo `.cs` ou `.tsx` modificado nesta validação (somente leitura). — ✓
- Nenhum commit/push/deploy executado. — ✓
- Nenhum teste destrutivo contra produção. — ✓
- Nenhum banco, credencial ou dado real de cliente acessado. — ✓
- Nenhum dado privado de empresa publicado. — ✓

---

## 8. Recomendação para a Fase 3 / Produção

1. Corrigir as ressalvas R-01, R-02, R-03 (restringir relatórios/histórico a papéis adequados; alinhar impressões de Serviço/OS ao padrão `tenantId` explícito).
2. Avaliar R-04 (`FiliaisController.ObterTenantId`) no ciclo de correções de filiais.
3. Executar bateria de testes de segurança em homologação com massa sintética (análoga a TS-01 a TS-10), estendida a `POST /api/leads` (rate limiting, honeypot, consentimento) e às impressões corrigidas.
4. Revalidação de Elliot Alderson antes do deploy por Hank Pym.

**Arquivo entregue:** `C:\Users\sergi\OneDrive\Desktop\pedido_compras\DOCUMENTACAO\UPGRADES_V2_ELLIOT_VALIDACAO_FASE5.md`
