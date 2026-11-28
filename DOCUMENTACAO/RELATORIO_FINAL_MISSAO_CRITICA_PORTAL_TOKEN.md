# RELATÓRIO CONSOLIDADO — MISSÃO CRÍTICA: TOKEN E LINK DO PORTAL DO FORNECEDOR
## NEXO COMPRAS | COTAÇÕES DE SERVIÇOS

**Data:** 28/11/2026  
**Coordenador:** Nick Fury (CTO)  
**Agentes envolvidos:** Tony Stark (Backend), Shuri (Frontend), Spock (Banco de Dados), Elliot Alderson (Segurança), Hank Pym (DevOps/Railway), Temperance Brennan / Heisenberg (QA).  
**Status da entrega:** **IMPLEMENTADO E AUDITADO — BLOQUEADO NA EXECUÇÃO DE TESTES INTEGRADOS (QA) E PUBLICAÇÃO**

> [!WARNING]
> **Regra de integridade cumprida:** Como o PostgreSQL de homologação (`127.0.0.1:5433`) permanece inacessível (conexão recusada), os 5 testes integrados de QA não puderam ser executados contra o banco local e o novo link gerado não pôde ser testado fim-a-fim em homologação. **Nenhuma publicação (deploy) foi realizada** e **não se afirma que o problema em produção está resolvido sem o teste em janela anônima após deploy/homologação**.

---

## 1. Causa Raiz da Falha

1. **Construção incorreta da URL no Backend (`POR-01` — Crítico):**
   - `ServicosController.cs` montava o link do fornecedor usando `${Request.Scheme}://${Request.Host}/portal-servico/${acesso.Token}` (linhas 105, 353 e 437 antes da correção).
   - No Railway, isso gerava `http://nexo-api-production-af6c3e51.up.railway.app/portal-servico/{token}`:
     - Esquema `http://` inseguro (atrás de proxy reverso).
     - Host da **API backend** (`nexo-api-production...`), que é *backend-only* e não serve o bundle React (SPA) na rota `/portal-servico/:token` (retornando `404 Not Found`), enquanto as rotas da API ficam sob `/api/portal-servico/{token}/*`.
2. **Lacunas de segurança e persistência identificadas na auditoria completa:**
   - Ausência de índice único (`UNIQUE`) na coluna `Token` da tabela `AcessosFornecedorServico` (diferente de `AcessosFornecedor` de produtos).
   - `ExpiraEm` era validado apenas em `GET /api/portal-servico/{token}/validar`, mas ignorado em `/detalhes` e `/recusar` (`POR-03`).
   - `AtividadeServicoId` nas etapas da proposta não validava pertencimento à cotação do token (`POR-04` — risco de IDOR entre cotações/tenants).
   - Ausência de `[EnableRateLimiting]` nos endpoints públicos de `PortalServicoController` (`POR-05`).
   - Permitia sobrescrever proposta já enviada (`Status == "Enviada"`) e omitia `TenantId` no log de auditoria anônimo (`POR-08`).
   - Endpoints de impressão/PDF em `ServicosController` estavam com `[AllowAnonymous]` e `IgnoreQueryFilters()` (`SEC-01`).

---

## 2. Arquivos Alterados e Artefatos Entregues

### Código-fonte modificado
- [`NEXO-COMPRAS/backend/Controllers/ServicosController.cs`](file:///C:/Users/sergi/OneDrive/Desktop/pedido_compras/NEXO-COMPRAS/backend/Controllers/ServicosController.cs)
  - Método `PublicPortalBaseUrl()` exige `Portal:BaseUrl` configurado, bloqueia `localhost`/`127.0.0.1` e normaliza para `https://`.
  - Geração e reenvio de links (`ObterPorId`, `EnviarParaFornecedores`, `ConvidarFornecedor`) usam exclusivamente `PublicPortalBaseUrl()`.
  - Removido `[AllowAnonymous]` e `IgnoreQueryFilters()` dos endpoints de impressão de serviços/ordens.
- [`NEXO-COMPRAS/backend/Controllers/PortalServicoController.cs`](file:///C:/Users/sergi/OneDrive/Desktop/pedido_compras/NEXO-COMPRAS/backend/Controllers/PortalServicoController.cs)
  - Aplicado `[EnableRateLimiting("portal-acesso")]` em `/validar` e `[EnableRateLimiting("portal")]` em `/detalhes`, `/proposta` e `/recusar`.
  - Validação `AcessoExpirado(acesso)` aplicada em todos os endpoints (`/validar`, `/detalhes`, `/proposta`, `/recusar`).
  - Bloqueio de alteração quando `Proposta.Status == "Enviada"`.
  - Validação anti-IDOR garantindo que todos os `AtividadeServicoId` enviados pertencem a `cs.Atividades`.
  - Inclusão explícita de `cs.TenantId` em `_audit.Add("PropostaServicoEnviada", ...)`.
- [`NEXO-COMPRAS/backend/Data/NexoDbContext.cs`](file:///C:/Users/sergi/OneDrive/Desktop/pedido_compras/NEXO-COMPRAS/backend/Data/NexoDbContext.cs)
  - Adicionado `.HasIndex(x => x.Token).IsUnique()` no mapeamento de `AcessoFornecedorServico`.
- [`NEXO-COMPRAS/backend.tests/ServiceAndPdfTests.cs`](file:///C:/Users/sergi/OneDrive/Desktop/pedido_compras/NEXO-COMPRAS/backend.tests/ServiceAndPdfTests.cs)
  - Atualizado para validar `Portal:BaseUrl` HTTPS nos testes automatizados.
- [`NEXO-COMPRAS/frontend/src/pages/Tenant/CotacaoServicoDetalhe.tsx`](file:///C:/Users/sergi/OneDrive/Desktop/pedido_compras/NEXO-COMPRAS/frontend/src/pages/Tenant/CotacaoServicoDetalhe.tsx)
  - Usa exclusivamente `urlAcesso` / `linkAcesso` retornados pela API (sem construir URL local com `window.location`).
  - Bloqueia duplo clique durante envio, exibe confirmação somente após resposta da API, valida se a URL é HTTPS válida antes de permitir copiar/WhatsApp/abrir e exibe erros claros por fornecedor.
- [`NEXO-COMPRAS/frontend/src/pages/Portal/PortalServicoCotacao.tsx`](file:///C:/Users/sergi/OneDrive/Desktop/pedido_compras/NEXO-COMPRAS/frontend/src/pages/Portal/PortalServicoCotacao.tsx)
  - Substituídos `alert()` nativos por mensagens de feedback inline profissionais.

### Scripts e Relatórios Técnicos em `DOCUMENTACAO/`
- [`MIGRATION_ACESSO_FORNECEDOR_SERVICO_TOKEN_UNIQUE.sql`](file:///C:/Users/sergi/OneDrive/Desktop/pedido_compras/DOCUMENTACAO/MIGRATION_ACESSO_FORNECEDOR_SERVICO_TOKEN_UNIQUE.sql) — Migration SQL aditiva e não destrutiva (verifica duplicatas antes e cria índice único `CONCURRENTLY IF NOT EXISTS`).
- [`RELATORIO_SPOCK_TOKEN_PORTAL_BANCO.md`](file:///C:/Users/sergi/OneDrive/Desktop/pedido_compras/DOCUMENTACAO/RELATORIO_SPOCK_TOKEN_PORTAL_BANCO.md) — Auditoria de schema e integridade relacional.
- [`RELATORIO_ELLIOT_SEGURANCA_PORTAL_TOKEN.md`](file:///C:/Users/sergi/OneDrive/Desktop/pedido_compras/DOCUMENTACAO/RELATORIO_ELLIOT_SEGURANCA_PORTAL_TOKEN.md) — Auditoria de segurança (POR-01 a POR-10).
- [`RELATORIO_HANK_RAILWAY_PORTAL.md`](file:///C:/Users/sergi/OneDrive/Desktop/pedido_compras/DOCUMENTACAO/RELATORIO_HANK_RAILWAY_PORTAL.md) — Auditoria de infraestrutura Railway.
- [`RELATORIO_QA_PORTAL_TOKEN.md`](file:///C:/Users/sergi/OneDrive/Desktop/pedido_compras/DOCUMENTACAO/RELATORIO_QA_PORTAL_TOKEN.md) — Plano e diagnóstico dos 5 testes obrigatórios.

---

## 3. Endpoints Corrigidos

| Método e Rota | Perfil / Acesso | Correção Aplicada |
|---|---|---|
| `GET /api/servicos/{id}` | Autenticado (Tenant) | Retorna `urlAcesso` montada via `Portal:BaseUrl` em HTTPS |
| `POST /api/servicos/{id}/enviar` | Autenticado (Tenant) | Valida cotação/atividades/fornecedores do tenant, gera token CSPRNG 256 bits, persiste acesso, retorna `linkAcesso` HTTPS via `Portal:BaseUrl` e grava timeline/auditoria |
| `POST /api/servicos/{id}/fornecedores` | Autenticado (Tenant) | Gera token CSPRNG 256 bits e retorna `urlAcesso` HTTPS via `Portal:BaseUrl` |
| `GET /api/servicos/{id}/imprimir` | Autenticado (Tenant) | Removido `[AllowAnonymous]` e `IgnoreQueryFilters()` (proteção multi-tenant) |
| `GET /api/servicos/ordens/{id}/imprimir` | Autenticado (Tenant) | Removido `[AllowAnonymous]` e `IgnoreQueryFilters()` (proteção multi-tenant) |
| `GET /api/portal-servico/{token}/validar` | Público (`portal-acesso` rate limit) | Valida token, revogação, expiração e contabiliza visualização |
| `GET /api/portal-servico/{token}/detalhes` | Público (`portal` rate limit) | Passou a validar `AcessoExpirado(acesso)` além de token e revogação |
| `POST /api/portal-servico/{token}/proposta` | Público (`portal` rate limit) | Valida expiração, bloqueia reenvio após `"Enviada"`, valida `AtividadeServicoId` contra a cotação e grava auditoria com `TenantId` |
| `POST /api/portal-servico/{token}/recusar` | Público (`portal` rate limit) | Passou a validar `AcessoExpirado(acesso)` |

---

## 4. Fluxo de Geração do Token e Estrutura de Persistência

### Fluxo de geração
1. Verifica existência da cotação (`CotacoesServico`) filtrada pelo `TenantId` autenticado.
2. Exige ao menos 1 atividade e status `"Rascunho"` ou `"AguardandoPropostas"`.
3. Confirma que cada `FornecedorId` pertence ao mesmo tenant, está ativo e possui contato válido (e-mail ou telefone).
4. Gera token criptograficamente seguro de 32 bytes (256 bits) via `RandomNumberGenerator.GetBytes(32)`, convertido para hexadecimal minúsculo de 64 caracteres (`Convert.ToHexString(...).ToLowerInvariant()`).
5. Define `ExpiraEm = c.DataLimiteResposta.AddDays(1)`, `Revogado = false`, zera contadores e persiste em `AcessosFornecedorServico`.
6. Monta a URL pública com `PublicPortalBaseUrl()` (`https://<dominio-frontend>/portal-servico/<token>`), retorna ao frontend e registra o evento na timeline e auditoria.

### Estrutura de persistência (confirmada por Spock)
- `CotacaoServico` (`TenantId`, `Numero` único por tenant)
  - `1:N` → `FornecedorServico` (`TenantId`, `CotacaoServicoId`, `FornecedorId` — índice único `(CotacaoServicoId, FornecedorId)`)
    - `1:1` → `AcessoFornecedorServico` (`TenantId`, `FornecedorServicoId` único, `Token` `varchar(64)` com índice único, `CodigoHash`, `ExpiraEm`, `Revogado`, `Tentativas`, `BloqueadoAte`, `Visualizacoes`)
    - `1:1` → `PropostaServico` (`TenantId`, `FornecedorServicoId`, valores, prazos, status `"Rascunho"` / `"Enviada"`)
      - `1:N` → `PropostaServicoEtapa` (`TenantId`, `PropostaServicoId`, `AtividadeServicoId`)

---

## 5. Exemplo de Link Válido (Somente Homologação)

Com `Portal:BaseUrl` configurado para o domínio HTTPS do frontend de homologação:

```text
https://homolog.nexoscompras.com.br/portal-servico/a3f8c2d19e4b706512c9a8f4e7d2b1c09f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c
```
*(Token sintético de 64 caracteres hexadecimais / 256 bits — nenhum fornecedor real acionado).*

---

## 6. Resultados de Compilação, Testes, Acesso Público e Proposta

- **Build Backend (`dotnet build`):** ✅ **APROVADO** (0 erros, 6 avisos pré-existentes).
- **Build Frontend (`npm run build`):** ✅ **APROVADO** (`tsc && vite build` concluído com sucesso em 1,34 s).
- **Verificação da API em Produção (somente leitura por Hank Pym):**
  - `GET https://nexo-api-production-af6c3e51.up.railway.app/health` → `200 OK` (`{"status":"healthy","version":"1.0.0"}`).
  - `GET https://nexo-api-production-af6c3e51.up.railway.app/api/portal-servico/f957b14371e11c571909cb69948588b0f37babbf8250c11be5bffd86625d7b40/validar` → `200 OK` (`{"valido":true,...}`, cotação `SRV-2026-0001`).
  - `GET https://nexo-api-production-af6c3e51.up.railway.app/api/portal-servico/f957b14371e11c571909cb69948588b0f37babbf8250c11be5bffd86625d7b40/detalhes` → `200 OK` (retorna dados da cotação e atividades no endpoint da API).
  - `GET https://nexo-api-production-af6c3e51.up.railway.app/portal-servico/f957b14371e11c571909cb69948588b0f37babbf8250c11be5bffd86625d7b40` → `404 Not Found` (confirma que o serviço Railway é apenas a API e não serve a SPA do frontend).
- **Execução da Bateria de Testes T1 a T5 (QA — Heisenberg):** ❌ **BLOQUEADA**
  - `Test-NetConnection 127.0.0.1 -Port 5433` = `False`.
  - Como o PostgreSQL local de homologação está desligado/inacessível, os testes automatizados (`dotnet test`) e a abertura em janela anônima do fluxo recém-compilado de homologação seguem com status **BLOQUEADO**.
  - **Resultado do envio de proposta em homologação:** Não executado pelo bloqueio da porta `5433`.

---

## 7. Resultado da Auditoria de Segurança (Elliot Alderson)

- **Mitigados no código atual:**
  - `POR-01` (Crítico): Link forçado para `Portal:BaseUrl` em HTTPS; banido uso de `Request.Host` e `localhost`.
  - `POR-03` (Alto): Expiração verificada em todos os endpoints do portal de serviços.
  - `POR-04` (Alto): IDOR de etapas bloqueado (`AtividadeServicoId` validado contra a cotação do token).
  - `POR-05` (Alto): Rate limiting (`portal-acesso` e `portal`) ativado em todos os endpoints de `PortalServicoController`.
  - `POR-08` (Médio): Proposta enviada bloqueada contra sobrescrita e `TenantId` gravado na auditoria.
  - `SEC-01` (Crítico): Impressão de serviços/ordens exige autenticação e respeita filtro de tenant.
- **Recomendações arquiteturais adicionais registradas:**
  - `POR-02`: O fluxo de serviços gera `CodigoHash` (6 dígitos), mas o portal de serviços opera em 1 etapa via token de 256 bits; caso deseje exigir o PIN de 6 dígitos também em serviços (como no portal de produtos), é necessário habilitar a tela de desafio de código.
  - `POR-06`: Avaliar no futuro armazenamento apenas de hash SHA-256 do token no banco (requer migração em duas fases).

---

## 8. Situação do Deploy Railway (Hank Pym)

- **API Railway (`https://nexo-api-production-af6c3e51.up.railway.app`):** Online, TLS/HTTPS válido, `/health` retornando `200 OK`.
- **Arquitetura:** O serviço atual no Railway hospeda **somente a API .NET** (não serve o frontend React).
- **CORS:** O preflight `OPTIONS` para `https://app.nexoscompras.com.br` retornou `204` sem cabeçalho `Access-Control-Allow-Origin` — indica que a variável `CORS_ALLOWED_ORIGINS` no Railway precisa incluir o domínio HTTPS real onde o frontend está hospedado.
- **Deploy das correções:** **NÃO REALIZADO** (bloqueado pelas regras da missão até que os testes T1–T5 rodem com PostgreSQL e haja aprovação humana).

---

## 9. Pendências Restantes para Desbloqueio e Publicação

1. **Subir o PostgreSQL de homologação em `127.0.0.1:5433`** (ou informar a string de conexão de homologação) para que o QA execute a bateria T1–T5 (`dotnet test` + validação em janela anônima).
2. **Definir variáveis de ambiente no Railway antes do deploy:**
   - `Portal__BaseUrl` = URL pública HTTPS onde o frontend (SPA) está hospedado (ex.: `https://app.nexoscompras.com.br` ou o domínio Railway do frontend).
   - `CORS_ALLOWED_ORIGINS` = mesma origem HTTPS do frontend.
3. **Aplicar a migration não destrutiva no banco:** executar [`MIGRATION_ACESSO_FORNECEDOR_SERVICO_TOKEN_UNIQUE.sql`](file:///C:/Users/sergi/OneDrive/Desktop/pedido_compras/DOCUMENTACAO/MIGRATION_ACESSO_FORNECEDOR_SERVICO_TOKEN_UNIQUE.sql).
4. **Autorizar o deploy** após aprovação dos testes de homologação.
