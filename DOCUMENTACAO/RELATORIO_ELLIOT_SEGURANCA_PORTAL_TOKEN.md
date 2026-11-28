# RELATÓRIO DE AUDITORIA DE SEGURANÇA — PORTALE PÚBLICO DO FORNECEDOR (TOKEN DE ACESSO)
## NEXO COMPRAS — Cotações de Serviços (Missão Crítica, Item 5 — Elliot Alderson)

**Responsável:** Elliot Alderson (Cybersecurity Engineer)  
**Revisor:** Nick Fury (CTO) / Tony Stark  
**Prioridade:** P0  
**Data:** 28/11/2026  
**Status:** done — relatório entregue. Nenhum arquivo `.cs` alterado; patches de código a cargo de Tony Stark (backend) e Shuri (frontend), com validação posterior de QA (Temperance Brennan).  
**Escopo:** Auditoria estática de código-fonte, leitura somente. Sem acesso a bases reais, sem credenciais reais, sem envio real a fornecedores, sem publicação.  
**Arquivos auditados:**
- `NEXO-COMPRAS/backend/Controllers/PortalServicoController.cs` (endpoints públicos `/api/portal-servico/{token}/validar|detalhes|proposta|recusar`)
- `NEXO-COMPRAS/backend/Controllers/ServicosController.cs` (geração de links, geração de token/código, `/api/servicos/{id}/enviar`, impressão `[AllowAnonymous]`)
- `NEXO-COMPRAS/backend/Controllers/PortalController.cs` (fluxo de referência já correto: token + código, `/api/portal/*`)
- `NEXO-COMPRAS/backend/Controllers/CotacoesController.cs` (referência de link via `Portal:BaseUrl`)
- `NEXO-COMPRAS/backend/Program.cs` (rate limiting, JWT, CORS, URLs)
- `NEXO-COMPRAS/backend/Security/JwtService.cs` (tokens de portal)
- `NEXO-COMPRAS/backend/Data/NexoDbContext.cs` (filtros globais de tenant)
**Referências:** `DOCUMENTACAO/MISSAO_CRITICA_TOKEN_PORTAL_FORNECEDOR.md` (Item 5) e `DOCUMENTACAO/MISSAO_12_AGENTES_NEXO_COMPRAS.md` (Item 1).  
**Relatório relacionado:** `RELATORIO_ELLIOT_SEGURANCA_MULTITENANT.md` (achados SEC-01 e SEC-07 reforçados abaixo).

---

## 1. Resumo executivo e parecer de segurança

**Parecer: NÃO APTO PARA PRODUÇÃO no fluxo atual de `portal-servico`**, até a aplicação e validação das correções.

O link enviado ao fornecedor está quebrado por causa raiz de código (não de DNS): `ServicosController` monta a URL de acesso com `Request.Scheme + "://" + Request.Host`, que no Railway resolve para `http://nexo-api-production-af6c3e51.up.railway.app/portal-servico/{token}` — HTTP, host da API, não o domínio público HTTPS do frontend. O fornecedor recebe um link que não carrega o portal público e, mesmo que carregasse, `PortalServicoController` expõe endpoints `[AllowAnonymous]` que não validam o segundo fator (código de 6 dígitos já gerado e armazenado), ignoram expiração na maioria dos métodos e não têm rate limiting, violando vários requisitos do Item 5 da missão crítica.

A implementação de referência já correta existe em `PortalController.cs` (duas etapas: link + código, lockout, JWT de sessão curto com chave distinta, rate limiting, revalidação de revogação/expiração a cada requisição) e em `CotacoesController.cs:18` (link via `config["Portal:BaseUrl"]`). A correção é consistente com o que já está implementado nesses dois arquivos.

| Requisito Item 5 | Situação atual (`portal-servico`) |
|---|---|
| Token imprevisível | ✅ `RandomNumberGenerator.GetBytes(32)` → 256 bits |
| Validação no backend | ⚠️ Parcial: apenas `/validar` checa expiração; nenhum valida código |
| Isolamento por empresa | ✅ Consulta por token único vincula fornecedor/cotação/tenant |
| Associação fornecedor × cotação | ✅ Correta no modelo e na consulta |
| Proteção contra IDOR | ❌ `AtividadeServicoId` não validado em `SalvarProposta` |
| Proteção contra enumeração | ❌ Sem rate limiting nos endpoints públicos |
| Rate limiting | ❌ Ausente em `/validar`, `/detalhes`, `/proposta`, `/recusar` |
| Expiração configurável | ❌ Fixa: `DataLimiteResposta.AddDays(1)` |
| Revogação de acesso | ✅ Flag `Revogado` checada |
| Logs sem exposição do token | ✅ Logs não incluem o token |
| HTTPS obrigatório em produção | ❌ Link gerado em HTTP; `RequireHttpsMetadata = false`; sem HSTS |

---

## 2. Causa raiz da falha do link

**Local:** `NEXO-COMPRAS/backend/Controllers/ServicosController.cs`, linhas 105 e 353.

**Evidência:**
```csharp
var baseUrl = $"{Request.Scheme}://{Request.Host}";          // l. 105 (ObterPorId)
// ...
var linkAcesso = $"{baseUrl}/portal-servico/{acesso.Token}"; // l. 353 (EnviarParaFornecedores)
```

No Railway, `Request.Scheme` = `http` e `Request.Host` = `nexo-api-production-af6c3e51.up.railway.app`, produzindo:

```
http://nexo-api-production-af6c3e51.up.railway.app/portal-servico/f957b14371e11c571909cb69948588b0f37babbf8250c11be5bffd86625d7b40
```

Problemas:
1. Esquema HTTP (não HTTPS), proibido em produção pelo Item 5.
2. Host da API, não o domínio público do frontend (`nexoscompras.com.br` ou equivalente).
3. Caminho `/portal-servico/` aponta para o controlador antigo e menos seguro (`PortalServicoController`), em vez do fluxo de duas etapas de `PortalController` (`/api/portal/cotacao/{token}/acessar`).

**Contraste positivo:** `CotacoesController.cs:18` já faz corretamente:
```csharp
private string LinkFor(string token) => $"{(config["Portal:BaseUrl"] ?? "http://localhost:5173").TrimEnd('/')}/cotacao/{token}";
```

---

## 3. Quadro de achados priorizados (portal do fornecedor)

| ID | Severidade | OWASP | Local (linhas) | Resumo | Status |
|---|---|---|---|---|---|
| **POR-01** | CRÍTICO | A01 / A02 | `ServicosController.cs:105, 353` | Link público montado com `Request.Host` (HTTP da API no Railway), não com URL pública HTTPS configurada | Aberto (Patch Tony) |
| **POR-02** | CRÍTICO | A07 | `PortalServicoController.cs:24-326` | `CodigoHash` (6 dígitos BCrypt) nunca validado em nenhum endpoint do portal; nenhuma etapa de autenticação de segundo fator | Aberto (Patch Tony) |
| **POR-03** | ALTO | A01 / A07 | `PortalServicoController.cs:69-85, 305-315` | `ExpiraEm` ignorado em `/detalhes` e `/recusar`; só `/validar` checa expiração | Aberto (Patch Tony) |
| **POR-04** | ALTO | A01 | `PortalServicoController.cs:257-274` | `AtividadeServicoId` aceito sem validar pertencimento à cotação/tenant do token (IDOR de etapas) | Aberto (Patch Tony) |
| **POR-05** | ALTO | A04 / A07 | `PortalServicoController.cs:24-326` | Nenhum `[EnableRateLimiting]` em `/validar`, `/detalhes`, `/proposta`, `/recusar` — força bruta e enumeração de tokens viáveis | Aberto (Patch Tony) |
| **POR-06** | MÉDIO | A02 | `NexoDbContext.cs:310-315`; `ServicosController.cs:296, 419` | Token armazenado em texto claro (`AcessoFornecedorServico.Token`); vazamento do banco torna todos os links imediatamente usáveis | Recomendação |
| **POR-07** | MÉDIO | A07 | `ServicosController.cs:298, 421` | Expiração fixa (`DataLimiteResposta.AddDays(1)`), não configurável por tenant/sistema | Recomendação |
| **POR-08** | MÉDIO | A01 | `PortalServicoController.cs:211-291, 282` | Sobrescrita de proposta após envio não bloqueada; `_audit.Add(...)` omite `cs.TenantId` em contexto anônimo | Aberto (Patch Tony) |
| **POR-09** | MÉDIO | A01 | `PortalServicoController.cs:27, 71, 193, 308` | `IgnoreQueryFilters()` em todos os endpoints anula o filtro global de tenant do EF Core (defesa em profundidade perdida) | Recomendação |
| **POR-10** | BAIXO | A02 | `Program.cs:110, 126` | `RequireHttpsMetadata = false` nos esquemas JWT; ausência de enforce/HSTS de HTTPS no pipeline | Recomendação (Hank Pym) |

Reforço dos achados do relatório anterior:
- **SEC-01 (CRÍTICO)** permanece válido e é agravado pelo portal: `ServicosController.cs:853-902` (`imprimir`/`pdf` de cotações e ordens) mantém `[AllowAnonymous]` + `IgnoreQueryFilters()`, expondo documentos comerciais de qualquer empresa pelo UUID — mesmo vetor de IDOR que permite adivinhar/acessar recursos alheios no fluxo de serviços.
- **SEC-07 (ALTO)** é confirmado e detalhado acima como POR-02, POR-03, POR-04 e POR-08: ausência de validação do código de acesso, expiração ignorada, falta de validação de pertencimento de etapas e auditoria sem tenant no `PortalServicoController`.

---

## 4. Detalhamento técnico dos achados

### POR-01 (CRÍTICO) — Link do fornecedor aponta para HTTP da API no Railway
- **Evidência:** `ServicosController.cs:105` (`ObterPorId`) e `ServicosController.cs:353` (`EnviarParaFornecedores`) constroem `baseUrl` com `Request.Scheme + "://" + Request.Host`.
- **Impacto:** Fornecedor recebe `http://...up.railway.app/portal-servico/{token}`; link não funciona como portal público HTTPS do frontend. Quebra o fluxo completo de envio de cotação (Item 1 da missão 12 e Item 5 da missão crítica).
- **Mitigação:** Montar `linkAcesso` a partir de `config["Portal:BaseUrl"]` (variável de ambiente `App:PublicBaseUrl` ou similar) com esquema HTTPS fixo, igual a `CotacoesController.LinkFor`. Forçar HTTPS em produção (HSTS / `RequireHttps` ou no reverse proxy), nunca gerar links a partir do `Host` da requisição.

### POR-02 (CRÍTICO) — Segundo fator (código de acesso) não validado
- **Evidência:** `ServicosController.cs:286-287` gera `CodigoHash` (BCrypt de código numérico de 6 dígitos); `PortalServicoController.cs` não possui nenhum endpoint que receba ou verifique código, nem usa `acesso.Tentativas` / `acesso.BloqueadoAte`.
- **Impacto:** Qualquer pessoa que obtenha o token (link, log, histórico de navegador) acessa a cotação integralmente. Viola "Token deve funcionar como credencial de acesso restrita" e "Validação no backend" do Item 5.
- **Mitigação:** Adotar o fluxo de duas etapas já implementado em `PortalController.cs:32-62` (link + código, BCrypt.Verify, controle de tentativas e lockout de 15 min após 5 falhas) ou exigir o código antes de `/detalhes` e `/proposta`.

### POR-03 (ALTO) — Expiração ignorada na maioria dos endpoints
- **Evidência:** `PortalServicoController.cs:38` checa `ExpiraEm` somente em `/validar`. `/detalhes` (l. 69-85) e `/recusar` (l. 305-315) não verificam `acesso.ExpiraEm < DateTime.UtcNow`.
- **Impacto:** Link expirado ainda permite visualizar detalhes e recusar a cotação após o prazo.
- **Mitigação:** Validar `ExpiraEm >= DateTime.UtcNow` (e status do tenant/cotação) em todos os endpoints, como `PortalController.cs:75`.

### POR-04 (ALTO) — IDOR nas etapas da proposta
- **Evidência:** `SalvarProposta` (l. 257-274) itera `r.Etapas` e grava `AtividadeServicoId = et.AtividadeServicoId` sem verificar se a atividade pertence a `cs.Id` / `cs.TenantId`.
- **Impacto:** Um fornecedor pode associar etapas de outra cotação/empresa à própria proposta, corrompendo dados e possibilitando IDOR entre tenants.
- **Mitigação:** Validar que todo `et.AtividadeServicoId` existe em `cs.Atividades` com `CotacaoServicoId == cs.Id && TenantId == cs.TenantId` antes de gravar.

### POR-05 (ALTO) — Sem rate limiting nos endpoints públicos do portal
- **Evidência:** Nenhum dos métodos de `PortalServicoController.cs` tem `[EnableRateLimiting]`; `Program.cs:70-100` define políticas `portal-acesso` (30/min) e `portal` (120/min) usadas apenas por `PortalController`.
- **Impacto:** Enumeração/força bruta de tokens de 256 bits é inviável por entropia, mas a ausência de limite facilita negação de serviço e exploração de outros achados (POR-02, POR-03).
- **Mitigação:** Aplicar `[EnableRateLimiting("portal-acesso")]` em `/validar`, `/detalhes`, `/proposta`, `/recusar` (ou migrar o fluxo para `PortalController`, que já tem as políticas).

### POR-06 (MÉDIO) — Token em texto claro no banco
- **Evidência:** `NexoDbContext.cs:310-315` define `Token` com índice único, sem hash; `ServicosController.cs:296, 419` persistem o token plano.
- **Impacto:** Vazamento/escapulamento do banco expõe imediatamente todos os links de portal ativos (credencial de portador).
- **Mitigação:** Armazenar apenas o hash do token (ex.: SHA-256 ou BCrypt) e exibir o token plano somente no momento da geração/envio, como já se faz com `CodigoHash`.

### POR-07 (MÉDIO) — Expiração não configurável
- **Evidência:** `ServicosController.cs:298, 421` fixam `ExpiraEm = c.DataLimiteResposta.AddDays(1)`.
- **Impacto:** Não há como ajustar a janela de acesso independentemente do prazo da cotação, exigido por "Expiração configurável" do Item 5.
- **Mitigação:** Ler expiração de configuração por tenant (`ConfiguracaoTenant` / variável de ambiente) com fallback seguro.

### POR-08 (MÉDIO) — Sobrescrita pós-envio e auditoria sem tenant
- **Evidência:** `SalvarProposta` (l. 211-291) permite editar proposta mesmo após `Status == "Enviada"`; `_audit.Add(...)` (l. 282) não passa `cs.TenantId`.
- **Impacto:** Alteração indevida de proposta já enviada e logs de auditoria sem rastreamento de empresa em contexto anônimo.
- **Mitigação:** Bloquear mutações quando proposta estiver `Enviada`/`Vencedora` ou cotação encerrada; passar `cs.TenantId` explicitamente no `audit.Add`.

### POR-09 (MÉDIO) — `IgnoreQueryFilters()` nos endpoints públicos
- **Evidência:** `PortalServicoController.cs:27, 71, 193, 308` usam `.IgnoreQueryFilters()` em todas as consultas.
- **Impacto:** Anula a camada de isolamento do EF Core (`NexoDbContext.cs:457`). Como a busca é por token único, o risco direto de IDOR é baixo, mas remove defesa em profundidade e pode expor registros excluídos logicamente.
- **Mitigação:** Remover `IgnoreQueryFilters()` e confiar no filtro global de `TenantId`, mantendo a consulta pelo token.

### POR-10 (BAIXO) — Transporte HTTPS não forçado no pipeline
- **Evidência:** `Program.cs:110, 126` definem `RequireHttpsMetadata = false` (validação de metadados, não da requisição); não há `app.UseHttpsRedirection()` nem HSTS.
- **Impacto:** Em produção, tráfego de tokens e propostas pode percorrer HTTP se o reverse proxy não impor HTTPS.
- **Mitigação:** HSTS + redirecionamento HTTPS no pipeline de produção (responsabilidade de Hank Pym/infra).

---

## 5. Controles confirmados (positivos)

- Token de acesso com 256 bits de entropia (`RandomNumberGenerator.GetBytes(32)`, hex) — não previsível (não é GUID, timestamp, CNPJ ou sequencial), conforme exigido pelo Item 5.
- Token vinculado a `TenantId`, `FornecedorServico` e `CotacaoServico`; consulta por token isola o fornecedor de concorrentes e de outras empresas (positivo já anotado em SEC-07).
- Flag `Revogado` checada em todos os endpoints do `PortalServicoController` (revogação funciona).
- `PortalController.cs` já implementa o padrão correto: duas etapas (token + código de 12 dígitos), `BCrypt.Verify`, `MaxTentativas = 5` com `BloqueadoAte` de 15 min, rate limiting `portal-acesso` (30/min) e `portal` (120/min), JWT de sessão curto (120 min) com chave distinta (`PortalKey`) e audiência `nexo-portal`, revalidação de revogação/expiração a cada requisição (`Sessão`, l. 68-77), upload de anexos com validação de magic bytes e limite de 5 arquivos, auditoria com `TenantId`.
- `ServicosController.EnviarParaFornecedores` isola fornecedores por tenant via filtro global (`_db.Fornecedores` com query filter ativo) — compatível com TS-08 do relatório anterior.
- Filtros globais de tenant (`NexoDbContext.cs:454-461`) e guarda anti-cross-tenant em `SaveChangesAsync` (l. 476-487) — defesa em profundidade para o módulo de serviços.

---

## 6. Recomendações e próximos passos (sem alteração de código por mim)

1. **Tony Stark (backend):**
   - Corrigir POR-01: `linkAcesso` a partir de `Portal:BaseUrl`/`App:PublicBaseUrl` (HTTPS), nunca `Request.Host`.
   - Corrigir POR-02, POR-03, POR-04, POR-05, POR-08 no `PortalServicoController` (ou redirecionar o fluxo para `PortalController` já correto).
   - Avaliar POR-06 (hash do token), POR-07 (expiração configurável) e POR-09 (remover `IgnoreQueryFilters`).
2. **Shuri (frontend):** Garantir que o portal consuma a URL gerada pela API sem reconstruir links localmente (Item 3 da missão crítica: "Não exibir link fictício ou construído localmente sem confirmação da API").
3. **Hank Pym (infra):** HTTPS obrigatório em produção, HSTS, domínio público estável; CORS restrito a origens oficiais.
4. **Temperance Brennan (QA) + Elliot (segurança):** Executar bateria de testes do portal em homologação (token inválido/revogado/expirado, alteração de identificadores na URL, token de outro fornecedor, nenhum dado de outra empresa exposto, mais de um fornecedor na mesma cotação, reenvio de link) — sem envio real a fornecedores.
5. **Nick Fury:** Consolidar e aprovar a entrega antes de qualquer publish (Item 9 da missão crítica).

---

## 7. Restrições respeitadas nesta entrega

- Nenhum arquivo `.cs`, `.tsx` ou banco de dados foi modificado.
- Nenhuma base de produção acessada; nenhum dado real apagado ou resetado.
- Nenhuma credencial ou segredo real exposto ou utilizado.
- Nenhum envio real a fornecedores executado.
- Nenhuma alteração publicada; coordenado com Tony Stark e Shuri para evitar conflitos de patch.

---

**Entregável:** `DOCUMENTACAO/RELATORIO_ELLIOT_SEGURANCA_PORTAL_TOKEN.md` (este arquivo).  
**Próximo marco:** aplicação dos patches POR-01 a POR-08 por Tony Stark/Shuri e validação de segurança por QA antes da aprovação de publicação por Nick Fury.
