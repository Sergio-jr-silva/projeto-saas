# Nexo Compras — Arquitetura, Riscos e Domínio da Landing Page

**Projeto:** Nexo Compras — Upgrades, Atualizações, Modernização Visual e Expansão Comercial  
**Branch analisada:** `feat/nexo-upgrades-expansao`  
**Data:** 02/12/2026  
**Escopo:** leitura estática da arquitetura, dos riscos solicitados e da documentação existente  
**Restrições verificadas:** nenhum arquivo de código ou banco foi alterado; nenhum domínio foi adquirido; nenhum DNS foi publicado.

## 1. Resumo executivo

O repositório já possui bases adequadas para evoluir o SaaS:

- arquitetura separada entre frontend React, backend ASP.NET Core, PostgreSQL e agente local SINc;
- entidades operacionais com `TenantId`, filtros globais no Entity Framework Core e Row-Level Security no Postgre;
- landing comercial estática separada da aplicação operacional;
- cálculo financeiro em `decimal`, com precisão explicitada no modelo de dados;
- tela de aprovação da cotação com estado intermediário e confirmação antes da gravação.

Os riscos P0 antes da expansão comercial são:

1. o campo "Preço anterior" não existe atualmente no modelo de `Produto`;
2. o botão "Aplicar Esta Recomendação" altera somente a seleção local; a transação crítica ocorre na aprovação subsequente e ainda precisa de idempotência, concorrência e rollback explícitos;
3. o formulário da landing valida dados no navegador, mas não possui endpoint seguro de CRM/leads configurado;
4. relatórios anteriores ainda registram lacunas P0 de RBAC, IDOR e resolução segura de tenant que precisam ser corrigidas antes de ampliar o tráfego comercial;
5. o domínio oficial não está protegido por decisão arquivada de marca; a verificação INPI não é automática.

## 2. Arquitetura atual relevante

### 2.1. Componentes

| Componente | Tecnologia observada | Responsabilidade |
|---|---|---|
| Aplicação web | React/TypeScript/Vite/Nginx | painel, cotações, comparação e pedidos |
| API | ASP.NET Core 9 | autenticação, autorização, regras de negócio e persistência |
| Banco | PostgreSQL 16 no Railway | dados multiempresa, histórico e assinaturas |
| SINc | aplicação .NET local | sincronização com Firebird/PostgreSQL ERP |
| Landing | HTML/CSS/JavaScript estático independente | apresentação comercial e captação de demonstrações |

O deploy usa HTTPS, domínios customizados do Railway e CORS por origem configurada. A landing já é um projeto independente em `NEXO-COMPRAS/landing-page`.

### 2.2. Isolamento multi-tenant

A arquitetura possui duas defesas principais:

- filtros globais EF Core por `TenantId`;
- políticas Row-Level Security no PostgreSQL, alimentadas pela conexão com `app.tenant_id` e `app.bypass_rls`.

O `SaveChangesAsync` também impede gravação de entidade operacional em tenant diferente do contexto, exceto no bypass administrativo explícito.

Essas bases são positivas, mas não tornam o sistema aprovado para produção enquanto os achados existentes forem mantidos. Os principais riscos registrados por Elliot e Spock incluem resolução de tenant por cabeçalhos/query no controlador de filiais, acesso indevido de clientes a filiais, portal público com validações incompletas e documentos com acesso anônimo.

## 3. Frente 1 — coluna "Preço anterior" em Produtos

### 3.1. Estado atual

Não foi encontrada no código atual uma propriedade ou coluna chamada "Preço anterior". Existem apenas `PrecoVenda`, `CustoAtual`, `UltimoCusto`, `HistoricoPreco` e `UltimaCompraEm`.

Portanto, `Preço anterior` não deve ser introduzido como campo livre ou sobrescrito no produto sem definir sua semântica.

### 3.2. Risco financeiro

O modelo atual já distingue:

- `PrecoVenda`: preço comercial atual;
- `CustoAtual`: custo atual de referência;
- `UltimoCusto`: último preço de compra conhecido;
- `HistoricoPreco`: histórico por produto, fornecedor, data, quantidade e origem.

Uma nova coluna "Preço anterior" pode ser ambígua entre preço de venda anterior, último custo, última proposta efetivada ou preço do ERP. Se usada para comparação comercial, a origem e a data precisam ser inequívocas.

Riscos:

- comparação incorreta entre unidade de medida ou moeda;
- representação de variação com precisão insuficiente;
- sobrescrição silenciosa durante sincronização ERP;
- diferença entre tempo/tenant/filial;
- uso indevido como economia realizada, potencial ou preço efetivamente contratado;
- perda do histórico: uma única coluna não substitui `HistoricoPreco`.

### 3.3. Recomendação de modelo

- não adicionar uma coluna semântica única chamada apenas "Preço anterior";
- preferir derivar o valor da entidade adequada:
  - `UltimoCusto` para custo de compra mais recente;
  - `HistoricoPreco` para histórico auditável;
  - `PrecoVenda` para preço de venda anterior, somente com timestamp e origem;
- se o requisito exigir uma coluna específica, usar nome técnico explícito, como `PrecoVendaAnterior`, com:
  - moeda definida pelo tenant;
  - `decimal(15,4)` ou precisão compatível;
  - `DataPrecoAnterior`;
  - `OrigemPrecoAnterior`;
  - `TenantId`;
- manter a coluna fora da sincronização automática até a semântica ser aprovada;
- não assumir que a cotação não aprovada representa economia realizada.

### 3.4. Impacto de migração

A alteração não deve resetar dados. Antes de adicionar a coluna:

1. adicionar a coluna como anulável;
2. backfill controlado e baseado em uma origem declarada;
3. criar índices compostos por tenant e data quando houver consulta recorrente;
4. preservar registros antigos em `HistoricoPreco`;
5. testar isolamento do tenant e atualização pelo SINc;
6. validar preço por quantidade, unidade e fornecedor.

## 4. Frente 2 — "Aplicar esta recomendação"

### 4.1. Fluxo atual

Na tela `ComparacaoCotacao.tsx`, "Aplicar Esta Recomendação" apenas chama `setEscolhas(...)` com o mapa item → fornecedor da recomendação. A interface possui uma confirmação posterior com "Confirmar e Aprovar Compra".

O backend `POST /api/cotacoes/{id}/aprovar`:

- exige `TenantAdmin` ou `Buyer`;
- valida que todos os itens pertencem à cotação;
- valida que o fornecedor escolhido ofereceu o item;
- recalcula economia;
- altera status da cotação;
- gera um pedido por fornecedor vencedor;
- grava histórico de preços;
- registra auditoria;
- chama `SaveChangesAsync` uma única vez.

### 4.2. Riscos

**Risco médio/alto — ação parcial no frontend.**  
"Aplicar" não é uma decisão final; o usuário pode alterá-la depois. Isso é esperado, desde que a interface deixe claro que nenhuma compra foi aprovada.

**Risco médio — perda de consistência visual.**  
Os cálculos locais e os cálculos do backend devem usar a mesma regra. Hoje o backend valida e recalcula novamente, o que é positivo, mas o payload não leva versão da cotação ou da comparação.

**Risco médio/alto — requisições duplicadas.**  
O botão frontend desativa durante `aprovando`, porém o estado assíncrono pode não bloquear um segundo clique imediatamente. O backend não possui chave de idempotência no contrato atual. Duas requisições simultâneas podem passar na verificação de status `Aberta` e gerar pedidos duplicados ou números sequenciais diferentes.

**Risco médio — corrida de proposta.**  
Uma proposta pode mudar enquanto o usuário analisa o comparativo. O backend recalcula no momento da aprovação, mas não recebe um token de versão da comparação.

**Risco alto — aprovações fora do tenant esperado.**  
Os query filters e a defesa em `SaveChangesAsync` reduzem o risco, mas o fluxo deve permanecer em tenant autenticado e não aceitar IDs fornecidos por header/query.

**Risco financeiro — decisão de compra automática.**  
A recomendação é uma sugestão algorítmica baseada em custo efetivo. Ela não substitui aprovação humana, orçamento, disponibilidade jurídica ou política interna.

### 4.3. Correções recomendadas

1. renomear o primeiro botão para "Usar seleção recomendada" se necessário, evitando sugerir que a compra já foi executada;
2. enviar uma chave de idempotência por sessão/aprovação;
3. bloquear a ação no frontend imediatamente no primeiro clique e manter bloqueio até resposta definitiva;
4. adicionar controle de concorrência por `RowVersion` ou `DataAtualizacao` da cotação;
5. validar que todos os itens da cotação foram cobertos pela escolha;
6. inserir cotação, histórico e pedidos em uma transação explícita;
7. usar uma sequência/constraint de unicidade para o número do pedido;
8. manter o status aprovado e os pedidos como uma única operação lógica;
9. registrar o conteúdo da aprovação, usuário, timestamp e valor calculado;
10. adicionar testes de dois cliques, aprovações concorrentes e falha no meio da criação dos pedidos.

## 5. Frente 3 — landing page comercial e integração de leads

### 5.1. Estado atual positivo

A landing em `NEXO-COMPRAS/landing-page`:

- é estática e independente;
- contém a estrutura comercial exigida;
- usa consentimento LGPD obrigatório;
- possui honeypot;
- bloqueia clique duplicado enquanto envia;
- valida WhatsApp e campos obrigatórios;
- não usa depoimentos, clientes ou métricas financeiras inventadas;
- não envia dados enquanto `window.NEXO_LEAD_ENDPOINT` estiver vazio.

### 5.2. Estado de integração

Não existe no código backend um endpoint público de CRM/leads identificado nesta inspeção. `config.js` contém:

```js
window.NEXO_LEAD_ENDPOINT = "";
```

Portanto, o formulário está em modo seguro de demonstração: valida no navegador, mas não registra leads no backend.

### 5.3. Riscos

- perda de lead por indisponibilidade ou timeout sem fila;
- dados pessoais enviados diretamente a terceiros não homologados;
- spam e abuso por falta de verificação/rate limiting no serviço receptor;
- CORS configurado de modo amplo ou incorreto;
- falta de motivo/legal basis, prazo de retenção e identidade do controlador LGPD;
- falta de timestamp e prova do consentimento;
- ausência de CRM, status do lead e deduplicação;
- informação comercial contradizendo dados ainda não validados;
- exposição indevida por um endpoint público sem autenticação/escopo.

### 5.4. Arquitetura segura recomendada

A landing deve manter-se separada e usar apenas o formulário; o backend deve receber o lead em endpoint próprio e registrar uma entidade separada do tenant operacional.

O fluxo mínimo:

```text
Landing HTTPS -> POST /api/leads/publico
              -> validação servidor
              -> rate limit / captcha ou verificação equivalente
              -> consentimento com timestamp
              -> CRM/outbox
              -> resposta 202 apenas após aceite da gravação
```

Recomendações:

- não reutilizar conta, JWT ou tenant de usuário como acesso público;
- usar endpoint público separado e limitado;
- validar tamanho, tipo, domínio do e-mail/campo e formato do WhatsApp no servidor;
- armazenar data/hora, origem, versão do aviso e texto do consentimento;
- aplicar deduplicação por janela curta e chave de formulário;
- usar CORS com origem exata da landing;
- não usar `Access-Control-Allow-Origin: *`;
- aplicar segredo apenas no backend; nunca entregar credencial de CRM ao JavaScript;
- usar fila/outbox para CRM externo;
- manter LGPD por prazo definido e exclusão/auditoria de solicitação;
- confirmar titularidade do número de WhatsApp e identidade do Instagram antes da publicação.

## 6. Frente 4 — segurança multi-tenant

### 6.1. Pontos positivos

- identidade de tenant vem das claims, com bypass administrativo explícito;
- entidades operacionais possuem `TenantId`;
- EF Core aplica filtros globais em produtos, fornecedores, cotações, pedidos, filiais e serviços;
- `SaveChangesAsync` bloqueia gravação cruzada em contexto de tenant;
- PostgreSQL recebe `app.tenant_id` e `app.bypass_rls` em cada conexão;
- relatório estático já identifica endpoints e vulnerabilidades existentes.

### 6.2. Bloqueadores P0

Os achados anteriores continuam relevantes até haver correção e evidência de teste:

- filiais ainda podem ser expostas em endpoints e UI de cliente;
- `FiliaisController` resolve tenant por cabeçalho/query/fallback em vez de confiança exclusiva no JWT;
- documentos de cotação/serviço podem ter endpoints anônimos ou bypass de filtro;
- usuários com perfil `Viewer` podem ter acesso indevido a mutações;
- status de tenant suspenso pode não ser checado sem cabeçalho específico;
- a entidade externa de fornecedor/portal precisa validar código, expiração e pertencimento de atividade;
- o Portal do Fornecedor pode permitir sobrescrita ou operação fora da versão ativa da proposta.

Antes do go-live comercial:

1. remover o menu e as rotas `/filiais` no painel cliente;
2. restringir APIs administrativas de filiais a `PlatformAdmin`/`AdministradorGeral`;
3. eliminar IDOR e fallback global em filiais;
4. verificar status da empresa em toda requisição autenticada;
5. validar aprovação por RBAC de `TenantAdmin/Buyer`;
6. corrigir os portais públicos com token, código, expiração e pertencimento;
7. executar testes positivos e negativos de tenant A × tenant B.

## 7. Seção 4.3 — análise de domínios da landing

### 7.1. Premissas e fontes

- custo público consultado na página oficial do Registro.br em 02/12/2026: domínio por R$ 40,00 por ano para registros `.com.br`, `.net.br` e demais `.br`.
- fonte oficial: <https://registro.br/>
- busca oficial de marcas: <https://busca.inpi.gov.br/pePI/>
- o acesso web ao INPI somente abriu a tela de pesquisa/autenticação; não foi realizada uma consulta jurídica completa nem criada uma consulta de classes.
- a disponibilidade do nome em DNS/registro e o conflito com marcas não podem ser afirmados sem consulta manual de registro, INPI e análise jurídica.

### 7.2. Alternativa A — subdomínios

Exemplos: `vendas.nexoscompras.com.br`, `conheca.nexoscompras.com.br`, `demo.nexoscompras.com.br`.

**Memorização:** média; nomes específicos são fáceis de comunicar em campanhas, mas dependem do domínio principal conhecido.

**Identidade de marca:** forte; todos ficam sob a marca existente e reforçam uma hierarquia clara.

**Conflito de marca:** menor como arquitetura, mas continua exigindo titularidade comprovada de `nexoscompras.com.br` e revisão INPI para usar "Nexo Compras" em publicidade.

**Vantagens:**

- custo adicional normalmente não cria novo domínio de primeiro nível;
- menor dispersão de identidade;
- CORS e certificados podem operar sob o domínio oficial;
- fácil separar landing, app e API por DNS;
- navegação de usuários mantém confiança na marca.

**Desvantagens:**

- pode parecer parte do produto operacional a quem espera demonstração;
- três subdomínios exigem configuração DNS/SSL/CORS por host;
- cookies e cabeçalhos de segurança podem exigir separação cuidadosa;
- dependência do domínio raiz já registrado e da sua titularidade.

**Custos:** R$ 40/ano por registro novo `.com.br` somente se houver aquisição adicional do domínio raiz ou domínio distinto. Subdomínios de um domínio já adquirido normalmente não têm tarifa pública .com.br informada separadamente pelo Registro.br; a hospedagem/SSL pode ter custo próprio.

### 7.3. Alternativa B — diretórios

Exemplos: `nexoscompras.com.br/solucoes`, `/conheca`, `/comece`.

**Memorização:** alta para páginas simples em uma marca conhecida.

**Identidade de marca:** máxima consistência visual e institucional.

**Conflito de marca:** depende da titularidade do domínio principal e da identidade já usada pelo INPI.

**Vantagens:**

- nenhuma compra adicional de domínio raiz;
- um único certificado e uma única origem podem simplificar CORS;
- forte associação entre marketing e aplicação;
- melhor prevenção contra domínio parecido/falso.

**Desvantagens:**

- acoplamento operacional: landing pode depender do deploy do frontend principal;
- regras de SPA/NGINX e cache precisam separar `/assets`, `/api` e caminhos públicos;
- pode misturar experiências de marketing e SaaS;
- risco maior de vazamento de dados se headers/CORS forem mal configurados;
- publicação exige isolamento e testes adicionais da aplicação existente.

**Custos:** sem domínio adicional conhecido nesta arquitetura; custo é principalmente DNS inexistente, hospedagem, certificado, CDN/observabilidade e manutenção. Os R$ 40/ano se aplicam ao domínio `.com.br` raiz somente quando registrado.

### 7.4. Alternativa C — domínio independente relacionado

Exemplo arquivável para decisão: `nexocompras.com.br` ou outro nome próximo, sujeito a disponibilidade.

**Memorização:** pode ser alta se o nome for curto e exato, mas uma grafia próxima pode confundir com o domínio atual.

**Identidade de marca:** cria fronteira clara entre marketing e operação, mas pode enfraquecer a associação se o nome não corresponder exatamente à marca.

**Conflito de marca:** é necessário verificar INPI por titularidade, classe/NICE e sinais gráficos/textuais. Um domínio disponível em DNS não prova que o nome pode ser usado como marca.

**Vantagens:**

- página comercial totalmente independente;
- menor acoplamento técnico;
- possibilidade de campanha, rastreamento e experiência própria;
- proteção da operação comercial contra falhas da aplicação principal.

**Desvantagens:**

- compra e renovação novas;
- risco de typosquatting ou dúvida sobre qual domínio é oficial;
- maior dispersão de identidade;
- mais um certificado, CORS, monitoramento e canal de suporte;
- custo e esforço de recuperação caso o domínio seja perdido.

**Custos verificáveis:** um `.com.br` novo está divulgado pelo Registro.br a R$ 40/ano. O preço de domínios de outras terminações não foi confirmado por fonte oficial nesta análise e não deve ser estimado. Hospedagem, TLS, e-mail e DNS podem ter custos adicionais.

**Recomendação sobre nome:** não registrar `nexocompras.com.br` sem confirmar disponibilidade e titularidade. O domínio atual citado em parte da documentação é `nexoscompras.com.br`; qualquer variação pode gerar conflito de marca ou confusão com usuário.

### 7.5. Comparação

| Critério | Subdomínios | Diretórios | Domínio independente |
|---|---|---|---|
| Memorização | Média/alta | Alta | Média, depende do nome |
| Separação técnica | Alta | Baixa | Máxima |
| Consistência da marca | Alta | Máxima | Média/alta |
| Esforço operacional | Médio | Baixo/médio | Médio/alto |
| Risco comercial | Baixo/médio | Médio | Médio/alto |
| Domínio adicional `.com.br` | Possivelmente nenhum | Nenhum | R$ 40/ano, se disponível |
| Verificação INPI | Obrigatória | Obrigatória | Obrigatória |

### 7.6. Recomendação final de domínio

**Recomendação:** iniciar com uma estrutura em diretórios, preferencialmente `nexoscompras.com.br/solucoes` ou uma única página comercial no domínio oficial, até o sistema ter uma operação comercial autônoma de marketing.

Como cada diretório é parte da aplicação principal, essa opção só deve ser publicada após resolver o acoplamento técnico e isolar o projeto estático no deploy. Caso a necessidade seja manter uma landing realmente independente, **subdomínio comercial** é a alternativa preferida:

- `lp.nexoscompras.com.br` ou `demo.nexoscompras.com.br`, conforme disponibilidade;
- não usar `vendas.nexoscompras.com.br` até confirmar que a operação comercial prefere esse vocábulo;
- configurar DNS, TLS, CORS e endpoint após aprovação.

O domínio independente é recomendado apenas quando houver campanha longa, canal comercial separado ou exigência formal de marca própria. Não adquiri-lo agora.

## 8. Plano de decisão e próximos passos

Antes de implementar ou publicar:

1. Elliot deve concluir os bloqueadores P0 de tenant, filiais e portal;
2. Tony deve corrigir idempotência da aprovação e proteger o endpoint de cotação;
3. Shuri deve confirmar confirmação visual e bloqueio de duplo clique;
4. o responsável comercial deve definir um endpoint de CRM aprovado;
5. LGPD deve receber identidade do controlador, prazo de retenção e processo de exclusão;
6. jurídico/operador deve verificar o nome no INPI e validar o uso comercial;
7. Hank deve mapear DNS, CORS, TLS, backup e rollback;
8. QA deve testar desktop/mobile, clique duplicado, cancelamento e tenant cruzado.

## 9. Não verificações e fontes

Não foram alterados código, banco, cobranças, DNS ou registro de domínio.

Não foi possível verificar automaticamente, nesta etapa:

- disponibilidade em DNS dos nomes sugeridos;
- titularidade do domínio;
- registro de marca no INPI;
- classe NICE de produtos/serviços;
- conflito com marcas fonéticas ou gráficas;
- preço de hospedagem/CDN, e-mail e domínio de terminação diferente de `.com.br`;
- existência real de CRM configurado no Railway.
