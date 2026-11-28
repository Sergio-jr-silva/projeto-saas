# NEXO COMPRAS — RELATÓRIO DE PRODUTO, FLUXOS E CRITÉRIOS DE ACEITE

| Campo | Valor |
|---|---|
| **Tarefa** | NEXO-PM — Especificação Funcional das 4 Correções de Produção, Critérios de Aceite e Estrutura de Produto/Planos |
| **Responsável** | Hermione Granger (Product Manager) |
| **Revisor** | Nick Fury (CTO / Coordenador Geral) |
| **Prioridade** | P0 |
| **Data** | 28/11/2026 |
| **Status** | ENTREGUE — EM REVISÃO |
| **Fontes inspecionadas** | `DOCUMENTACAO/MISSAO_12_AGENTES_NEXO_COMPRAS.md`, `DOCUMENTACAO/SAAS_RAILWAY_PRECIFICACAO_MULTITENANT.md`, `NEXO-COMPRAS/frontend/src/App.tsx`, `layouts/AppLayout.tsx`, `pages/Tenant/CotacaoServicoDetalhe.tsx`, `pages/Tenant/Assinatura.tsx`, `pages/Tenant/Relatorios.tsx`, `backend/Controllers/ServicosController.cs` e `FiliaisController.cs` |

> [!NOTE]
> Este documento consolida o diagnóstico funcional, critérios de aceite verificáveis (**Dado / Quando / Então**) e diretrizes de produto para os **Itens 1, 2, 3, 4, 11 e 12** da Missão. Nenhum código de produção, preço vigente ou tabela de banco de dados foi modificado. Nenhuma métrica, cliente ou depoimento foi inventado.

---

# 1. SUMÁRIO EXECUTIVO DO DIAGNÓSTICO

A inspeção do código-fonte atual em `NEXO-COMPRAS/` confirmou a causa raiz funcional de cada um dos 4 problemas de produção:

| Item | Problema observado no código atual | Impacto no cliente / operação | Agentes executores |
|---|---|---|---|
| **1. Envio em `/servicos/:id`** | `CotacaoServicoDetalhe.tsx` dispara `POST /servicos/{id}/enviar` sem validar contatos dos fornecedores, usa `alert()` genérico em erro, exibe sucesso genérico sem resultado por fornecedor e só mostra o botão quando `status === 'Rascunho'`. Navegação interna também usa rotas sem prefixo `/:slug`. | Operador não sabe quem recebeu de fato nem quem falhou; risco de falso positivo de envio e ausência de reenvio/auditoria clara. | Tony, Shuri, Spock, Temperance |
| **2. Relatórios vs. Economias vs. Indicadores** | `App.tsx` (linhas 147–149 e 249–251) aponta `/relatorios`, `/economia` e `/analise-fornecedores` para o **mesmo componente** `<Relatorios />`. Rotas `/economias` e `/indicadores` não existem; `Relatorios.tsx` lê `location.pathname` apenas no estado inicial. | As opções de análise abrem a mesma tela; não há separação clara entre visão operacional, financeira (realizada vs. potencial) e KPIs/SLA. | Shuri, Tony, Hermione, Temperance |
| **3. Tela `/assinatura` (`/:slug/assinatura`)** | `Assinatura.tsx` (linhas 466–633) exibe a vitrine `"Planos Comerciais Disponíveis"` com seletor Mensal/Anual e botões `"Contratar via Pix"` / Cartão, e consome `GET /assinaturas/planos`. `AppLayout.tsx` (linha 217) rotula o menu como `"Assinatura e Planos"`. | Exposição indevida de vitrine comercial de planos dentro da área logada do cliente, gerando conflito com o modelo comercial gerenciado. | Hermione, Shuri, Tony |
| **4. Filiais e Unidades no painel do cliente** | `AppLayout.tsx` (linha 194) exibe `"Filiais e Unidades"` ao cliente; `App.tsx` (linhas 127 e 229) expõe `/filiais` e `/:slug/filiais`; `FiliaisController.cs` (linha 14) autoriza `[Authorize(Roles = "TenantAdmin,Buyer,PlatformAdmin")]` para `POST`, `PUT`, `DELETE` e gestão de tokens. | Usuários clientes conseguem acessar tela e endpoints administrativos de filiais, violando o modelo de governança exclusiva do Administrador Geral. | Tony, Shuri, Spock, Elliot |

---

# 2. ESPECIFICAÇÃO FUNCIONAL E CRITÉRIOS DE ACEITE — 4 CORREÇÕES DE PRODUÇÃO

## 2.1. Item 1 — Botão `"Enviar para fornecedor"` em `/servicos/:id`

### Diagnóstico funcional
- **Fluxo atual (`CotacaoServicoDetalhe.tsx`):** `handleEnviar()` chama `POST /api/servicos/{id}/enviar` com estado `enviando` booleano. Em sucesso, exibe mensagem fixa `"Cotação enviada com sucesso aos fornecedores!"` e recarrega o detalhe; em falha, chama `alert()`.
- **Lacunas funcionais:**
  1. Não valida previamente se a cotação está completa (título, atividades, prazo limite válido) e se todos os fornecedores convidados possuem canal de contato válido (e-mail/WhatsApp/telefone conforme mecanismo ativo).
  2. Não diferencia **sucesso total**, **sucesso parcial** (parte dos fornecedores recebeu, parte falhou) e **falha total**.
  3. Não exibe feedback por fornecedor com motivo de falha e horário do último envio.
  4. Depende apenas de `status === 'Rascunho'`, dificultando reenvio controlado para fornecedores que falharam sem duplicar envios para quem já recebeu.
  5. Links de retorno/comparação (`navigate('/servicos')`) devem respeitar o prefixo `/:slug` quando o usuário está em `/:slug/servicos/:id`.

### Requisitos funcionais (RF-01)
1. **Pré-validação antes do disparo:** verificar existência e integridade da cotação, presença de ao menos 1 fornecedor selecionado e validade dos dados de contato exigidos pela integração atual (sem criar integrações fictícias).
2. **Prevenção de duplo clique e estado de carregamento:** desabilitar o botão imediatamente no primeiro clique (`isSubmitting` + bloqueio idempotente no backend) e exibir indicador de carregamento até o retorno real da API.
3. **Confirmação baseada no resultado real:** o status de envio só pode mudar para enviado quando o backend confirmar o processamento real da integração existente.
4. **Feedback granular por fornecedor:** a resposta da API e a UI devem listar individualmente cada fornecedor com status (`Enviado` / `Falha` / `Sem contato válido`) e motivo específico em caso de erro.
5. **Histórico preservado:** registrar cada tentativa de envio (data/hora, usuário, fornecedores atingidos, resultado) sem apagar histórico anterior da cotação.
6. **Segurança em testes:** nenhum teste automatizado ou manual pode disparar mensagens reais para fornecedores sem autorização explícita (usar ambiente de homologação/mock do canal de entrega).

### Critérios de aceite (Dado / Quando / Então)

| ID | Cenário | Dado | Quando | Então |
|---|---|---|---|---|
| **CA-1.1** | Envio bem-sucedido | Uma cotação de serviço válida com fornecedores selecionados e contatos válidos em `/:slug/servicos/:id` | O comprador clicar em **"Enviar para fornecedor"** | O botão entra em carregamento (bloqueando novos cliques), a API executa a integração existente, retorna sucesso real por fornecedor, a UI exibe confirmação detalhada e o evento fica gravado no histórico da cotação. |
| **CA-1.2** | Prevenção de duplo clique | Uma solicitação de envio já em processamento | O usuário clicar repetidamente no botão **"Enviar para fornecedor"** | Nenhum segundo disparo é enviado ao backend ou aos fornecedores; o botão permanece desabilitado até o término da requisição. |
| **CA-1.3** | Validação de pré-condições | Uma cotação sem fornecedores selecionados ou com fornecedor sem contato válido | O usuário tentar acionar o envio | O sistema bloqueia o disparo inválido (ou sinaliza claramente quais fornecedores não possuem contato válido), exibindo mensagem específica em componente da interface (sem `alert()` nativo genérico). |
| **CA-1.4** | Falha parcial ou total na integração | A integração retornar falha para 1 ou mais fornecedores | O backend responder à requisição | A cotação **não** é marcada como enviada para quem falhou; a UI informa claramente quais fornecedores receberam e quais apresentaram erro com o respectivo motivo, preservando o histórico. |
| **CA-1.5** | Isolamento e segurança de testes | Execução de testes funcionais/regressão | A suíte de QA rodar sobre o endpoint de envio | Nenhuma mensagem real é disparada para fornecedores externos sem autorização e tentativas de envio para cotação de outro tenant retornam `403`/`404`. |

---

## 2.2. Item 2 — Separação entre Relatórios, Economias e Indicadores

### Diagnóstico funcional
- **Fluxo atual (`App.tsx` e `AppLayout.tsx`):**
  - Menu lateral (`ANÁLISE`) exibe `Relatórios` (`/relatorios`), `Economia e Indicadores` (`/economia`) e `Análise de Fornecedores` (`/analise-fornecedores`).
  - Todas as três rotas renderizam o mesmo componente `<Relatorios />`, que só lê `location.pathname` na montagem inicial (`useState`), mantendo o usuário na mesma tela ao navegar entre os itens.
- **Reestruturação de produto exigida:** separar explicitamente em **3 módulos independentes**, cada um com rota própria (suportando `/` e `/:slug/`), título, breadcrumb, filtros, endpoints/agregações dedicados e finalidade distinta, sempre restritos aos dados reais da empresa autenticada.

### Matriz de separação funcional e de escopo

| Dimensão | Relatórios (`/relatorios`) | Economias (`/economias`) | Indicadores (`/indicadores`) |
|---|---|---|---|
| **Finalidade** | **Operacional:** consulta, auditoria e exportação de documentos e operações do dia a dia. | **Financeira:** mensuração de ganho financeiro real nas negociações concluídas (com potencial separado). | **Desempenho e SLA:** eficiência do setor de compras, velocidade do processo e performance de fornecedores. |
| **Rota (Tenant)** | `/:slug/relatorios` (e `/relatorios`) | `/:slug/economias` (redirect legado de `/economia` → `/economias`) | `/:slug/indicadores` (redirect/acesso de `/analise-fornecedores` ajustado conforme navegação) |
| **Conteúdo obrigatório** | Compras realizadas; pedidos de compra; cotações abertas e concluídas; histórico de fornecedores; ordens de serviço; filtro por período/fornecedor; exportação PDF e Excel quando disponível. | **Economia realizada** (somente propostas efetivamente contratadas/concluídas); economia por cotação; economia por fornecedor; comparativo preço inicial × preço negociado; evolução por período; histórico de negociações concluídas; **economia potencial** em bloco/badge claramente separado quando exibida. | Quantidade de cotações; taxa de resposta dos fornecedores (%); tempo médio de conclusão das cotações (SLA); pedidos realizados; desempenho/pontualidade dos fornecedores; evolução mensal das operações; indicadores de ordens de serviço. |
| **Regra de ouro de cálculo** | Refletir registros reais filtrados pelo `TenantId` da sessão. | **Proibido** somar propostas não contratadas/abertas na economia realizada; se exibidas, devem aparecer como **Economia Potencial** em indicador separado e rotulado. | KPIs calculados sobre períodos e dados reais da empresa; exibir estado vazio honesto quando não houver dados no período (nunca números fictícios). |

### Critérios de aceite (Dado / Quando / Então)

| ID | Cenário | Dado | Quando | Então |
|---|---|---|---|---|
| **CA-2.1** | Rotas e telas distintas | Usuário autenticado no painel do cliente (`/:slug/*`) | Navegar no menu lateral entre **Relatórios**, **Economias** e **Indicadores** | Cada clique abre uma rota distinta (`/:slug/relatorios`, `/:slug/economias`, `/:slug/indicadores`), renderiza um componente próprio com título, breadcrumb e conteúdo específicos (não apenas troca de título). |
| **CA-2.2** | Escopo operacional em `/relatorios` | Empresa com compras, cotações, pedidos e ordens de serviço | Acessar `/relatorios` e aplicar filtro de período/fornecedor | São exibidos dados operacionais filtrados da empresa autenticada, com exportação PDF/Excel onde disponível. |
| **CA-2.3** | Separação Economia Realizada vs. Potencial em `/economias` | Empresa com cotações concluídas/contratadas e cotações ainda abertas com propostas | Acessar `/economias` | O total de **Economia Realizada** considera **exclusivamente** negociações efetivamente contratadas/concluídas; valores de propostas não contratadas, se exibidos, aparecem separados e rotulados como **Economia Potencial**. |
| **CA-2.4** | KPIs e SLA em `/indicadores` | Empresa com histórico de cotações, respostas de fornecedores, pedidos e OS | Acessar `/indicadores` | São exibidos KPIs de desempenho (quantidade de cotações, taxa de resposta, tempo médio de conclusão, pedidos, desempenho de fornecedores, evolução mensal e indicadores de OS) calculados sobre dados reais do tenant. |
| **CA-2.5** | Compatibilidade de URLs e atualização direta (F5) | Usuário acessa diretamente `/economias`, `/indicadores` ou recarrega a página (F5) | A página carregar | Não ocorre erro 404, o item correto fica ativo no menu lateral e nenhum dado de outra empresa é retornado. |

---

## 2.3. Item 3 — Remoção dos Planos Disponíveis na Tela `/assinatura`

### Diagnóstico funcional
- **Fluxo atual (`Assinatura.tsx` e `AppLayout.tsx`):**
  - Item de menu (`AppLayout.tsx` L217) exibe `"Assinatura e Planos"`.
  - `Assinatura.tsx` carrega `GET /assinaturas/planos` (L119) e renderiza toda a seção `"Planos Comerciais Disponíveis"` (L466–633) com toggle Mensal/Anual e botões `"Contratar via Pix"` / `"Pagar com Cartão"` (`handleCheckout`).
  - O subtítulo (L253) convida o cliente a `"realize upgrades"`.

### Escopo exato da alteração funcional (RF-03)
- **Remover da tela do cliente (`/:slug/assinatura` e `/assinatura`):**
  - Seção completa `"Planos Comerciais Disponíveis"` (seletor Mensal/Anual, cards de planos e botões `"Contratar via Pix"` / `"Pagar com Cartão"`).
  - Chamada desnecessária a `GET /assinaturas/planos` na carga da tela do cliente.
  - Chamadas/textos que direcionem à escolha ou troca autônoma de planos nessa tela; renomear item do menu lateral de `"Assinatura e Planos"` para **`"Assinatura"`** e título da página para **`"Minha Assinatura e Faturas"`**.
- **Preservar integralmente:**
  - Card de resumo da assinatura atual (plano/faixa atual, status `Ativa`/`Teste`/`Inadimplente`/`Suspensa`/`Cancelada`, ciclo, valor vigente, forma de pagamento, data de renovação/próximo vencimento, dias restantes de teste quando houver).
  - Indicadores de consumo e limites contratados (usuários, filiais, cotações/mês, produtos, sincronizadores SINc).
  - Bloco de condição comercial vigente (URL individual, faixa, recursos contratados, situação financeira, mensalidade vigente).
  - Histórico Financeiro e Faturas, incluindo modal de pagamento Pix / detalhes da fatura.
  - **Integridade de backend e banco:** não excluir planos do banco de dados, não remover mecanismo de assinatura, não alterar cobranças existentes e não interromper webhooks ou integrações de pagamento.
- **Ponto de atenção (recomendação PM):** o bloco `"Solicitar Alteração de Módulos / Plano"` (linhas 426–461 de `Assinatura.tsx`) oferece um `<select>` com módulos (`Basico`, `RelatoriosAvancados`, `CompletoServicos`) para envio ao Administrador Geral. Recomenda-se **remover o seletor de troca de plano/módulo** (ou substituí-lo por um contato simples de suporte comercial) para cumprir estritamente `"retirar botões e chamadas que direcionem para a escolha de outros planos nessa tela"`. Confirmar com Nick Fury antes da implementação final.

### Critérios de aceite (Dado / Quando / Então)

| ID | Cenário | Dado | Quando | Então |
|---|---|---|---|---|
| **CA-3.1** | Ausência da vitrine de planos | Cliente autenticado (ex.: `/binhos/assinatura`) | Acessar a tela de **Assinatura** | A seção `"Planos Comerciais Disponíveis"`, o seletor Mensal/Anual e todos os botões de contratação/troca de plano não são renderizados na tela nem no DOM. |
| **CA-3.2** | Preservação dos dados vigentes | Cliente com assinatura ativa ou em teste e faturas registradas | Acessar `/binhos/assinatura` | Status da assinatura, valor vigente, próximo vencimento/renovação, limites de uso e histórico de faturas (com ação de pagar/ver detalhes) permanecem visíveis e funcionais. |
| **CA-3.3** | Preservação do backend e cobranças | Alteração publicada no frontend | Inspecionar banco de dados, faturas existentes e webhooks de pagamento | Nenhum plano foi excluído do banco, nenhuma cobrança existente foi alterada e o fluxo de pagamento/webhook segue operacional. |
| **CA-3.4** | Menu e textos alinhados | Cliente autenticado | Observar a sidebar e o cabeçalho da página | O menu exibe `"Assinatura"` (sem `"e Planos"`) e não há chamadas convidando o cliente a escolher outros planos. |

---

## 2.4. Item 4 — Restrição Exclusiva de Filiais e Unidades ao Administrador Geral

### Diagnóstico funcional e de segurança
- **Frontend atual:** `AppLayout.tsx` (L194) exibe `"Filiais e Unidades"` (`/filiais`) no painel do cliente; `App.tsx` (L127 e L229) registra `<Route path="filiais" element={<Filiais />} />`. O painel do Administrador Geral já possui `/admin/filiais` (`AdminFiliais.tsx`) protegido por `<ProtectedRoute adminOnly>`.
- **Backend atual (`FiliaisController.cs` L14):** `[Authorize(Roles = "TenantAdmin,Buyer,PlatformAdmin")]` permite que usuários clientes executem `POST`, `PUT`, `DELETE`, `renovar-token` e `revogar-token` em `/api/filiais`! Esconder apenas o item de menu é **insuficiente**.

### Requisitos funcionais e de segurança (RF-04)
1. **Painel do cliente (remoção total):**
   - Remover o item `"Filiais e Unidades"` da sidebar do cliente (`AppLayout.tsx`) e quaisquer botões/atalhos relacionados.
   - Remover as rotas `/filiais` e `/:slug/filiais` do escopo do cliente (acesso direto pela URL deve bloquear/redirecionar com feedback de acesso negado `403` ou redirecionamento seguro ao dashboard do tenant, sem renderizar a tela de filiais).
   - Impedir criação, edição, exclusão de filiais e alteração de vínculos empresa ↔ filial pelo painel do cliente.
2. **Painel do Administrador Geral (`/admin/filiais`):**
   - Preservar e concentrar todas as operações administrativas: listagem de empresas, cadastro/edição de filiais, visualização de detalhes, associação de filial à empresa, consulta cadastral, gestão de vínculos e demais operações administrativas existentes.
3. **Blindagem obrigatória no servidor (Tony + Elliot):**
   - Todos os endpoints administrativos de escrita e gestão de filiais (`POST`, `PUT`, `DELETE`, gestão de vínculos e tokens administrativos) devem aceitar **exclusivamente** `PlatformAdmin` / `AdministradorGeral`.
   - Tentativas de chamada direta via API por `TenantAdmin` ou `Buyer` devem retornar `403 Forbidden`.
   - Caso alguma tela operacional do cliente (ex.: seletor de filial em cotação/estoque) precise apenas listar nomes/IDs das próprias filiais em modo somente leitura, expor apenas consulta mínima restrita ao `TenantId` da claim JWT (sem IDOR e sem dados administrativos) — a confirmar na revisão de Tony/Elliot.
   - Registrar auditoria das operações administrativas de filiais.
4. **Integridade do banco (Spock):**
   - Não excluir filiais existentes, não remover tabelas/relacionamentos/histórico e não executar reset no PostgreSQL.

### Critérios de aceite (Dado / Quando / Então)

| ID | Cenário | Dado | Quando | Então |
|---|---|---|---|---|
| **CA-4.1** | Ausência no menu do cliente | Usuário com perfil `TenantAdmin` ou `Buyer` autenticado | Inspecionar menu lateral e telas do painel do cliente | Não existe opção `"Filiais e Unidades"`, nem botões ou atalhos de cadastro/edição de filiais. |
| **CA-4.2** | Bloqueio de URL direta | Usuário cliente autenticado | Digitar diretamente `/:slug/filiais` ou `/filiais` no navegador | A tela de gestão de filiais não é exibida; o acesso é bloqueado/redirecionado de forma segura. |
| **CA-4.3** | Bloqueio efetivo na API (anti-bypass e anti-IDOR) | Token JWT de usuário cliente (`TenantAdmin` ou `Buyer`) | Enviar requisições `POST`, `PUT`, `DELETE` ou gestão de vínculos/tokens para endpoints de filiais (mesmo manipulando IDs de outra empresa) | O servidor rejeita com `403 Forbidden`, nenhuma alteração é gravada e o isolamento multiempresa permanece íntegro. |
| **CA-4.4** | Gestão completa pelo Administrador Geral | Usuário autenticado como Administrador Geral (`PlatformAdmin` / `AdministradorGeral`) | Acessar `/admin/filiais` | Consegue listar empresas, cadastrar/editar filiais, ver detalhes, associar filiais a empresas, gerenciar vínculos e registrar auditoria normalmente. |
| **CA-4.5** | Preservação de dados | Alterações aplicadas em homologação/produção | Consultar registros de filiais e relacionamentos no PostgreSQL | 100% das filiais e históricos existentes permanecem intactos. |

---

# 3. ESTRUTURA FUNCIONAL DE PLANOS E PACOTES COMERCIAIS (ITEM 11)

> [!IMPORTANT]
> **Status:** **PROPOSTA COMERCIAL PARA APROVAÇÃO** (em conjunto com **Bruce Wayne** para validação financeira/custos/margem e **Saul Goodman** para narrativa/conversão). **Nenhum preço, plano no banco ou cobrança vigente deve ser alterado automaticamente.**

## 3.1. Alinhamento com a arquitetura comercial existente
O Nexo Compras já possui motor de **Precificação Dinâmica** (`ConfiguracaoPrecificacao` e `PrecificacaoService.cs`, documentados em `SAAS_RAILWAY_PRECIFICACAO_MULTITENANT.md` §8) com piso de **R$ 50,00/mês**, teto de **R$ 250,00/mês** e regra de proteção pela qual **sincronizações SINc sem alterações (`Criados + Atualizados == 0`) jamais aumentam a faixa de cobrança**.

Para facilitar a venda B2B sem quebrar o motor atual, a estrutura funcional proposta empacota os parâmetros já suportados pelo sistema em **4 pacotes comerciais claros**, mantendo a gestão da contratação sob controle do **Administrador Geral** (coerente com o Item 3):

## 3.2. Estrutura sugerida de planos e funcionalidades

| Critério | **Essencial** (Pequenas empresas) | **Crescimento** (Empresas em crescimento) | **Multi-Unidades** (Múltiplas filiais) | **Corporativo** (Alto volume) |
|---|---|---|---|---|
| **Perfil-alvo** | Mercadinhos, padarias e lojas com 1 unidade | Supermercados independentes, autopeças e lojas de construção em expansão | Redes regionais e empresas com várias unidades | Distribuidoras e redes com alto volume de compras e serviços |
| **Usuários ativos** | Até 2 usuários | Até 5 usuários | Até 10 usuários | Acima de 10 usuários (sob consulta/faixa máxima) |
| **Filiais ativas** | 1 filial | Até 3 filiais | Até 6 filiais | Acima de 6 filiais |
| **Produtos ativos** | Até 1.000 | Até 3.000 | Até 8.000 | Acima de 8.000 |
| **Sincronizadores SINc** | 1 sincronizador | Até 2 sincronizadores | Até 3 sincronizadores | 4 ou mais sincronizadores |
| **Cotações e Pedidos** | ✓ | ✓ | ✓ | ✓ |
| **Portal do Fornecedor (link seguro)** | ✓ | ✓ | ✓ | ✓ |
| **Relatórios Operacionais (`/relatorios`)** | ✓ | ✓ | ✓ | ✓ |
| **Economias (`/economias`) e Indicadores (`/indicadores`)** | — | ✓ | ✓ | ✓ |
| **Módulo de Serviços e Ordens de Serviço** | — | Opcional / upgrade | ✓ | ✓ |
| **Integração ERP via SINc** | 1 base (Firebird/PG) | Até 2 bases | Multi-filial | Multi-filial + acompanhamento dedicado |
| **Implantação e Suporte** | Onboarding guiado + suporte padrão | Onboarding guiado + suporte comercial | Implantação assistida (multi-filial) | Implantação assistida + SLA prioritário |
| **Faixa de referência no motor atual** | **R$ 50,00 – R$ 79,00/mês** *(piso atual R$ 50)* | **R$ 95,00 – R$ 149,00/mês** | **R$ 165,00 – R$ 210,00/mês** | **R$ 220,00 – R$ 250,00/mês** *(ou sob proposta acima do teto atual)* |

## 3.3. Divisão de responsabilidades no Item 11 (Handoff para Bruce e Saul)
- **Hermione (Produto — entregue aqui):** definição de pacotes por porte, recorte de funcionalidades por plano, limites comerciais alinhados às entidades reais do sistema (`usuarios`, `filiais`, `produtos`, `sincronizadores`, `módulos`) e preservação da regra de isenção de sincronizações sem alteração.
- **Bruce Wayne (Financeiro — insumo complementar obrigatório):** validar custo real de infraestrutura (Railway/PostgreSQL/storage) + custo de suporte/implantação por faixa, confirmar tabela final de preços sugeridos, justificativa financeira e margem de contribuição estimada (e avaliar se o pacote Corporativo exige elevar o teto atual de R$ 250,00).
- **Saul Goodman (Marketing/Vendas — insumo complementar obrigatório):** construir a estratégia de demonstração, proposta comercial, argumentos de ROI por segmento e roteiro de conversão (sem prometer taxas de conversão sem base real).

---

# 4. REQUISITOS FUNCIONAIS DE CONVERSÃO — LANDING PAGE INDEPENDENTE (ITEM 12)

## 4.1. Restrição arquitetural obrigatória
- A landing page comercial deve ser construída em um **projeto independente** do código principal do Nexo Compras (`NEXO-COMPRAS/`).
- **Não alterar** a aplicação operacional para hospedar ou acoplar a página de marketing.
- **Não alterar DNS** nem publicar domínio/subdomínio sem autorização explícita (apenas propor a configuração no README do projeto independente).

## 4.2. Objetivo e jornada de conversão
- **Objetivo único primário:** converter visitantes qualificados B2B em **solicitações de demonstração** registradas com dados suficientes para qualificação comercial (Lead A/B/C).
- **Mensagem principal obrigatória:**
  - **Headline:** *"Menos tempo fazendo cotações, mais economia nas suas compras!"*
  - **Subtítulo:** *"Organize fornecedores, compare propostas, acompanhe pedidos e simplifique a gestão de compras da sua empresa."*

## 4.3. Arquitetura de conteúdo (12 seções obrigatórias)
1. **Cabeçalho:** logotipo oficial, navegação por âncoras e CTA fixo `"Solicitar demonstração"`.
2. **Hero / Apresentação do Nexo Compras:** headline, subtítulo, visual do sistema e CTAs (`"Solicitar demonstração"` + `"Conhecer o sistema"`).
3. **Problema que a plataforma resolve:** compras manuais, cotações em planilhas/WhatsApp disperso, falta de histórico e controle de entregas/OS.
4. **Benefícios para o setor de compras:** agilidade na cotação, comparabilidade objetiva, rastreabilidade e apoio à economia real (sem inventar percentuais ou depoimentos).
5. **Funcionalidades:** cotações, portal do fornecedor, comparação de propostas, pedidos de compra, ordens de serviço, relatórios, economias e indicadores (CTA `"Conhecer as funcionalidades"`).
6. **Comparação Manual × Automatizado:** tabela objetiva mostrando antes vs. depois do Nexo Compras.
7. **Integração ERP / SINc:** explicação clara da sincronização incremental somente leitura com o ERP local.
8. **Demonstração das telas:** capturas reais (sem dados privados de clientes) ilustrando o fluxo.
9. **Segmentos atendidos:** supermercados/mercadinhos, padarias/confeitarias, distribuidoras, autopeças, materiais de construção e empresas de manutenção/serviços.
10. **Perguntas frequentes (FAQ):** implantação, integração ERP/SINc, segurança multiempresa, suporte e demonstração.
11. **Formulário de solicitação de demonstração (seção âncora de conversão).**
12. **Rodapé:** contato comercial, WhatsApp, redes sociais (Instagram `@...` conforme definição da Edna/Saul) e política de privacidade/LGPD.

## 4.4. Requisitos funcionais do formulário de interesse e CTAs
- **4 CTAs obrigatórios** presentes ao longo da página (todos levando ao formulário ou ao canal comercial configurado):
  1. `Solicitar demonstração`
  2. `Conhecer o sistema`
  3. `Falar com um consultor`
  4. `Conhecer as funcionalidades`
- **Campos do formulário de interesse:**
  1. **Nome** (obrigatório)
  2. **Empresa** (obrigatório)
  3. **Segmento** (obrigatório — lista com os 6 segmentos prioritários + "Outro")
  4. **Cidade** (obrigatório — facilita priorização inicial em Recife e RMR)
  5. **WhatsApp comercial** (obrigatório — máscara e validação de DDD + número)
  6. **Quantidade aproximada de fornecedores** (obrigatório — faixas para qualificação de Lead A/B/C)
  7. **Principal dificuldade no processo de compras** (obrigatório — campo curto ou múltipla escolha + texto livre)
- **LGPD e consentimento obrigatório:** checkbox explícito de consentimento para contato comercial + link para aviso de privacidade; não enviar formulário sem aceite; não expor dados coletados publicamente; prevenção básica contra envio duplicado/spam.

## 4.5. Critérios de aceite da Landing Page (Dado / Quando / Então)

| ID | Cenário | Dado | Quando | Então |
|---|---|---|---|---|
| **CA-12.1** | Independência do projeto | Repositório/pasta da landing page | Inspecionar `git status` da aplicação operacional `NEXO-COMPRAS/` | Nenhum arquivo da aplicação operacional foi alterado; a landing page roda e compila de forma independente com README próprio. |
| **CA-12.2** | Estrutura completa e CTAs | Visitante acessa a landing page | Percorrer a página do topo ao rodapé | Todas as 12 seções, a headline/subtítulo oficiais e os 4 CTAs obrigatórios estão presentes, sem depoimentos, clientes ou métricas inventadas. |
| **CA-12.3** | Validação e LGPD no formulário | Visitante tenta enviar o formulário | Omitir campo obrigatório, informar WhatsApp inválido ou não marcar o consentimento LGPD | O envio é bloqueado com mensagem de validação clara por campo; com todos os campos válidos e consentimento marcado, o lead é registrado e o visitante vê confirmação clara. |
| **CA-12.4** | Responsividade | Dispositivos/viewports de **320–480px** (mobile), **768–1024px** (tablet) e **desktop** | Testar navegação, botões, imagens e formulário | Não há quebra de layout, corte de texto ou rolagem horizontal indesejada; todos os CTAs e campos permanecem utilizáveis. |
| **CA-12.5** | Segurança de publicação | Entrega concluída | Revisar configuração de domínio/subdomínio | A configuração é apenas documentada como proposta; nenhum registro DNS foi alterado nem publicado sem autorização. |

---

# 5. PENDÊNCIAS, DEPENDÊNCIAS E RECOMENDAÇÕES

## 5.1. Dependências entre agentes
1. **Item 1 (`/servicos/:id`):** Tony auditar `POST /api/servicos/{id}/enviar` para retornar status granular por fornecedor + idempotência; Shuri atualizar `CotacaoServicoDetalhe.tsx` (incluindo rotas com `/:slug`); Spock verificar persistência de histórico por envio; Temperance validar sem disparo real.
2. **Item 2 (Relatórios / Economias / Indicadores):** Shuri criar páginas/rotas dedicadas (`/relatorios`, `/economias`, `/indicadores`) e atualizar `AppLayout.tsx` e `App.tsx`; Tony garantir endpoints/agregações separando **economia realizada** de **economia potencial** e KPIs reais; Temperance testar isolamento e cálculos.
3. **Item 3 (`/assinatura`):** Shuri remover seção de planos disponíveis (L466–633) e ajustar rótulo do menu; Tony confirmar que endpoints/planos/webhooks permanecem intactos.
4. **Item 4 (Filiais):** Shuri remover item de menu e rotas `/filiais` / `/:slug/filiais` do cliente; Tony restringir `FiliaisController.cs` a `PlatformAdmin`/`AdministradorGeral` (avaliando se há necessidade de endpoint read-only mínimo para dropdowns operacionais do cliente); Elliot auditar contra IDOR/bypass; Spock confirmar preservação dos dados.
5. **Item 11 (Planos):** Bruce Wayne complementar custos, margem e preço final; Saul Goodman complementar estratégia de demonstração e conversão; submeter proposta consolidada para aprovação humana antes de qualquer alteração comercial.
6. **Item 12 (Landing Page):** Edna Moda (identidade/layout) + Saul Goodman (copy/FAQ) + Shuri (implementação independente responsiva) seguindo os critérios `CA-12.1`–`CA-12.5`.

## 5.2. Decisões pendentes para alinhamento com Nick Fury
- **Decisão P1 (Item 3):** confirmar se o formulário `"Solicitar Alteração de Módulos / Plano"` em `Assinatura.tsx` (L426–461) deve ser removido junto com a vitrine de planos (recomendação PM: **sim**, substituindo por orientação simples de contato comercial para não sugerir troca de plano nessa tela).
- **Decisão P2 (Item 2):** confirmar destino da rota legada `/analise-fornecedores` (recomendação PM: consolidar desempenho de fornecedores dentro de **`/indicadores`** e manter redirecionamento compatível).
- **Decisão P3 (Item 4):** confirmar com Tony/Elliot se alguma tela operacional do cliente depende de `GET /api/filiais` somente leitura (se sim, manter apenas leitura filtrada por `TenantId` e bloquear 100% de escrita/gestão para não-admins).
- **Decisão P4 (Item 11):** confirmar com Bruce Wayne se o pacote **Corporativo** permanece dentro do teto atual de R$ 250,00/mês ou se será proposta faixa sob consulta acima do teto.
