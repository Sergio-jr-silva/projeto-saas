# NEXO COMPRAS — RELATÓRIO DE DEVOPS, INFRAESTRUTURA E DEPLOY SEGURO

| Campo | Valor |
|---|---|
| **Tarefa** | NEXO-DEVOPS — Auditoria de Infraestrutura, Separação de Ambientes (Dev/Homolog/Prod), Proteção do SINc e Proposta de Domínio da Landing Page |
| **Responsável** | Hank Pym (DevOps / Infrastructure Engineer) |
| **Revisor** | Nick Fury (CTO / Coordenador Geral) |
| **Prioridade** | P0 |
| **Data** | 28/11/2026 |
| **Status** | ENTREGUE — EM REVISÃO |
| **Fontes Inspecionadas** | `DOCUMENTACAO/MISSAO_12_AGENTES_NEXO_COMPRAS.md`, `DEPLOY_RAILWAY.md`, `docker-compose.yml`, `railway.json`, `NEXO-COMPRAS/backend/Dockerfile`, `NEXO-COMPRAS/frontend/Dockerfile`, `NEXO-COMPRAS/frontend/nginx.conf`, `NEXO-COMPRAS/backend/Controllers/AgentController.cs`, `NEXO-COMPRAS/agent-desktop/appsettings.json`, `DOCUMENTACAO/SAAS_RAILWAY_PRECIFICACAO_MULTITENANT.md` |

> [!IMPORTANT]
> **Conformidade com a Regra 7 e Item 15 da Missão:** Este relatório estabelece as diretrizes obrigatórias de deploy seguro, contingência e infraestrutura. Nenhum código de produção foi alterado, nenhum deploy foi disparado, nenhuma alteração de DNS foi realizada e o banco de dados PostgreSQL permanece 100% intocado. Toda e qualquer publicação futura depende da aprovação formal dos testes de QA e autorização do CTO e do operador humano.

---

# 1. SUMÁRIO EXECUTIVO & DIAGNÓSTICO DA INFRAESTRUTURA

O ecossistema **Nexo Compras** é composto por uma arquitetura SaaS híbrida, distribuída entre a nuvem pública (Railway / Docker) e estações locais de clientes (agente SINc sincronizando com bancos Firebird e PostgreSQL dos ERPs).

```
                                      [ ESTAÇÕES CLIENTES ]
                                 +------------------------------+
                                 |  SINc (Agente Desktop Win)   |
                                 |  Firebird 2.5 / Postgres ERP |
                                 +------------------------------+
                                                |
                                                | HTTPS / api/agent/v1/*
                                                | Header: X-Agent-Key
                                                v
+-----------------------+        +------------------------------+        +------------------------------+
|   CLIENTES WEB / SPA  | -----> |    NEXO-FRONTEND (Nginx)     | -----> |     NEXO-BACKEND (API .NET)  |
|  (Comprador / Fornec) | HTTPS  |   React 19 + Vite + Tailwind | REST   |    ASP.NET Core 9 (Linux)    |
+-----------------------+        +------------------------------+        +------------------------------+
                                                                                        |
                                                                                        | Npgsql (Pool / SSL)
                                                                                        v
                                                                         +------------------------------+
                                                                         |   POSTGRESQL 16 GERENCIADO   |
                                                                         | Multi-Tenant / Schema nexo   |
                                                                         +------------------------------+
```

### Diagnóstico Técnico por Camada

1. **Camada de Dados (PostgreSQL 16):**
   - **Local:** Container `nexo-postgres` com volume nomeado persistente `nexo_postgres_data`.
   - **Produção (Railway):** Plugin de PostgreSQL 16 provisionado com storage persistente gerenciado.
   - **Risco Identificado:** A inicialização do backend em `DbInitializer.InitializeAsync` invoca `context.Database.EnsureCreatedAsync()`. Embora idempotente para criação inicial, migrações incrementais futuras ou scripts manuais descontrolados possuem potencial de corromper chaves estrangeiras ou apagar registros de clientes caso executados sem backup prévio obrigatório.
2. **Camada de Backend (ASP.NET Core 9 Web API):**
   - **Container:** Dockerfile multi-stage (`mcr.microsoft.com/dotnet/sdk:9.0-alpine` para compilação e `mcr.microsoft.com/dotnet/aspnet:9.0-alpine` para runtime enxuto).
   - **Segurança Operacional:** Execução sob usuário não-root `app` (UID 1654), variáveis de ambiente configuráveis dinamicamente (`PORT`, `DATABASE_URL`, `Jwt__Secret`, `CORS_ALLOWED_ORIGINS`).
   - **Monitoramento:** Endpoint de health check ativo em `/health` respondendo `{"status":"healthy",...}` com timeout de 5 segundos.
3. **Camada de Frontend (React 19 / Vite / Nginx Alpine):**
   - **Container:** Multi-stage build com Node.js 22 e entrega estática via Nginx 1.27 Alpine.
   - **Configuração de Runtime:** Arquivo `docker-entrypoint.sh` injeta a variável `VITE_API_URL` diretamente em `/usr/share/nginx/html/config.js` antes de inicializar o Nginx, permitindo alterar a URL da API em tempo de execução sem necessitar recompilar a aplicação.
   - **Performance e Segurança:** Headers de segurança configurados (`nosniff`, `SAMEORIGIN`, `strict-origin-when-cross-origin`), Gzip habilitado e cache imutável de 1 ano para bundles com hash em `/assets/`.
4. **Camada de Integração Local (SINc - Nexo Agent):**
   - **Arquitetura:** Aplicação desktop Windows (.NET 9) rodando como serviço/systray na infraestrutura local do cliente, lendo Firebird 2.5 e comunicando-se via REST com a API na nuvem.
   - **Autenticação:** Header HTTP `X-Agent-Key` validado contra a tabela `Agentes` e associado estritamente à `FilialId` e `TenantId`.

---

# 2. CHECKLIST OBRIGATÓRIO DE BACKUP PRÉ-DEPLOY E VERIFICAÇÃO DE AMBIENTE

Em estrito cumprimento ao **Item 15 da Missão** (*"Não apagar dados de clientes. Não realizar reset do PostgreSQL. Não executar migrations destrutivas. Fazer backup e verificar o ambiente antes de qualquer alteração de banco"*), fica instituído o protocolo mandatório de Deploy Seguro.

### 2.1. Matriz Pré-Deploy (Portão de Verificação Zero-Loss)

Nenhum deploy pode ser autorizado por Hank Pym sem que todas as etapas abaixo estejam rubricadas e comprovadas:

| Passo | Ação | Ferramenta / Comando | Critério de Sucesso | Responsável |
|---|---|---|---|---|
| **1** | Congelamento de Migrações | Revisão de PR | Nenhuma instrução `DROP TABLE`, `DROP COLUMN` ou `ALTER TABLE ... DROP` detectada | Spock / Tony |
| **2** | Backup Lógico Pré-Deploy | `pg_dump` binário | Arquivo `.dump` gerado sem erros, tamanho > 0 bytes e checksum SHA-256 gerado | Hank Pym |
| **3** | Teste de Restauração em Sandbox | `pg_restore --list` | Validação de TOC (Table of Contents) íntegra sem dependências circulares | Hank Pym |
| **4** | Backup de Storage de Anexos | Snapshot de Volume | Cópia incremental da pasta `/app/storage` (PDFs, comprovantes, notas) | Hank Pym |
| **5** | Validação de Homologação | QA Regression | Bateria de testes de regressão executada com 100% de aprovação no ambiente Staging | Temperance / Heisenberg |
| **6** | Autorização Formal | Registro no Quadro | Sinal verde formal do CTO (Nick Fury) e confirmação do operador humano | Nick Fury |

---

### 2.2. Script Automatizado de Backup do PostgreSQL (Railway / Produção)

Para execução pré-deploy no ambiente operacional (PowerShell / Linux Bash):

```bash
#!/usr/bin/env bash
# ==============================================================================
# NEXO COMPRAS — SCRIPT DE BACKUP MANDATÓRIO PRÉ-DEPLOY (POSTGRESQL 16)
# ==============================================================================
set -euo pipefail

DATA_HORA=$(date +'%Y%m%d_%H%M%S')
BACKUP_DIR="./backups"
ARQUIVO_BACKUP="${BACKUP_DIR}/nexo_prod_backup_${DATA_HORA}.dump"
ARQUIVO_CHECKSUM="${ARQUIVO_BACKUP}.sha256"

mkdir -p "${BACKUP_DIR}"

echo "[INFO] Iniciando backup do PostgreSQL de produção: ${DATA_HORA}..."

# Executa pg_dump em formato customizado (-F c) com compressão e blobs inclusos
pg_dump \
  --host="${PGHOST:-postgres.railway.internal}" \
  --port="${PGPORT:-5432}" \
  --username="${PGUSER:-postgres}" \
  --dbname="${PGDATABASE:-railway}" \
  --format=custom \
  --blobs \
  --verbose \
  --file="${ARQUIVO_BACKUP}"

echo "[INFO] Verificando integridade estrutural do arquivo de backup..."
pg_restore --list "${ARQUIVO_BACKUP}" > /dev/null

echo "[INFO] Gerando checksum SHA-256..."
sha256sum "${ARQUIVO_BACKUP}" > "${ARQUIVO_CHECKSUM}"

echo "[SUCESSO] Backup concluído e validado com sucesso:"
echo "          Arquivo:  ${ARQUIVO_BACKUP}"
echo "          Checksum: $(cat "${ARQUIVO_CHECKSUM}")"
```

---

### 2.3. Checklist de Verificação de Integridade Pós-Deploy

Imediatamente após a conclusão do deploy do container, Hank Pym executa a verificação pós-instalação:

1. **Healthcheck Ativo da API:**
   ```bash
   curl -s -f -m 10 https://api.nexocompras.com.br/health | grep '"status":"healthy"'
   ```
2. **Auditoria de Tabelas Críticas (Zero Reset Check):**
   Executar consulta de contagem nas entidades principais para assegurar que nenhum registro foi expurgado:
   ```sql
   SELECT 'Tenants' as entidade, count(*) FROM "Tenants"
   UNION ALL
   SELECT 'Usuarios', count(*) FROM "Usuarios"
   UNION ALL
   SELECT 'Filiais', count(*) FROM "Filiais"
   UNION ALL
   SELECT 'Agentes', count(*) FROM "Agentes"
   UNION ALL
   SELECT 'Cotacoes', count(*) FROM "Cotacoes"
   UNION ALL
   SELECT 'Pedidos', count(*) FROM "Pedidos";
   ```
   *Critério de aprovação:* As contagens devem ser estritamente iguais ou superiores às registradas no snapshot pré-deploy.
3. **Plano de Rollback Imediato:**
   Caso a nova versão da API falhe no healthcheck por mais de 3 ciclos ou ocorra erro 500 no carregamento inicial:
   - Acionar o rollback automático do Railway para o deployment anterior via CLI (`railway rollback`) ou pelo painel web.
   - Em caso de inconsistência de dados, restaurar o dump executado no passo 2.2:
     ```bash
     pg_restore --clean --if-exists -h $PGHOST -U $PGUSER -d $PGDATABASE -v nexo_prod_backup_<TIMESTAMP>.dump
     ```
   - **RTO (Recovery Time Objective):** Menor que 5 minutos.
   - **RPO (Recovery Point Objective):** Zero perda (ponto exato do backup pré-deploy).

---

# 3. PROTEÇÃO INTEGRAL DO AGENTE LOCAL (SINc)

O **SINc** (Sincronizador Inteligente Nexo Compras) é a espinha dorsal de conectividade dos clientes. Ele opera diretamente nos servidores e caixas das empresas parceiras, lendo estoques e produtos em bancos Firebird 2.5 legados e integrando ao SaaS em nuvem.

### 3.1. Por que o SINc é Altamente Sensível a Deploys?

A inspeção detalhada de `NEXO-COMPRAS/backend/Controllers/AgentController.cs` e `NEXO-COMPRAS/agent-desktop/appsettings.json` revelou os seguintes pontos críticos:

1. **Dependência de Chave Persistente (`X-Agent-Key`):**
   - Durante a ativação da filial (`POST /api/agent/v1/activate`), o backend gera uma `AgentKey` única salva na tabela `Agentes` e armazenada no cliente em `appsettings.json`.
   - **Perigo Fatal:** Se o banco de produção for resetado ou se a tabela `Agentes` sofrer limpeza de dados, todas as chaves ativas tornam-se inválidas (`401 Unauthorized`). O agente local para de sincronizar e cada cliente precisará de intervenção presencial/suporte para reativar o token.
2. **Contrato de API Estável (`/api/agent/v1/*`):**
   - O SINc consome payloads estritos para:
     - `POST /api/agent/v1/heartbeat` (Telemetria a cada 60s);
     - `POST /api/agent/v1/sync/produtos` (Lote de catálogo);
     - `POST /api/agent/v1/sync/estoque` (Lote diferencial a cada 5 min);
     - `POST /api/agent/v1/sync/fornecedores` (Lote de fornecedores ERP).
3. **Resiliência a Quedas Temporárias:**
   - Durante os poucos segundos em que a API do Railway é atualizada, o SINc implementa retentativa com backoff exponencial. Deploys do tipo *Rolling Update* (zero-downtime) evitam que o agente entre em estado de falha ou gere alarmes falsos de desconexão.

### 3.2. Regras de Proteção de DevOps para o SINc

- [x] **Regra 1 — Preservação Absoluta das Tabelas de Agente:** As tabelas `Agentes`, `Filiais` e `Tenants` são marcadas como **IMUTÁVEIS ESTRUTURALMENTE** em deploys operacionais. Nenhuma migration pode truncar, recriar ou alterar os tipos das colunas `Id`, `TenantId`, `FilialId`, `KeyHash` e `Token`.
- [x] **Regra 2 — Congelamento do Contrato v1 (API Contract Freezing):** A rota `/api/agent/v1` é declarada estável e com retrocompatibilidade garantida. Qualquer modificação substancial deve ser adicionada como endpoint opcional ou versionada em `/api/agent/v2`.
- [x] **Regra 3 — Zero-Downtime Deployment no Railway:** Configurar a política de deploy do Railway com *Graceful Shutdown* (`STOPSIGNAL SIGTERM` com timeout de 30 segundos) no container ASP.NET Core, permitindo que requisições de sincronização de lote em andamento sejam concluídas antes do encerramento do container antigo.
- [x] **Regra 4 — Monitoramento de Heartbeats Pós-Deploy:** Implementar rotina de vigilância pós-deploy que audita se o endpoint `/api/agent/v1/heartbeat` continua recebendo pings válidos dos agentes locais ativos no prazo de 3 minutos.

---

# 4. ESTRATÉGIA DE SEPARAÇÃO DE AMBIENTES (DEV / HOMOLOG / PROD)

Para garantir que o ambiente de produção permaneça 100% estável e que o QA possa validar as correções sem riscos a clientes reais, a infraestrutura é segregada em 3 ambientes independentes:

| Característica | 1. Desenvolvimento (Dev / Local) | 2. Homologação (Staging / QA) | 3. Produção (Prod / Live) |
|---|---|---|---|
| **Finalidade** | Desenvolvimento de código, prototipação rápida e testes unitários | Validação de QA (Heisenberg/Temperance), testes de integração e homologação | Atendimento aos clientes pagantes reais, dados de negócio |
| **Infraestrutura** | Docker Compose local na máquina do desenvolvedor | Projeto Railway isolado (`nexo-staging`) | Projeto Railway oficial (`nexo-production`) |
| **Branch Git** | Branches de feature (`feature/*`, `fix/*`) | Branch `staging` ou `develop` | Branch `main` (protegida com PR obrigatório) |
| **Banco de Dados** | PostgreSQL 16 containerizado local (`nexo-postgres`) | PostgreSQL 16 gerenciado no Railway (banco de teste) | PostgreSQL 16 gerenciado dedicado com backups e SSL |
| **Dados do Banco** | Seed sintético local e banco Firebird de teste (`BM.FDB`) | Dados anonimizados ou cenários controlados de teste | Dados reais e confidenciais de empresas e fornecedores |
| **Domínio Frontend** | `http://localhost:5173` | `https://staging-app.nexocompras.com.br` | `https://app.nexocompras.com.br` |
| **Domínio Backend** | `http://localhost:5000` | `https://staging-api.nexocompras.com.br` | `https://api.nexocompras.com.br` |
| **Políticas de CORS** | Permissivo (`localhost:5173`, `127.0.0.1:5173`) | Restrito aos domínios de staging | Estritamente restrito a `https://app.nexocompras.com.br` |
| **Segredos (JWT/Keys)** | Chave estática padrão de desenvolvimento | Segredo próprio gerado aleatoriamente para QA | Chave criptográfica de alta entropia (64 bytes randômicos) |
| **Permissão de Deploy** | Livre para o desenvolvedor local | Automático ao fazer push na branch `staging` | **Bloqueado:** Requer aprovação explícita do CTO e QA |

---

# 5. PROPOSTA DE DOMÍNIO E HOSPEDAGEM DA LANDING PAGE COMERCIAL

Em consonância com a **Parte 5 — Item 12 da Missão** (*"A landing page comercial deve ser um projeto independente do código principal do Nexo Compras. Não alterar a aplicação operacional para implementar a página de marketing... Configuração de domínio ou subdomínio proposta, sem alterar DNS ou publicar sem autorização"*):

### 5.1. Comparativo de Provedores de Hospedagem (Landing Page Independente)

A Landing Page comercial desenvolvida por Shuri e Edna Moda consiste em uma SPA estática de alta performance focada em conversão e captação de leads.

| Provedor | Modelo | Vantagens | Custos | Recomendação DevOps |
|---|---|---|---|---|
| **Cloudflare Pages / Vercel** | Edge Network Estático | Global CDN, carregamento ultrarrápido (< 500ms), SSL automático, isolamento total da infraestrutura de backend, proteção DDoS de ponta | Gratuito no tier inicial | **RECOMENDADA (Melhor Custo/Benefício)** |
| **Railway Static Service** | Container / Nginx no Railway | Centralização no mesmo painel do SaaS, facilidade de faturamento unificado | Incluso no plano de compute do Railway | Opção Secundária Viável |
| **Subdiretório no Nginx do SaaS** | Rota `/lp` no mesmo Nginx | Não exige novo domínio | Zero custo | **NÃO RECOMENDADA:** Viola a regra de isolamento da aplicação operacional |

---

### 5.2. Proposta de Arquitetura de Domínios e Subdomínios

Para separar com clareza o funil de aquisição de novos clientes (Marketing) e a área de trabalho dos clientes já cadastrados (SaaS Logado), propõem-se duas abordagens:

#### Opção A — Subdomínio Dedicado para Captação (Altamente Recomendada para a Fase Atual)
- **Landing Page Comercial:** `https://lp.nexoscompras.com.br` (ou `https://conheca.nexoscompras.com.br`)
- **Aplicação SaaS (Painel Logado):** `https://app.nexoscompras.com.br` (ou domínio raiz `https://nexoscompras.com.br`)
- **API Backend:** `https://api.nexoscompras.com.br`
- **Vantagens Técnicas:**
  - Zero risco de colisão de cookies de autenticação ou roteamento React Router.
  - O time de marketing pode alterar copies, vídeos e componentes de captação a qualquer hora sem necessidade de aprovação da esteira do SaaS principal.
  - Implementação imediata via simples apontamento CNAME independente.

#### Opção B — Domínio Raiz Comercial com Aplicação no Subdomínio
- **Landing Page Comercial:** `https://nexoscompras.com.br` e `https://www.nexoscompras.com.br`
- **Aplicação SaaS (Painel Logado):** `https://app.nexoscompras.com.br`
- **API Backend:** `https://api.nexoscompras.com.br`
- **Vantagens Técnicas:**
  - Padrão consolidado de mercado em SaaS corporativos (ex.: Slack, Asana, Conta Azul, RD Station).
  - O domínio institucional principal atua como vitrine de conversão; o botão "Entrar" no topo da página redireciona o cliente para `app.nexoscompras.com.br`.

---

### 5.3. Mapeamento Técnico de Registros DNS Propostos (Tabela Pronta para Aprovação)

> [!WARNING]
> **Aviso de Não-Interferência:** Os registros listados abaixo representam o **plano técnico proposto**. Nenhum apontamento DNS foi criado ou modificado na zona do domínio `nexoscompras.com.br`.

| Tipo | Nome (Host) | Destino / Conteúdo Sugerido | TTL | Proxy / SSL | Finalidade |
|---|---|---|---|---|---|
| **CNAME** | `lp` | `<projeto-pages>.cloudflare.com` *(ou alias Vercel/Railway)* | Auto | Habilitado (Cloudflare) | Landing Page comercial independente |
| **CNAME** | `conheca` | `lp.nexoscompras.com.br` | Auto | Habilitado | Alias amigável para campanhas de marketing e Instagram |
| **CNAME** | `app` | `<nexo-frontend>.up.railway.app` | Auto | Habilitado | Painel Web da aplicação SaaS principal |
| **CNAME** | `api` | `<nexo-backend>.up.railway.app` | Auto | Habilitado | Backend API REST e endpoints do SINc |

---

# 6. MATRIZ DE RISCOS DEVOPS & PLANOS DE CONTINGÊNCIA

| Risco Identificado | Severidade | Ação Preventiva (DevOps) | Gatilho de Alarme | Ação de Contingência Imediata | RTO / RPO |
|---|---|---|---|---|---|
| **Falha de Migração no Banco** | Crítica | Script de verificação de idempotência e backup prévio obrigatório | Erro 500 no startup do container | Rollback do Railway + Restauração do dump de backup | RTO: 5 min<br>RPO: 0 |
| **Invalidação de Chaves do SINc** | Crítica | Bloqueio de qualquer comando DDL destrutivo em `Agentes`/`Filiais` | Queda abrupta no volume de pings `/heartbeat` | Restauração da tabela `Agentes` a partir do dump pré-deploy | RTO: 10 min<br>RPO: 0 |
| **Esgotamento de Pool de Conexões** | Alta | Ajuste de pooling no Npgsql (`MaxPoolSize=100`, pooling ativado) | Conexões ativas no Postgres > 85% do limite | Reinício de containers do backend e liberação de conexões ociosas | RTO: 2 min<br>RPO: N/A |
| **CORS Incorreto pós-deploy** | Média | Verificação da variável `CORS_ALLOWED_ORIGINS` antes de liberar o tráfego | Erros de preflight `OPTIONS` no console do navegador | Atualização da variável de ambiente no Railway e restart sem rebuild | RTO: 1 min<br>RPO: N/A |
| **Desalinhamento da URL da API** | Média | Injeção dinâmica via `config.js` (`docker-entrypoint.sh`) | Frontend tentando bater em `localhost` em produção | Alterar `VITE_API_URL` no painel do Railway e reiniciar o frontend | RTO: 1 min<br>RPO: N/A |

---

# 7. TESTES E VERIFICAÇÕES EXECUTADAS NESTA AUDITORIA

1. **Auditoria de Dockerfiles:**
   - Inspecionados `NEXO-COMPRAS/backend/Dockerfile` e `NEXO-COMPRAS/frontend/Dockerfile`. Ambos utilizam compilação multi-stage com imagens Alpine mínimas e seguras.
   - O backend compila sob o SDK .NET 9 e executa sob o runtime seguro como usuário `app` não-root.
   - O frontend utiliza Node.js 22 para gerar o bundle estático do Vite e serve os arquivos via Nginx 1.27 Alpine.
2. **Auditoria de Roteamento Nginx:**
   - O arquivo `NEXO-COMPRAS/frontend/nginx.conf` possui configuração correta para Single Page Applications (`try_files $uri $uri/ /index.html;`), com cabeçalhos anti-clickjacking (`SAMEORIGIN`) e cache desabilitado para `config.js` e `index.html`.
3. **Auditoria de Comunicação do Agente Local (SINc):**
   - Confirmado que o arquivo de configuração `NEXO-COMPRAS/agent-desktop/appsettings.json` aponta para `https://nexoscompras.com.br` e autentica via `X-Agent-Key`. A integridade deste endpoint foi preservada.
4. **Verificação de Isolamento:**
   - Nenhum arquivo fora do diretório de documentação foi alterado.
   - Nenhuma conexão externa de deploy ou alteração de DNS foi disparada.

---

# 8. PENDÊNCIAS, RECOMENDAÇÕES E PRÓXIMOS PASSOS

Para dar seguimento seguro ao plano de implantação sob a coordenação do CTO Nick Fury:

1. **Aprovação do Plano de Backup:** Submeter o procedimento e script de backup deste relatório para validação formal de Spock (Database) e Nick Fury (CTO).
2. **Criação do Ambiente Staging:** Assim que autorizado pelo operador humano, configurar o segundo ambiente de serviço no Railway vinculado à branch `staging` para uso exclusivo de QA.
3. **Decisão sobre a Landing Page:** O CTO e o operador humano devem escolher formalmente entre a **Opção A** (`lp.nexoscompras.com.br`) e a **Opção B** (`nexoscompras.com.br` com SaaS em `app.nexoscompras.com.br`).
4. **Deploy de Correções Técnicas:** As correções desenvolvidas pelos especialistas (Tony, Shuri, Spock) deverão transitar primeiramente pelo ambiente de Homologação antes de qualquer agendamento de janela de deploy em Produção.
