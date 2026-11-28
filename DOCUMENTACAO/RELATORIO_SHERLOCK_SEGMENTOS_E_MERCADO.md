# ESTUDO COMPARATIVO DOS 6 SEGMENTOS IDEAIS — NEXO COMPRAS

**Responsável:** Sherlock Holmes (Research & Documentation)  
**Referência:** Missão dos 12 Agentes — Itens 5, 6, 7 e 14  
**Data de verificação das fontes:** 2026-11-28  
**Projeto:** `C:\Users\sergi\OneDrive\Desktop\pedido_compras`

---

## 1. Escopo, método e limites

Este estudo avalia os seis segmentos definidos na especificação (Item 6) quanto à aderência ao Nexo Compras. A análise combina:

1. as dores e funcionalidades descritas na própria especificação (Itens 5, 6 e 12);
2. a observação de categorias comerciais reais e publicamente listadas no TeleListas.net para Recife e RMR;
3. a existência pública de ERPs de gestão com módulos de compras, conforme sites oficiais (TOTVS e Omie).

**Regras de integridade aplicadas:**

- Frequência, potencial de pagamento, facilidade de abordagem, objeções e notas de ranking são **inferências qualitativas do analista**, não dados medidos. Nenhuma pesquisa de mercado com número de empresas, faturamento, ticket ou taxa de conversão foi encontrada em fonte primária; portanto, nenhum número desses é afirmado aqui.
- "Concorrentes" são citados como **categorias de alternativas** (planilhas, WhatsApp/e-mail e ERPs). Não foi feita auditoria funcional de cada produto e não se afirma equivalência com o Nexo Compras.
- As objeções são **hipóteses a validar em conversa**, não relatos coletados de clientes.

**Fontes primárias consultadas**

| Fonte | Uso | Verificação |
|---|---|---|
| `MISSAO_12_AGENTES_NEXO_COMPRAS.md` (Itens 5, 6, 7, 12, 14) | Dores, funções do produto, critérios de lead e escopo da pesquisa | Arquivo local, lido em 2026-11-28 |
| TeleListas.net — categorias por cidade (ex.: [Supermercados em Recife](https://www.telelistas.net/pe/recife/supermercados+e+hipermercados), [Padarias em Recife](https://www.telelistas.net/pe/recife/padarias+e+confeitarias), [Produtos Alimentícios em Recife](https://www.telelistas.net/pe/recife/produtos+alimenticios), [Acessórios para Automóveis em Recife](https://www.telelistas.net/pe/recife/acessorios+para+automoveis), [Material de Construção em Recife](https://www.telelistas.net/pe/recife/materiais+de+construcao), [Manutenção Predial em Recife](https://www.telelistas.net/pe/recife/manutencao+predial), [Oficinas Mecânicas em Recife](https://www.telelistas.net/pe/recife/oficinas+mecanicas)) | Existência real de empresas dos segmentos em Recife/RMR | Páginas consultadas em 2026-11-28 |
| [TOTVS — conteúdos ERP](https://www.totvs.com/solucoes/erp/) | Alternativa de ERP com categorias "Supermercadista", "Atacadista Distribuidor", "Construção" e "Gestão de Serviços" | Site oficial, consultado em 2026-11-28 |
| [Omie — sistema de gestão](https://www.omie.com.br/) | Alternativa de ERP com módulos de Compras, Estoque e Gestão de Serviços e segmento "Distribuidoras" | Site oficial, consultado em 2026-11-28 |

---

## 2. Estudo por segmento

### Segmento 1 — Supermercados e mercadinhos

- **Problema que o sistema resolve:** reposição recorrente com muitos fornecedores, variedade de produtos e necessidade frequente de comparar preços (Item 6 da missão).
- **Frequência provável de utilização:** alta — cotações e reposição diárias ou semanais (inferência).
- **Potencial de pagamento:** médio a alto — depende do porte e do número de unidades; não quantificado (inferência).
- **Facilidade de abordagem comercial:** alta para lojas independentes e redes regionais; menor para bandeiras nacionais com compras centralizadas (inferência).
- **Concorrentes e alternativas utilizadas:** planilhas e comparação manual citadas no Item 5; WhatsApp/e-mail para consulta a fornecedores; ERPs com soluções para supermercadistas, como TOTVS (site oficial). Não há evidência nesta pesquisa de que cada empresa use uma dessas alternativas.
- **Principais objeções (hipóteses):** "já controlo em planilha", "meu ERP já emite pedidos", "sem tempo para implantar", "preço dos fornecedores é definido por contrato".
- **Funcionalidades do Nexo Compras que resolvem essas dores:** cotações, comparação de propostas, pedidos de compra, cadastro e histórico de fornecedores, indicadores e relatórios de economia.

### Segmento 2 — Padarias e confeitarias

- **Problema que o sistema resolve:** compra constante de ingredientes, fornecedores diferentes, oscilação de preços e controle de pedidos (Item 6).
- **Frequência provável de utilização:** muito alta — ingredientes e insumos comprados diariamente ou várias vezes por semana (inferência).
- **Potencial de pagamento:** médio — operação de menor porte na amostra observada; não quantificado (inferência).
- **Facilidade de abordagem comercial:** alta — grande número de estabelecimentos locais com decisão próxima ao proprietário (inferência).
- **Concorrentes e alternativas utilizadas:** planilhas, pedidos por WhatsApp e fornecedores recorrentes com preço negociado informalmente (hipótese derivada do Item 5); ERPs voltados a pequenos negócios, como Omie (site oficial).
- **Principais objeções (hipóteses):** "compro sempre dos mesmos fornecedores", "volume é pequeno", "prefiro negociar pelo WhatsApp", "não quero pagar por um sistema".
- **Funcionalidades do Nexo Compras que resolvem essas dores:** cotações rápidas, comparação de preços de ingredientes, histórico de fornecedores e pedidos de reposição.

### Segmento 3 — Distribuidoras

- **Problema que o sistema resolve:** grande volume de compras, diversidade de fornecedores, negociações frequentes, controle de pedidos e entregas e gestão de custos (Item 6).
- **Frequência provável de utilização:** muito alta — pedidos e negociações diários (inferência).
- **Potencial de pagamento:** alto — maior volume operacional e múltiplos usuários potenciais; não quantificado (inferência).
- **Facilidade de abordagem comercial:** média — decisão mais estruturada e possível ERP já instalado; exige demonstração de ganho operacional (inferência).
- **Concorrentes e alternativas utilizadas:** ERPs com foco em atacado/distribuição (TOTVS e Omie declaram esses segmentos em sites oficiais), além de planilhas e pedidos por e-mail (hipótese).
- **Principais objeções (hipóteses):** "já tenho ERP", "integração é complexa", "meu processo de compras é diferente", "não quero duplicar cadastros".
- **Funcionalidades do Nexo Compras que resolvem essas dores:** cotações em volume, comparação de propostas, pedidos de compra, controle de entregas, indicadores e histórico de negociações.

### Segmento 4 — Autopeças

- **Problema que o sistema resolve:** muitos fornecedores, grande variedade de produtos, comparação de preços, compras recorrentes e controle de estoque (Item 6).
- **Frequência provável de utilização:** alta — reposição de catálogo e peças sob demanda (inferência).
- **Potencial de pagamento:** médio — depende do porte da loja e da rede (inferência).
- **Facilidade de abordagem comercial:** média — catálogo técnico e relacionamento com distribuidores estabelecidos (inferência).
- **Concorrentes e alternativas utilizadas:** portais de fornecedores, catálogos de fabricantes, WhatsApp/e-mail e ERPs genéricos (hipótese; nenhum uso específico confirmado nesta pesquisa).
- **Principais objeções (hipóteses):** "preço depende de código de peça e condição comercial", "já compro do distribuidor oficial", "estoque é controlado em outro sistema".
- **Funcionalidades do Nexo Compras que resolvem essas dores:** comparação de preços entre fornecedores, pedidos de compra, cadastro de fornecedores e histórico de negociações.

### Segmento 5 — Materiais de construção

- **Problema que o sistema resolve:** diversidade de fornecedores, variação de preços, cotações de materiais, compras por demanda e controle de pedidos (Item 6).
- **Frequência provável de utilização:** média a alta — cotações por obra, reforma ou reposição de estoque (inferência).
- **Potencial de pagamento:** médio a alto — varia conforme o valor das obras atendidas; não quantificado (inferência).
- **Facilidade de abordagem comercial:** média — a demanda é irregular e dependente de obra; exige acompanhamento (inferência).
- **Concorrentes e alternativas utilizadas:** cotação por e-mail/WhatsApp e planilhas (hipótese); TOTVS declara categoria "Construção" em seu site oficial.
- **Principais objeções (hipóteses):** "cada obra tem um preço diferente", "o cliente decidirá o fornecedor", "compro por telefone há anos".
- **Funcionalidades do Nexo Compras que resolvem essas dores:** cotação de materiais, comparação de propostas, pedidos de compra, aprovação e histórico de preços.

### Segmento 6 — Empresas de manutenção e prestação de serviços

- **Problema que o sistema resolve:** solicitações de serviços, ordens de serviço, cotações de materiais e mão de obra, comparação de propostas e controle de execução (Item 6).
- **Frequência provável de utilização:** média — ordens de serviço recorrentes e cotações por projeto/visita (inferência).
- **Potencial de pagamento:** médio a alto — varia com o número de ordens e contratos; não quantificado (inferência).
- **Facilidade de abordagem comercial:** média — é preciso entender o fluxo de execução antes de propor o sistema (inferência).
- **Concorrentes e alternativas utilizadas:** ordens em papel/planilhas, grupos de WhatsApp e ERPs com gestão de serviços, como TOTVS e Omie (sites oficiais).
- **Principais objeções (hipóteses):** "minha OS já é controlada em planilha", "cada serviço é único", "preciso de assinatura e fotos no lugar", "não quero mudar a rotina da equipe".
- **Funcionalidades do Nexo Compras que resolvem essas dores:** ordens de serviço (previstas no Item 6 e no Item 12), cotações de materiais e mão de obra, comparação de propostas, acompanhamento e relatórios/indicadores.

---

## 3. Ranking por potencial comercial

A ponderação abaixo é um **julgamento qualitativo**, usado para ordenar a prioridade de prospecção. Pesos: frequência de uso 30%, potencial de pagamento 25%, facilidade de abordagem 25%, aderência às funções do produto 20%. Notas de 1 a 5; não são medidas de mercado.

| Posição | Segmento | Frequência (30%) | Pagamento (25%) | Abordagem (25%) | Aderência (20%) | Nota ponderada | Justificativa |
|---:|---|---:|---:|---:|---:|---:|---|
| 1 | Distribuidoras | 5 | 5 | 3 | 5 | 4,65 | Maior volume de pedidos e negociação; maior potencial de ticket. Abordagem mais difícil por possível ERP existente. |
| 2 | Supermercados e mercadinhos | 5 | 4 | 4 | 5 | 4,55 | Frequência muito alta e aderência direta; independência decisória facilita contato. Bandeiras nacionais devem ser tratadas à parte. |
| 3 | Padarias e confeitarias | 5 | 3 | 5 | 4 | 4,25 | Facilidade de abordagem e reposição diária; menor potencial individual de pagamento. |
| 4 | Materiais de construção | 4 | 4 | 3 | 5 | 4,05 | Cotações por demanda com boa aderência; frequência irregular e decisão atrelada à obra. |
| 5 | Manutenção e prestação de serviços | 3 | 4 | 3 | 5 | 3,75 | Aderência forte a ordens de serviço; uso depende do fluxo de execução. |
| 6 | Autopeças | 4 | 3 | 3 | 4 | 3,55 | Muitos fornecedores e peças, mas catálogo técnico e contratos com distribuidores reduzem a aderência imediata. |

**Leitura comercial:** Distribuidoras e Supermercados empatam na prática (4,65 contra 4,55) e devem ser trabalhados em paralelo, com argumentos diferentes: volume/entregas para o primeiro; reposição e comparação de preços para o segundo. Padarias são o melhor segmento para validar rapidez de abordagem e mensagem. Materiais de construção e manutenção exigem demonstração por caso de uso (obra/ordem de serviço). Autopeças não deve ser descartado, mas merece qualificação mais rigorosa antes da demonstração.

---

## 4. Implicações para a base de prospecção (Item 7)

- A base `BASE_PROSPECCAO_RECIFE_RMR.csv` contém **100 empresas reais**, com telefone comercial listado publicamente em cada linha, distribuídas nos seis segmentos e nas oito cidades pedidas.
- Critério de lead adotado (conforme Item 7): **Lead A** para segmentos de maior aderência em empresas locais/independentes; **Lead B** para segmentos de aderência média ou necessidade não confirmada; **Lead C** para marcas nacionais/de rede com compras provavelmente centralizadas (inferência por nome comercial, não fato confirmado).
- O campo "Indícios de necessidade do sistema" registra **sempre inferência por perfil de segmento**, nunca necessidade confirmada em conversa. Isso evita transformar presença em diretório em cliente qualificado.
- Sites e Instagram foram preenchidos apenas quando publicados na fonte consultada; caso contrário, o valor é `Não listado publicamente na fonte`.
- Limite conhecido: o TeleListas.net é diretório público e permite "Clique aqui para informar erro nos dados desta empresa". Portanto, telefones e endereços devem ser reconfirmados no primeiro contato. Nenhuma mensagem foi enviada.

---

## 5. Pendências e recomendações

1. Validar as hipóteses de objeção com 5 a 10 conversas por segmento antes de fixar argumentos comerciais.
2. Confirmar, em conversa, quais sistemas as empresas já usam; isso definirá se o Nexo Compras é substituto ou complemento.
3. Enriquecer a base com sites e Instagram oficiais apenas quando a fonte pública confirmar o perfil comercial.
4. Não afirmar economia, economia potencial ou ROI sem dados reais de operação (Item 2 da missão).
