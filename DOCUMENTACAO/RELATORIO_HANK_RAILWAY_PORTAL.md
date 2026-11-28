# NEXO COMPRAS — RELATÓRIO DE AUDITORIA RAILWAY — PORTAL DO FORNECEDOR

**Tarefa:** NEXO-DEVOPS — Item 6 da `DOCUMENTACAO/MISSAO_CRITICA_TOKEN_PORTAL_FORNECEDOR.md` (auditoria da publicação atual no Railway)
**Responsável:** Hank Pym (DevOps / Infrastructure Engineer)
**Revisor:** Nick Fury (CTO / Coordenador Geral)
**Prioridade:** P0
**Data:** 28/11/2026
**Status:** done
**URL auditada:** `https://nexo-api-production-af6c3e51.up.railway.app`

> [!IMPORTANT]
> Auditoria read-only. Nenhum deploy foi executado, nenhum DNS foi alterado, nenhum banco foi acessado, nenhuma credencial real foi utilizada e nenhum envio a fornecedores foi feito.

---

## 1. Resumo executivo

A publicação do backend **Nexo Compras** no Railway (`nexo-api-production-af6c3e51.up.railway.app`) respondeu normalmente ao longo desta recarga de auditoria.

- **Operacional:** sim — healthcheck retornando `healthy` (versão `1.0.0`).
- **HTTPS:** OK — Railway/TLS respondendo sobre HTTPS com sucesso.
- **Achado central:** a API **não serve a SPA**. Ela é backend-only. O portal do fornecedor é consumido pelo frontend (React Router em `/portal-servico/:token`) que consome a API em `/api/portal-servico/{token}/validar|detalhes|proposta|recusar`.

## 2. Verificações realizadas (rede pública)

| Verificação | Resultado | Evidência |
|---|---|---|
| URL pública | ✅ Responde (`Server: railway-hikari`) | `GET /` → `200 {"status":"online",...}` |
| HTTPS | ✅ OK | TLS Railway válido; respostas `HTTP/1.1` 200/404/204 |
| Healthcheck (`/health`) | ✅ `200 OK` `{"status":"healthy",...,"version":"1.0.0"}` | `/api/health` idem; `/` → online |
| SPA no formato do exemplo (`GET /portal-servico/{token}`) | ❌ `404 Not Found` | Rota sem `/api` não existe |
| API portal validar (`GET /api/portal-servico/{token}/validar`) | ✅ `200 OK` `{"valido":true,...}` | Token de exemplo válido; cotação `SRV-2026-0001` |
| API portal detalhes (`GET /api/portal-servico/{token}/detalhes`) | ✅ `200 OK` | Detalhes completos (fornecedor, cotação, atividades, proposta) |

## 3. Causa raiz do link do fornecedor

Já documentada e priorizada pelo auditor de segurança (Elliot Alderson, relatório `RELATORIO_ELLIOT_SEGURANCA_PORTAL_TOKEN.md`):

- `ServicosController` montava a URL de acesso com `Request.Scheme + "://" + Request.Host`, resultando em `http://nexo-api-production-af6c3e51.up.railway.app/portal-servico/{token}` — HTTP e host da API, e não o domínio público HTTPS do frontend.
- Não é problema de DNS; é raiz de código (achado **POR-01**, crítico).
- Correção orientada: usar `Portal:BaseUrl` com HTTPS (padrão já aplicado em `PublicPortalBaseUrl()` e no contraste positivo de `CotacoesController.LinkFor`).

## 4. CORS

- Policy configurada em `backend/Program.cs` (origens via `CORS_ALLOWED_ORIGINS` ou defaults de produção).
- Preflight `OPTIONS` testado (origem `https://app.nexoscompras.com.br`) retornou **204 sem `Access-Control-Allow-Origin`** → requer confirmação da variável no Railway antes de reabrir o tráfego do frontend.

## 5. Não verificáveis neste recorte

- Variáveis de ambiente no Railway (`Portal:BaseUrl`, `CORS_ALLOWED_ORIGINS`, `DATABASE_URL`).
- Logs de execução (`railway logs`) — sem token neste recorte.
- Conexão PostgreSQL em tempo real.

## 6. DNS

- Nenhum registro alterado.
- Domínio padrão Railway em uso e respondendo com HTTPS.
- Para customização (`api.nexoscompras.com.br`, `app.nexoscompras.com.br`, `lp.nexoscompras.com.br`), manter o mapeamento proposto no relatório `RELATORIO_HANK_DEVOPS_E_DEPLOY.md`.

## 7. Pendências

1. Confirmar `Portal:BaseUrl` (HTTPS) no Railway.
2. Confirmar `CORS_ALLOWED_ORIGINS` com a origem HTTPS do frontend.
3. QA (Temperance Brennan) executar a bateria de testes T1–T5 antes de novo deploy.
4. Deploys seguem exigindo aprovação formal (CTO + operador humano).

**Próximo marco:** correções POR-01..POR-10 por Tony Stark/Shuri + validação QA, antes de qualquer publicação.
