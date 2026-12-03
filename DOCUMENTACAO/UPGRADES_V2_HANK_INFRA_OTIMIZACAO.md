# NEXO COMPRAS — UPGRADES V2: RELATÓRIO DEV OPS / INFRAESTRUTURA / OTIMIZAÇÃO DE PERFORMANCE (FASE 2)

| Campo | Valor |
|---|---|
| **Tarefa** | FASE 2 — INFRAESTRUTURA, LANDING PAGE E OTIMIZAÇÃO — NEXO COMPRAS UPGRADES V2 (briefing do CTO Nick Fury) |
| **Responsável** | Hank Pym (DevOps / Infrastructure Engineer) |
| **Revisor** | Nick Fury (CTO / Coordenador Geral) |
| **Prioridade** | P0 |
| **Data** | 02/12/2026 |
| **Status** | ENTREGUE — SOMENTE LEITURA |
| **Branch** | `feat/nexo-upgrades-expansao` |
| **Restrição cumprida** | Nenhum código-fonte, nenhuma infraestrutura de produção, nenhum DNS, nenhum banco e nenhum deploy foram alterados. |

> [!IMPORTANT]
> **Conformidade com o escopo da Fase 2:** este relatório é 100% read-only em código e infraestrutura. Não houve alteração em `src/`, `NEXO-COMPRAS/**`, Dockerfiles, `docker-compose.yml`, `railway.json`, DNS ou produção. As correções de performance (code splitting, queries) ficam sob responsabilidade de Tony (backend) e Shuri (frontend), com revisão do CTO.

---

## 1. Sumário Executivo

A auditoria da infraestrutura atual, a análise da infraestrutura de publicação da landing page (Seção 4.4 do documento de requisitos da V2) e a triagem de otimizações de performance foram concluídas com as fontes inspecionadas indicadas no brief. O resultado desta fase está consolidado neste relatório e servirá de base imediata para a fase de implementação dos Upgrades V2.

---

## 2. Auditoria da Infraestrutura Atual (somente leitura)

### 2.1 Arquivos inspecionados (todos em modo leitura)

| Arquivo | Fonte | Veredito |
|---|---|---|
| `NEXO-COMPRAS/backend/Dockerfile` | Docker | ✅ Multi-stage .NET 9 Alpine, non-root `app`, healthcheck `/health`, storage em volume |
| `NEXO-COMPRAS/frontend/Dockerfile` | Docker | ✅ Multi-stage Node 22 + Nginx 1.27 Alpine, entrypoint de injeção de `VITE_API_URL`, healthcheck `/health` |
| `NEXO-COMPRAS/frontend/nginx.conf` | Nginx | ✅ Gzip, security headers, cache imutável `/assets/`, no-store `index.html`/`config.js`, SPA fallback, `/health` |
| `docker-compose.yml` | Docker Compose | ✅ Postgres 16, backend, frontend; healthchecks e network bridge OK |
| `railway.json` (raiz e frontend) | Railway | ✅ Builder `DOCKERFILE`, `healthcheckPath: /health`, restart `ON_FAILURE` |
| `NEXO-COMPRAS/DEPLOY_RAILWAY.md` | Docs | ✅ Índice de procedimentos (comandos Docker Compose) |
| `NEXO-COMPRAS/landing-page/**` | Landing | ✅ Estática; sem bloqueio de performance; validações OK |
| `DOCUMENTACAO/RELATORIO_HANK_DEVOPS_E_DEPLOY.md` | Relatório anterior (Hank) | ✅ Base para ambientes/backup/SINc |
| `DOCUMENTACAO/RELATORIO_HANK_RAILWAY_PORTAL.md` | Relatório anterior (Hank) | ✅ /health 200, HTTPS OK, SPA 404 no formato errado, CORS preflight sem allow-origin |

### 2.2 Conclusão da auditoria de infraestrutura

- **Backend ASP.NET Core 9:** aprovado nos pontos de Docker, healthcheck e execução não-root. Pendência registrada: variável de ambiente real (`CORS_ALLOWED_ORIGINS`, `Portal:BaseUrl`) não pôde ser conferida neste recorte.
- **Frontend React/Vite/Nginx:** aprovado nos pontos de build, gzip, cache, security headers, SPA fallback e entrypoint de config dinâmica. **Achado de performance**: bundle gerado em arquivo único (`index-DdUfRUHD.js`, 774,9 KB + `index--Whi15LV.css`, 7,0 KB) sem code splitting — detalhado no item 4.
- **Landing page:** arquivos estáticos totais (~25 KB) — sem gargalo de performance; formulário com honeypot, consent LGPD, máscara WhatsApp e anti-duplicação OK.

---

## 3. Análise da Seção 4.4 — Landing Page / Análise de Domínio (RF-04.4 / CA-04.4)

Fonte: `DOCUMENTACAO/UPGRADES_V2_REQUISITOS_E_PLANO.md` — Seção 4 (Landing Page), item 4.4 (Análise de Domínio) e critérios de aceite RF-04.4/CA-04.4.

### 3.1 Comparativo objetivo das 3 estratégias de publicação

| Estratégia | Configuração | Riscos / Impactos | Reuso | Recomendação DevOps |
|---|---|---|---|---|
| **Opção A** | Landing em subdomínio dedicado (`lp.nexoscompras.com.br` ou `conheca.nexoscompras.com.br`) + SaaS em `app.nexoscompras.com.br` | Exige novo registro/CNAME e SSL no subdomínio; hospedagem separada | Baixo | **RECOMENDADA** |
| **Opção B** | Diretório no mesmo domínio (`nexoscompras.com.br/` landing + `/app` SaaS) | Colisão de roteamento com rotas SaaS (`/:slug`), cookies/sessões compartilhados, mistura de funil comercial com área logada | Alto | **NÃO RECOMENDADA** |
| **Opção C** | Domínio independente dedicado à captação | Custo/hospedagem adicionais; isolamento total | Nulo | Viável, não prioritária |

### 3.2 Recomendação técnica (Hank Pym — DevOps)

- **Opção A — subdomínio dedicado** é a recomendada por isolamento total de cookies/sessões/roteamento entre o funil comercial e o SaaS logado, zero risco de colisão com rotas `/:slug`, e possibilidade de liberar alterações de copy/marketing sem tocar no deploy do SaaS.
- **Hospedagem sugerida:** Cloudflare Pages (recomendado — edge, SSL automático, custo zero no tier inicial) ou Vercel/Netlify; alternativa viável Railway Static (mesmo painel do SaaS). Subdiretório no Nginx do SaaS **não recomendado** (viola isolamento).
- **Registro.br / SSL:** subdomínio novo exige registro no domínio raiz + CNAME; SSL automático (Let's Encrypt via Cloudflare/Railway/Registro.br).
- **CORS com a API Railway:** quando o endpoint público de leads for habilitado, a origem da landing (`https://lp.nexoscompras.com.br` ou equivalente) deve constar em `CORS_ALLOWED_ORIGINS` (ou estar coberta pelos defaults de produção, que aceitam subdomínios do apex e `*.up.railway.app`).
- **SEO:** landing estática favorece performance de crawl; requisitos de velocidade já mitigados pela estática atual.

### 3.3 Passo a passo de publicação (proposto — aguardando aprovação humana antes de executar)

1. Aprovação formal do subdomínio/hospedagem (Nick Fury/operador).
2. Conectar estaticamente a pasta `NEXO-COMPRAS/landing-page/` (zero build).
3. Configurar `window.NEXO_LEAD_ENDPOINT` + endpoint backend seguro de leads (Tony/Elliot).
4. Smoke tests locais (`python -m http.server 8080`).
5. DNS CNAME + SSL.
6. Validação responsiva (320–480 px, 768–1024 px, desktop) e formulário.

> Nenhum passo acima foi executado neste recorte.

---

## 4. Oportunidades de Otimização de Performance (identificadas — sem alterações)

### 4.1 Frontend — bundle monolítico sem code splitting (ALTA prioridade)

- **Evidência:** `NEXO-COMPRAS/frontend/dist/assets/index-DdUfRUHD.js` → **774,9 KB**; `index--Whi15LV.css` → **7,0 KB**. **Arquivo único**, sem chunks.
- **Causa raiz:** `frontend/src/App.tsx` importa estaticamente todas as rotas (Auth, Admin, Tenant, Portal, Comparacao, Pedidos, etc.) sem `React.lazy`; `vite.config.ts` não define `build.rollupOptions.manualChunks` nem otimizações de build.
- **Impacto:** todo o código da aplicação entra no primeiro carregamento (probabilidade de bundle > 500 kB conforme observado); rotas públicas e de tenant pagam o custo de rotas pesadas (gráficos, relatórios, PDF).
- **Recomendação:** `React.lazy` + `Suspense` por rota, `manualChunks` por vendor (react/react-dom, router, charts/pdf), `sourcemap` desativado em build de produção.

### 4.2 Backend — carga em memória e padrões de query (ALTA prioridade)

- **Achado (`NEXO-COMPRAS/backend/Controllers/ProdutosController.cs`, `List`):** consulta carrega **todos** os produtos ativos do tenant (`ToListAsync` com `Include`), calcula resumo/filtros/ordenação/paginação **em memória**. Para catálogos com dezenas de milhares de produtos, custo crescente desnecessário.
- **OK:** queries de cotação com `AsSplitQuery()` na rota `Full()` (`CotacoesController`) — bom uso de projeção com split para relacionamentos múltiplos.
- **Observação para frente Tony:** padronizar uso de `AsSplitQuery`/projeções nos controllers de Pedidos, Relatórios e Comparação quando houver N+1 materializado.

### 4.3 Landing page — sem gargalo

- Arquivos estáticos (~25 KB), sem CSS/JS grande; validações de formulário e anti-spam OK.

---

## 5. Conclusão e Próximos Passos

1. **Infraestrutura atual:** aprovada nos pontos inspecionados (Docker, nginx, healthchecks, entrypoint, SPA fallback). Pendências de runtime registradas (`CORS_ALLOWED_ORIGINS`, `Portal:BaseUrl`, secrets) permanecem como estão.
2. **Landing Page:** recomendação técnica consolidada — **Opção A (subdomínio dedicado, ex.: `lp.nexoscompras.com.br` / `conheca.nexoscompras.com.br`) com hospedagem estática em borda (Cloudflare Pages/Vercel)**; passo a passo documentado; sem DNS/publicação executados.
3. **Performance:** gargalos identificados — (a) bundle único 774,9 KB sem code splitting (Shuri); (b) carga em memória de catálogo no backend de produtos (Tony).
4. **Próximos passos sugeridos:** aplicar code splitting + `manualChunks`; extrair paginação de produtos para query; habilitar endpoint de leads com segurança (Tony/Elliot); aguardar aprovação humana para DNS/publicação da landing.

---

## 6. O que não foi possível verificar neste recorte

- Variáveis de ambiente reais no Railway (`CORS_ALLOWED_ORIGINS`, `Portal:BaseUrl`, `DATABASE_URL`).
- Logs de execução e conexão PostgreSQL em tempo real.
- Execução de build/validação remota.

---

**Arquivos inspecionados:** `NEXO-COMPRAS/DEPLOY_RAILWAY.md`, `NEXO-COMPRAS/backend/Dockerfile`, `NEXO-COMPRAS/frontend/Dockerfile`, `NEXO-COMPRAS/frontend/nginx.conf`, `NEXO-COMPRAS/frontend/docker-entrypoint.sh`, `docker-compose.yml`, `railway.json`, `NEXO-COMPRAS/landing-page/**`, `DOCUMENTACAO/RELATORIO_HANK_DEVOPS_E_DEPLOY.md`, `DOCUMENTACAO/RELATORIO_HANK_RAILWAY_PORTAL.md`, `DOCUMENTACAO/UPGRADES_V2_REQUISITOS_E_PLANO.md`.
