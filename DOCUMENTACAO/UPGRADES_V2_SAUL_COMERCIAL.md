# NEXO COMPRAS — UPGRADES V2: ESTRATÉGIA COMERCIAL, LANDING PAGE, PLANO 30/60/90 E ROTEIROS

| Campo | Valor |
|---|---|
| **Projeto** | Nexo Compras — Upgrades, Atualizações, Modernização Visual e Expansão Comercial |
| **Branch** | `feat/nexo-upgrades-expansao` |
| **Fase** | Fase 2 — Estratégia Comercial, Landing Page (Seção 4.2), Materiais da Planilha Comercial (Seções 5.5 a 5.9) |
| **Responsável** | Saul Goodman (Marketing & Growth Specialist) |
| **Revisor / Coordenador** | Nick Fury (CTO) |
| **Data** | 02/12/2026 |
| **Fontes inspecionadas** | `DOCUMENTACAO/RELATORIO_SAUL_MARKETING_E_PROSPECCAO.md`, `NEXO-COMPRAS/landing-page/index.html`, `DOCUMENTACAO/UPGRADES_V2_DESIGN_SYSTEM_EDNA.md`, `DOCUMENTACAO/RELATORIO_SHERLOCK_SEGMENTOS_E_MERCADO.md`, `DOCUMENTACAO/RELATORIO_BRUCE_MONETIZACAO_E_PLANOS.md` |

> [!CAUTION]
> **REGRA ABSOLUTA DE INTEGRIDADE COMERCIAL:**
> Este documento **não contém** depoimentos fictícios, número de clientes inventado, percentuais de economia média simulados como reais ou promessas de retorno financeiro garantido. Todas as metas sugeridas e frequências/objeções por segmento sem medição primária estão **explicitamente rotuladas como hipóteses comerciais** a serem validadas em campo. Nenhuma mensagem real foi disparada e nenhum código foi alterado nesta etapa.

---

## 1. AUDITORIA DA LANDING PAGE ATUAL (`NEXO-COMPRAS/landing-page/index.html`)

A inspeção do arquivo atual `NEXO-COMPRAS/landing-page/index.html` (16 linhas minificadas, com `styles.css`, `config.js`, `script.js`, `privacy.html`, `terms.html`) identificou **7 lacunas objetivas** em relação à especificação da Fase 2 (Seção 4.2) e ao Design System V2 (`UPGRADES_V2_DESIGN_SYSTEM_EDNA.md`):

| # | Ponto Avaliado | Estado Atual Observado em `index.html` | Lacuna / Ajuste Necessário na Fase 2 |
|---|---|---|---|
| **1** | **Fluxo "Como funciona"** | Possui apenas 4 cards genéricos (`01 Cotação`, `02 Mapa comparativo`, `03 Decisão`, `04 Pedido e economia`) dentro de `#como-funciona`. | Estruturar a seção **Como funciona em 7 passos** claros, cobrindo do cadastro/SINc ao acompanhamento de pedidos e indicadores. |
| **2** | **Demonstração com capturas reais** | O hero usa apenas um mockup CSS abstrato (`.dash`) e `#como-funciona` usa cards só com texto. **Não há capturas reais do sistema.** | Substituir por seção dedicada de **Demonstração com capturas reais** (telas reais anonimizadas/dados de exemplo: Cotação, Mapa Comparativo, Pedido modelo DANFE, Economias/Indicadores, Portal do Fornecedor). |
| **3** | **Segmentos atendidos** | Lista apenas 6 pílulas (`Supermercados e mercadinhos`, `Padarias e confeitarias`, `Distribuidoras e atacados`, `Autopeças e oficinas`, `Materiais de construção`, `Manutenção e serviços`). | Expandir a cobertura visual e de copy para os **13 segmentos prioritários da Fase 2** (Mercadinhos, Minimercados, Padarias, Delicatessens, Açougues, Hortifrutis, Pequenos Supermercados, Autopeças, Materiais de Construção, Ferramentas, Pet Shops, Agropecuárias e Distribuidoras), mantendo serviços/manutenção quando aplicável. |
| **4** | **Formulário comercial (`#demo`)** | Possui **7 campos** (`nome`, `empresa`, `segmento`, `cidade`, `whatsapp`, `fornecedores`, `dificuldade`) + checkbox LGPD + honeypot. Botão diz `"SOLICITAR DEMONSTRAÇÃO →"`. Nota `#form-status` informa que a captação online está desativada. | Ajustar para exatamente **6 campos comerciais** + checkbox LGPD + honeypot, alterar o botão para **"Quero conhecer o Nexo Compras"** e integrar o endpoint de recebimento antes de publicar tráfego. |
| **5** | **FAQ** | Possui **6 perguntas** (ERP, sincronização, separação por empresa, demonstração, implantação, condições comerciais). | Adicionar a **7ª pergunta obrigatória** (acesso e custo para os fornecedores responderem via Portal/Link do Fornecedor) e padronizar as 7 respostas. |
| **6** | **Identidade visual (Design System V2)** | Paleta anterior da LP não segue os tokens V2 definidos em `UPGRADES_V2_DESIGN_SYSTEM_EDNA.md`. | Aplicar Hero em `--navy-base` (`#0B1120`), acentos em `--blue-primary` (`#2563EB`) e CTA principal em `--green-emerald` (`#10B981`). |
| **7** | **Ordem e estrutura das 8 seções** | Mistura Benefícios, Funcionalidades, Tabela Comparativa e Integração em blocos separados fora da sequência enxuta de 8 seções. | Consolidar na arquitetura exata das **8 seções obrigatórias** da Seção 4.2 para maximizar clareza e conversão. |

---

## 2. COPY E ESTRUTURA DA LANDING PAGE DE CONVERSÃO (8 SEÇÕES OBRIGATÓRIAS — SEÇÃO 4.2)

### Seção 1 — Apresentação Principal (Hero)
- **Eyebrow:** `GESTÃO INTELIGENTE DE COMPRAS B2B`
- **Headline (H1):** `Menos tempo fazendo cotações, mais controle e economia nas suas compras.`
- **Subtítulo:** `Centralize solicitações, receba propostas de fornecedores por um link simples, compare preços lado a lado e acompanhe pedidos e ordens de serviço em um só lugar — sem precisar trocar seu ERP.`
- **CTA Primário (Botão `--green-emerald`):** `Quero conhecer o Nexo Compras` *(ancora em `#demo`)*
- **CTA Secundário (Botão ghost):** `Ver como funciona em 7 passos` *(ancora em `#como-funciona`)*
- **Microcopy de apoio abaixo dos botões:** `Demonstração prática guiada para a realidade do seu negócio. Sem compromisso.`
- **Apoio visual:** Captura real em destaque (ou composição limpa com tela real de Mapa Comparativo de Propostas com dados ilustrativos rotulados).

### Seção 2 — Problemas (Dores Reais de Quem Compra)
- **Eyebrow:** `O DESAFIO DO DIA A DIA`
- **Título (H2):** `Sua empresa ainda perde horas juntando preços em planilhas e conversas de WhatsApp?`
- **Subtítulo:** `Quando cada fornecedor responde de um jeito, o comprador gasta mais tempo organizando informações do que negociando melhores condições.`
- **4 Cards de Problema:**
  1. **Cotações fragmentadas:** `Pedidos de preço espalhados entre áudios, mensagens soltas, e-mails e ligações difíceis de cobrar.`
  2. **Comparação manual lenta:** `Horas digitando valores em planilhas para tentar colocar preço, prazo e frete na mesma tabela.`
  3. **Falta de histórico confiável:** `Quando um comprador se ausenta ou troca de aparelho, o histórico de preços pagos e condições negociadas se perde.`
  4. **Pedidos sem rastreabilidade:** `Dificuldade para saber o que já foi cotado, aprovado, convertido em pedido de compra ou entregue pelo fornecedor.`

### Seção 3 — Como Funciona em 7 Passos (`#como-funciona`)
- **Eyebrow:** `FLUXO SIMPLES E RASTREÁVEL`
- **Título (H2):** `Como o Nexo Compras funciona na prática, em 7 passos`
- **Subtítulo:** `Da necessidade de compra ao pedido aprovado, com integração opcional ao seu ERP atual via SINc.`

| Passo | Título | Copy Descritiva |
|---|---|---|
| **01** | **Cadastre ou sincronize seus itens** | Importe ou mantenha seu catálogo atualizado com o sincronizador **SINc**, que lê os dados do seu ERP local sem alterar o banco de dados atual. |
| **02** | **Monte a cotação em minutos** | Selecione os produtos ou serviços necessários, defina quantidades, prazos desejados e escolha os fornecedores participantes. |
| **03** | **Envie um link direto ao fornecedor** | Cada fornecedor recebe um link exclusivo de acesso ao Portal do Fornecedor para preencher preços e condições direto do navegador ou celular — sem instalar nada. |
| **04** | **Receba propostas padronizadas** | As respostas chegam estruturadas automaticamente no sistema, eliminando redigitação de orçamentos enviados por foto, áudio ou PDF solto. |
| **05** | **Compare tudo lado a lado** | Visualize o mapa comparativo com preço unitário, condições de pagamento, prazo de entrega e observações para decidir com critério. |
| **06** | **Gere o Pedido de Compra ou OS** | Com a proposta aprovada, gere o Pedido de Compra (ou Ordem de Serviço) formal com um clique e acompanhe o status de entrega. |
| **07** | **Acompanhe Economias e Indicadores** | Consulte relatórios operacionais, economias registradas nas negociações concluídas e indicadores de resposta dos fornecedores. |

### Seção 4 — Segmentos Atendidos (`#segmentos`)
- **Eyebrow:** `FEITO PARA QUEM COMPRA COM FREQUÊNCIA`
- **Título (H2):** `Solução pensada para empresas com compras recorrentes e múltiplos fornecedores`
- **Subtítulo:** `Veja os segmentos que mais se beneficiam de um processo de cotação e pedidos organizado:`
- **Grade de 13 Segmentos (com ícone discreto e micro-descrição da dor atendida):**
  1. **Mercadinhos** — Reposição ágil de giro diário e comparação rápida entre distribuidores.
  2. **Minimercados** — Controle de mix variado sem depender de planilhas manuais.
  3. **Padarias** — Cotação frequente de farinhas, laticínios, insumos e embalagens.
  4. **Delicatessens** — Gestão organizada de fornecedores especializados e itens perecíveis.
  5. **Açougues** — Acompanhamento de variações de preço e histórico de cortes e insumos.
  6. **Hortifrutis** — Agilidade para cotar itens com alta oscilação e múltiplos fornecedores.
  7. **Pequenos Supermercados** — Padronização de compras entre setores e controle de pedidos.
  8. **Autopeças** — Organização de cotações para catálogos extensos e reposição contínua.
  9. **Materiais de Construção** — Comparativo claro para itens básicos, acabamentos e compras por demanda.
  10. **Ferramentas** — Histórico de fornecedores, prazos e condições comerciais por marca.
  11. **Pet Shops** — Controle de reposição de rações, acessórios e medicamentos veterinários.
  12. **Agropecuárias** — Cotações recorrentes de insumos, nutrição animal e itens sazonais.
  13. **Distribuidoras** — Alto volume de cotações, rastreabilidade de pedidos e visão de economias.
  *(Nota de rodapé da seção: "Também atende empresas de manutenção e prestação de serviços por meio do módulo de Solicitações e Ordens de Serviço.")*

### Seção 5 — Demonstração com Capturas Reais (`#demonstracao`)
- **Eyebrow:** `POR DENTRO DO SISTEMA`
- **Título (H2):** `Conheça as telas reais do Nexo Compras`
- **Subtítulo:** `Interface limpa e objetiva para compradores e fornecedores. Imagens reais do sistema utilizando apenas dados ilustrativos de demonstração.`
- **5 Blocos de Captura Real (a serem alimentados com screenshots reais da aplicação):**
  1. **Tela 1 — Gestão de Cotações:** *Legenda:* "Criação e acompanhamento de cotações por status, prazo e fornecedores convidados." (`alt="Tela real de listagem e criação de cotações do Nexo Compras com dados ilustrativos"`)
  2. **Tela 2 — Portal do Fornecedor (Link Seguro):** *Legenda:* "Visão simples que o fornecedor acessa pelo navegador ou celular para enviar sua proposta sem login complexo." (`alt="Tela real do Portal do Fornecedor para preenchimento de preços"`)
  3. **Tela 3 — Mapa Comparativo de Propostas:** *Legenda:* "Comparação lado a lado de preços, prazos e condições para apoiar a escolha do comprador." (`alt="Tela real do mapa comparativo de propostas no Nexo Compras"`)
  4. **Tela 4 — Pedido de Compra (Visualização Estruturada / Padrão DANFE):** *Legenda:* "Documento formal do pedido com itens, totais, fornecedor e acompanhamento de status." (`alt="Tela real do Pedido de Compra estruturado no Nexo Compras"`)
  5. **Tela 5 — Economias e Indicadores:** *Legenda:* "Separação clara entre relatórios operacionais, economia registrada após negociação e desempenho de fornecedores." (`alt="Tela real dos painéis de Economias e Indicadores do Nexo Compras"`)

### Seção 6 — Formulário Comercial (`#demo`)
- **Eyebrow:** `DEMONSTRAÇÃO PERSONALIZADA`
- **Título (H2):** `Veja como o Nexo Compras se adapta à rotina da sua empresa`
- **Subtítulo:** `Preencha os 6 campos abaixo para agendar uma apresentação prática de 15 a 20 minutos com nossa equipe.`
- **Especificação exata dos 6 Campos Obrigatórios:**
  1. **Nome completo** (`name="nome"`, `type="text"`, obrigatório)
  2. **Nome da empresa** (`name="empresa"`, `type="text"`, obrigatório)
  3. **Segmento de atuação** (`name="segmento"`, `<select>` obrigatório com as 13 opções: `Mercadinho`, `Minimercado`, `Padaria`, `Delicatessen`, `Açougue`, `Hortifruti`, `Pequeno Supermercado`, `Autopeças`, `Materiais de Construção`, `Ferramentas`, `Pet Shop`, `Agropecuária`, `Distribuidora`, `Manutenção/Serviços`, `Outro`)
  4. **Cidade e UF** (`name="cidade"`, `type="text"`, placeholder `Recife, PE`, obrigatório)
  5. **WhatsApp comercial (com DDD)** (`name="whatsapp"`, `type="tel"`, placeholder `(81) 99999-9999`, obrigatório)
  6. **Principal desafio nas compras hoje** (`name="dificuldade"`, `<select>` obrigatório: `Muito tempo gasto montando cotações`, `Dificuldade para comparar preços de fornecedores`, `Falta de controle de pedidos e entregas`, `Perda de histórico de negociações`, `Integrar compras sem trocar o ERP`, `Outro`)
- **Proteção e LGPD:**
  - Campo oculto anti-spam (`honeypot`).
  - Checkbox obrigatório de consentimento LGPD: *"Concordo em receber contato da equipe Nexo Compras para agendamento de demonstração, conforme o Aviso de Privacidade."*
- **Texto exato do botão de envio:** `Quero conhecer o Nexo Compras`
- **Fallback visível:** Link direto para atendimento via WhatsApp comercial (`https://wa.me/81985747810`).

### Seção 7 — FAQ com as 7 Perguntas Obrigatórias (`#faq`)
- **Eyebrow:** `PERGUNTAS FREQUENTES`
- **Título (H2):** `Tire suas dúvidas sobre o Nexo Compras`

1. **Preciso trocar meu ERP atual para usar o Nexo Compras?**
   *Resposta:* Não. O Nexo Compras pode operar de forma independente ou integrado ao seu ERP atual por meio do sincronizador **SINc**, que atua em modo de leitura controlada conforme a compatibilidade do conector habilitado, sem alterar o banco de dados do seu ERP.
2. **Meus fornecedores precisam pagar ou instalar algum aplicativo para responder às cotações?**
   *Resposta:* Não. O fornecedor recebe um link seguro e exclusivo para acessar o Portal do Fornecedor direto do navegador do computador ou celular, sem precisar pagar licença nem baixar aplicativo.
3. **Como funciona a sincronização via SINc?**
   *Resposta:* O SINc realiza sincronização incremental de cadastros (como produtos e fornecedores) a partir do seu ambiente local para o Nexo Compras, evitando redigitação. Na demonstração, nossa equipe verifica a compatibilidade com o seu sistema atual.
4. **Meus dados e cotações ficam separados de outras empresas?**
   *Resposta:* Sim. O Nexo Compras utiliza arquitetura multiempresa com isolamento de dados, contas e permissões específicas por empresa.
5. **O sistema atende apenas compra de produtos ou também serviços?**
   *Resposta:* Atende ambos. Além do fluxo completo de cotações e pedidos de compra de produtos, o sistema conta com módulo de solicitações e ordens de serviço para empresas que contratam manutenção ou prestação de serviços.
6. **Como funciona a demonstração e quanto tempo leva?**
   *Resposta:* É uma conversa prática de 15 a 20 minutos, online ou presencial (em Recife e RMR), na qual entendemos sua rotina de compras e mostramos o fluxo real do sistema aplicado ao seu segmento.
7. **Como são definidos os planos e o prazo de implantação?**
   *Resposta:* Os planos variam conforme o porte da operação (número de usuários, filiais, volume de cotações e necessidade de integração SINc). O prazo de implantação é avaliado junto com sua equipe após o diagnóstico inicial.

### Seção 8 — Rodapé (`<footer>`)
- **Bloco Marca:** Logo Nexo Compras + Tagline: `"Menos tempo fazendo cotações, mais controle e economia nas suas compras."`
- **Bloco Contato Comercial:** `Quero conhecer o Nexo Compras` (`#demo`) | `WhatsApp comercial` | `Instagram @nexocompras`
- **Bloco Navegação & Legal:** `Como funciona` (`#como-funciona`) | `Segmentos` (`#segmentos`) | `Perguntas frequentes` (`#faq`) | `Termos de Uso` (`terms.html`) | `Aviso de Privacidade` (`privacy.html`)
- **Linha de Copyright:** `© 2026 Nexo Compras. Todos os direitos reservados.`

---

## 3. MATERIAIS ESTRATÉGICOS PARA A PLANILHA `Nexo_Compras_Prospeccao_Comercial.xlsx`

### 3.1. ABA 2 — Análise Comercial por Segmento (13 Segmentos)

> [!NOTE]
> **Nota de evidência:** A existência real de empresas desses segmentos em Recife/RMR foi verificada em fonte pública (TeleListas.net) no estudo de Sherlock Holmes (`RELATORIO_SHERLOCK_SEGMENTOS_E_MERCADO.md`). As colunas de **Frequência de cotação**, **Possíveis objeções** e **Potencial de aderência** são **hipóteses operacionais e inferências qualitativas** para orientar a abordagem comercial — devem ser confirmadas em conversa com cada prospect.

| Segmento | Necessidades de Compras | Frequência de Cotação *(Hipótese a validar)* | Dores Operacionais | Possíveis Objeções *(Hipóteses)* | Funcionalidades Mais Relevantes | Argumentos Comerciais | Potencial de Aderência |
|---|---|---|---|---|---|---|---|
| **1. Mercadinhos** | Reposição contínua de mercearia, bebidas, limpeza, higiene e perecíveis com vários distribuidores. | **Hipótese:** Diária a semanal (alta frequência de giro). *(Validar em conversa)* | Cotar dezenas de itens pelo WhatsApp, comparar preços na mão e perder histórico do último preço pago. | "Já faço tudo pelo WhatsApp com meus vendedores", "Não tenho tempo para cadastrar tudo". | Cotações rápidas, Portal do Fornecedor, Mapa Comparativo, Pedido de Compra. | Ganhe agilidade na cotação semanal e compare ofertas lado a lado sem perder histórico de preços. | **Alto** — Compra recorrente e decisão rápida do dono/gerente. |
| **2. Minimercados** | Compra fracionada de itens de conveniência, bebidas, frios e produtos básicos de alto giro. | **Hipótese:** Semanal ou 2–3x por semana. *(Validar em conversa)* | Equipe enxuta acumulando atendimento e compras; cotações feitas às pressas sem comparar alternativas. | "Minha loja é pequena", "Compro sempre do mesmo distribuidor". | Criação rápida de cotação, comparação simples de propostas, histórico de fornecedores. | Mesmo com equipe enxuta, você cota com mais fornecedores no mesmo tempo e evita pagar mais caro por pressa. | **Alto** — Dor direta de falta de tempo do gestor. |
| **3. Padarias** | Farinha, fermento, laticínios, ovos, açúcar, frios, embalagens e insumos de produção diária. | **Hipótese:** Muito alta (diária a semanal, conforme perecibilidade). *(Validar em conversa)* | Oscilação frequente de preço de insumos (laticínios/farinha) e pedidos informais sem registro claro. | "Compro dos mesmos fornecedores de confiança", "Prefiro ligar ou mandar áudio". | Cotações recorrentes, histórico de preços por fornecedor, pedidos de reposição. | Compare rapidamente quando o preço dos insumos oscilar e mantenha histórico formal do que foi pedido e entregue. | **Alto** — Alta recorrência e fácil acesso ao decisor. |
| **4. Delicatessens** | Insumos de panificação/confeitaria fina, queijos, vinhos, frios, embalagens especiais e itens de café. | **Hipótese:** Semanal a quinzenal, com compras pontuais de reposição. *(Validar em conversa)* | Mix complexo com fornecedores especializados; dificuldade para comparar condições e prazos de entrega. | "Meus fornecedores são muito específicos", "Já controlo em planilha". | Mapa Comparativo (preço + prazo), cadastro de fornecedores, histórico de negociações. | Centralize fornecedores especializados em um único fluxo e compare não só preço, mas prazo e condições de entrega. | **Médio-Alto** — Mix variado exige organização de propostas. |
| **5. Açougues** | Carnes bovinas, suínas, aves, miúdos, temperos, embalagens, sacos a vácuo e insumos de limpeza. | **Hipótese:** Alta (semanal ou múltiplas vezes na semana para giro fresco). *(Validar em conversa)* | Forte variação de preço por quilo entre frigoríficos e distribuidores; negociação rápida por telefone sem registro. | "Preço da carne muda todo dia no telefone", "Fornecedor não vai preencher link". | Cotações ágeis, registro rápido de propostas, histórico de preços pagos por fornecedor. | Registre e compare cotações de frigoríficos/distribuidores rapidamente para proteger margem em um mercado de alta oscilação. | **Médio** — Requer validar se os frigoríficos respondem via link ou se o comprador lança a proposta. |
| **6. Hortifrutis** | Frutas, legumes, verduras, ovos e itens minimamente processados com múltiplos atacadistas/produtores. | **Hipótese:** Diária a 3x por semana (alta perecibilidade). *(Validar em conversa)* | Variação diária de preço e qualidade; compras urgentes sem comparativo organizado. | "Compro na Ceasa/atacado na hora", "Preço muda diariamente". | Histórico de fornecedores, registro comparativo rápido, controle de pedidos. | Organize fornecedores fixos (atacadistas/embalagens/secos) e tenha histórico claro de preços e entregas por fornecedor. | **Médio** — Forte para itens padronizados/embalagens e atacadistas fixos; menor aderência em compra presencial de balcão. |
| **7. Pequenos Supermercados** | Alto volume de SKUs (mercearia, açougue, padaria, FLV, limpeza) e dezenas de fornecedores ativos. | **Hipótese:** Diária / semanal por setor. *(Validar em conversa)* | Comprador sobrecarregado, ERP foca no PDV/fiscal mas cotação ainda é manual em Excel/WhatsApp. | "Meu ERP já tem módulo de compras", "Implantar outro sistema dá trabalho". | **SINc** (leitura do ERP), Cotações em lote, Portal do Fornecedor, Mapa Comparativo, Economias & Indicadores. | Não troque seu ERP: o SINc traz seu catálogo para o Nexo Compras para cotar muito mais rápido e medir economias reais. | **Alto** — Dor latente e maior capacidade de pagamento. |
| **8. Autopeças** | Grande variedade de códigos de peças (reposição automotiva, filtros, óleos, acessórios) e distribuidores. | **Hipótese:** Diária / contínua conforme demanda de balcão e estoque. *(Validar em conversa)* | Catálogo enorme, variação de marca/código e perda de tempo cotando a mesma peça em 3 ou 4 distribuidores. | "Depende de código/marca da peça", "Já compro no portal do distribuidor". | **SINc** (sincronização de catálogo), Cotações com observação/marca, Comparativo, Pedidos. | Sincronize seu catálogo via SINc, cote múltiplas marcas/fornecedores de uma vez e compare prazo de entrega e preço no mesmo mapa. | **Médio-Alto** — Grande ganho quando há múltiplos distribuidores independentes. |
| **9. Materiais de Construção** | Cimento, ferragem, hidráulica, elétrica, tintas, acabamentos e itens sob demanda de obra. | **Hipótese:** Semanal para reposição e diária/sob demanda para orçamentos de obra. *(Validar em conversa)* | Forte variação de preços por lote/obra, cotações longas por e-mail/WhatsApp e dificuldade de acompanhar entregas. | "Cada obra tem condição diferente", "Compro por telefone há anos". | Cotações por demanda, Portal do Fornecedor, Comparativo de prazos/frete, Pedidos. | Agilize cotações de listas extensas para obras ou estoque e compare frete, prazo e preço antes de fechar o pedido. | **Alto** — Listas grandes tornam o comparativo manual muito custoso. |
| **10. Ferramentas** | Ferramentas manuais, elétricas, EPIs, abrasivos, fixadores e reposição de marcas técnicas. | **Hipótese:** Semanal a quinzenal (reposição de linha e pedidos especiais). *(Validar em conversa)* | Muitas referências técnicas, comparação trabalhosa entre importadores/distribuidores e falta de histórico de última compra. | "Trabalhamos com tabelas fechadas de fábrica", "ERP já controla estoque". | Cadastro/SINc de produtos, histórico de preços por fornecedor, pedidos de compra, indicadores. | Consulte facilmente quanto pagou na última reposição e compare condições comerciais entre distribuidores concorrentes. | **Médio-Alto** — Aderência forte quando há concorrência entre distribuidores. |
| **11. Pet Shops** | Rações (cães/gatos), petiscos, medicamentos veterinários, higiene, acessórios e insumos de banho/tosa. | **Hipótese:** Semanal a quinzenal. *(Validar em conversa)* | Muitos distribuidores regionais com bonificações/prazos diferentes; compras feitas pelo dono entre outros afazeres. | "Compro direto do representante da marca", "Loja pequena não precisa". | Cotações rápidas, comparação de condições comerciais, controle de pedidos e entregas. | Compare preço líquido e prazo entre distribuidores e acompanhe pedidos para não faltar ração ou insumo de giro alto. | **Médio-Alto** — Fácil abordagem e dor real de gestão de tempo do dono. |
| **12. Agropecuárias** | Rações, suplementos, sementes, defensivos, ferramentas rurais, ferragens e itens veterinários. | **Hipótese:** Semanal a mensal (com picos sazonais). *(Validar em conversa)* | Mix amplo, fornecedores regionais/estaduais distintos e controle manual de pedidos em trânsito e frete. | "Negocio por safra/lote com representante", "Internet na região/equipe simples". | Cotações estruturadas, comparativo com frete/prazo, pedidos formais, histórico. | Tenha clareza do histórico de compras sazonais e compare propostas com frete e prazo antes de fechar lotes maiores. | **Médio-Alto** — Ticket médio de compra relevante justifica controle formal. |
| **13. Distribuidoras** | Alto volume de compras, múltiplos fornecedores/indústrias, negociações frequentes e controle rigoroso de margem. | **Hipótese:** Diária / contínua (múltiplos compradores ou alto giro). *(Validar em conversa)* | Alto volume de cotações, dificuldade de auditar economias obtidas pelos compradores e falta de indicadores de fornecedores. | "Já temos ERP robusto", "Integração é complexa", "Nosso fluxo é específico". | **SINc** (ERP), Cotações em volume, Portal do Fornecedor, **Economias**, **Indicadores**, Multi-usuários/filiais. | Integre via SINc sem mexer no ERP, dê velocidade ao time de compras e dê ao gestor visibilidade real de economias e desempenho de fornecedores. | **Muito Alto** — Maior volume, múltiplas licenças e maior potencial de retorno operacional. |

---

### 3.2. ABA 3 — Plano de Abordagem Consultiva por Segmento e Perguntas de Descoberta

#### A. As 6 Perguntas de Descoberta Obrigatórias (Para Todos os Segmentos)
Antes de apresentar telas ou falar de preço, o consultor deve investigar:
1. **Como solicita preços hoje?** *(WhatsApp individual, grupo, e-mail, ligação, portal?)*
2. **Quantos fornecedores costuma cotar por compra/semana?** *(Permite dimensionar o ganho de tempo real.)*
3. **Como registra e compara as propostas recebidas?** *(Planilha Excel, papel, memória, módulo do ERP?)*
4. **Como acompanha os pedidos após aprovar a compra?** *(Sabe o que está pendente, parcial ou atrasado?)*
5. **Quais são as principais dificuldades ou gargalos nesse processo hoje?** *(Tempo gasto, erro de digitação, perda de histórico, divergência na entrega?)*
6. **Quem é o decisor e quem opera as cotações no dia a dia?** *(Sócio/proprietário, gerente, comprador?)*

#### B. Estratégia Consultiva Específica por Segmento

| Grupo / Segmento | Ângulo de Entrada Consultiva | Pergunta-Gancho Específica do Segmento | Foco da Demonstração |
|---|---|---|---|
| **Mercadinhos / Minimercados / Pequenos Supermercados** | **Ganho de tempo na reposição + comparativo sem planilha.** Mostrar que o dono/comprador para de perder horas juntando preços de distribuidores no WhatsApp. | *"Quando chega a lista de reposição da semana, quanto tempo vocês gastam só cobrando e comparando preço entre os distribuidores?"* | Criação da cotação → Link do fornecedor → Mapa comparativo → Pedido. *(Se tiver ERP, destacar SINc).* |
| **Padarias / Delicatessens** | **Proteção contra oscilação de insumos + organização de pedidos.** Foco em ingredientes recorrentes e histórico de preços. | *"Quando farinha, queijo ou embalagem sobe de preço, vocês conseguem comparar rápido com outros fornecedores e ver quanto pagaram no mês passado?"* | Histórico de preços por item/fornecedor → Cotação rápida → Pedido de compra. |
| **Açougues / Hortifrutis** | **Agilidade de registro + controle de fornecedores fixos e embalagens.** Reconhecer a dinâmica rápida do setor sem forçar burocracia. | *"Além da compra diária de balcão, como vocês cotam e controlam os fornecedores fixos, embalagens e insumos da operação?"* | Cadastro de fornecedores → Cotação ágil → Histórico de preços pagos. |
| **Autopeças / Ferramentas** | **Catálogo amplo + integração SINc sem trocar o ERP.** Foco em não redigitar códigos e comparar prazos de entrega. | *"Com tantos códigos de peças/ferramentas, vocês conseguem aproveitar o cadastro do ERP atual na hora de cotar com vários distribuidores?"* | Sincronização SINc → Cotação com múltiplos fornecedores → Comparativo de preço e prazo. |
| **Materiais de Construção** | **Listas extensas e compras por demanda/obra.** Foco em comparar frete, prazo e preço total sem erro de planilha. | *"Quando entra uma lista grande de materiais ou reposição de obra, quanto tempo leva para montar o comparativo de preços com frete e prazo?"* | Importação/seleção de itens → Portal do Fornecedor → Mapa Comparativo → Pedido formal. |
| **Pet Shops / Agropecuárias** | **Organização do mix e condições comerciais (prazo/lote).** Foco em liberar o tempo do dono e evitar falta de giro. | *"Hoje vocês conseguem comparar facilmente não só o preço unitário das rações/insumos, mas também prazo e condição entre distribuidores?"* | Cotação estruturada → Comparativo de condições → Acompanhamento de pedidos. |
| **Distribuidoras** | **Escala, governança e indicadores de compras.** Foco em produtividade da equipe de compradores, SINc e painéis de Economias/Indicadores. | *"A diretoria hoje consegue medir facilmente quanto o setor de compras economizou nas negociações e quais fornecedores respondem melhor às cotações?"* | Fluxo completo + SINc + **Economias** + **Indicadores de desempenho de fornecedores**. |

---

### 3.3. ABA 5 — Roteiros Comerciais Prontos (8 Momentos + Conformidade LGPD)

> [!IMPORTANT]
> **Conformidade LGPD obrigatória em todos os roteiros:**
> - **Zero disparo em massa / spam:** toda mensagem deve ser enviada manualmente/individualmente para contato comercial público (Google Meu Negócio, site, Instagram comercial, diretório público), citando o nome da empresa.
> - **Identificação clara:** informar sempre seu nome e o nome **Nexo Compras**.
> - **Opt-out imediato:** ao menor sinal de desinteresse ou pedido para não receber mensagens, agradecer cordialmente e marcar como `Não contatar` imediatamente.

#### Roteiro 1 — Primeiro Contato WhatsApp (com variações por segmento)

- **Variação A — Varejo Alimentar (Mercadinhos, Minimercados, Pequenos Supermercados, Padarias, Delicatessens, Açougues, Hortifrutis):**
  > Olá, [Nome/Equipe] da [Nome da Empresa], tudo bem? Aqui é [Seu Nome], do **Nexo Compras**.
  > Ajudamos [segmento, ex.: mercadinhos e padarias] a reduzir o tempo gasto cotando preços com vários fornecedores pelo WhatsApp, colocando todas as propostas lado a lado e mantendo o histórico dos pedidos sem depender de planilhas.
  > Hoje vocês já usam alguma ferramenta para organizar essas cotações ou fazem manualmente? Se fizer sentido, posso mostrar como funciona em 15 minutos.

- **Variação B — Autopeças, Ferramentas e Materiais de Construção:**
  > Olá, [Nome/Equipe] da [Nome da Empresa], tudo bem? Sou [Seu Nome], do **Nexo Compras**.
  > Trabalhamos com empresas de [segmento] que lidam com muitos itens e vários fornecedores, ajudando a cotar mais rápido, comparar preços e prazos lado a lado e acompanhar pedidos — inclusive integrando o catálogo do ERP atual via **SINc**, sem precisar trocar de sistema.
  > Como vocês organizam as cotações de reposição hoje?

- **Variação C — Pet Shops e Agropecuárias:**
  > Olá, [Nome/Equipe] da [Nome da Empresa], tudo bem? Aqui é [Seu Nome], do **Nexo Compras**.
  > Ajudamos lojas de [Pet Shop / Agropecuária] a organizar cotações de rações, insumos e acessórios entre diferentes distribuidores, comparando preços e prazos em um só lugar para facilitar a reposição.
  > Posso te perguntar como vocês fazem a comparação de preços dos fornecedores atualmente?

- **Variação D — Distribuidoras:**
  > Olá, [Nome/Equipe] da [Nome da Distribuidora], tudo bem? Aqui é [Seu Nome], do **Nexo Compras**.
  > Sabemos que em distribuidoras o volume de negociações é alto. Nossa plataforma centraliza cotações (com envio de link para o fornecedor responder sem instalar nada), compara propostas automaticamente, gera pedidos e separa **Economias** e **Indicadores** de fornecedores — podendo ler o catálogo do seu ERP via **SINc**.
  > Hoje vocês fazem esse processo de cotação dentro do ERP ou ainda apoiam em planilhas e WhatsApp?

#### Roteiro 2 — Ligação Comercial (Cold/Warm Call Consultiva — até 2 minutos)
- **Abertura:** *"Olá, [Nome/Atendente], bom dia/tarde! Aqui é [Seu Nome], do Nexo Compras. Estou falando com quem cuida das compras ou cotações com fornecedores na [Nome da Empresa]?"* *(Se não for, pedir o nome e o melhor horário/canal do responsável).*
- **Contexto (15 seg):** *"O motivo do contato é breve: nós ajudamos empresas de [segmento] aqui da região a parar de perder tempo montando cotações manualmente em planilha e WhatsApp. O sistema envia um link para os fornecedores e já monta o comparativo de preços automático."*
- **Pergunta de descoberta:** *"Só para eu não tomar seu tempo à toa: hoje vocês cotam com quantos fornecedores por semana e como comparam essas propostas?"*
- **Convite:** *"Pelo que você comentou, vale muito a pena você ver na prática em 15 minutos, sem compromisso. Prefere que eu te mande uma mensagem no WhatsApp para combinarmos um horário nesta semana?"*

#### Roteiro 3 — Visita Presencial (Recife e RMR)
- **Abordagem na recepção / balcão:**
  > "Bom dia/tarde! Meu nome é [Seu Nome], sou da **Nexo Compras**, uma plataforma voltada para agilizar cotações e pedidos de compra para [segmento]. O responsável pelas compras ou o gerente está por aí para uma conversa rápida de 3 minutos? Gostaria de deixar nosso cartão digital e entender se faz sentido mostrarmos a ferramenta."
- **Se o decisor atender (Diagnóstico rápido):** Aplicar 2 a 3 perguntas de descoberta (como cota hoje, quantos fornecedores, maior gargalo) e mostrar no celular/notebook apenas a tela do Mapa Comparativo com dados de exemplo.
- **Se o decisor não estiver:** *"Sem problema! Qual o nome dele(a) e o melhor horário para eu passar ou mandar um WhatsApp comercial?"* Deixar o cartão com QR Code para a Landing Page.

#### Roteiro 4 — Apresentação do Produto (Pitch de 3 min + Demo Guiada de 15–20 min)
- **Minuto 0–3 (Conexão com a dor):** Recapitular o que o cliente respondeu na descoberta (*"Você mencionou que gasta X horas juntando preços no WhatsApp e que falta histórico..."*).
- **Minuto 3–12 (Fluxo ao vivo em ambiente limpo de demonstração):**
  1. Mostrar cadastro/catálogo (explicar o **SINc** em 1 minuto se tiver ERP).
  2. Criar uma cotação de exemplo e mostrar o **Link do Fornecedor** (destacar que o fornecedor não instala nada).
  3. Mostrar o **Mapa Comparativo** e a aprovação gerando o **Pedido de Compra** (e citar **Ordens de Serviço** se aplicável).
  4. Mostrar rapidamente a separação entre **Relatórios**, **Economias** e **Indicadores**.
- **Minuto 12–18 (Dúvidas e Próximo Passo):** Validar aderência à rotina do cliente e alinhar se faz sentido avançar para avaliação/proposta comercial conforme o porte (nº de usuários, filiais e cotações).

#### Roteiro 5 — Agendamento de Demonstração (Confirmação e Lembretes)
- **Na hora do agendamento:**
  > Perfeito, [Nome]! Nossa demonstração prática do **Nexo Compras** ficou confirmada para **[Dia da semana], [Data] às [Horário]** [via Google Meet / presencial na empresa].
  > Duração prevista: 15 a 20 minutos, focada no fluxo de compras de [segmento]. Se quiser, já pode chamar também quem opera as cotações no dia a dia. Até lá!
- **Lembrete D-1 (um dia antes):**
  > Olá, [Nome], tudo bem? Passando apenas para confirmar nossa conversa de amanhã às **[Horário]** sobre o **Nexo Compras**. O horário continua bom para você?
- **Lembrete D-0 (2 horas antes, se online):**
  > Bom dia, [Nome]! Segue o link da nossa sala para a demonstração de hoje às **[Horário]**: [Link]. Nos vemos já!

#### Roteiro 6 — Follow-up (Cadência Sem Spam)
- **Follow-up Pós-Primeiro Contato (D+2):**
  > Olá, [Nome], tudo bem? Passando para saber se conseguiu ver minha mensagem anterior sobre como agilizar as cotações e pedidos da [Empresa]. Caso não seja você quem cuida dessa parte, poderia me indicar com quem falo?
- **Follow-up de Valor (D+5):**
  > Olá, [Nome]! Um ponto que costuma ajudar muito empresas de [segmento] é que seus fornecedores não precisam instalar nada nem pagar para responder às cotações no Nexo Compras — eles recebem apenas um link simples. Se quiser ver essa tela em 10 minutos esta semana, me avise qual horário fica melhor.
- **Follow-up Pós-Demonstração (D+2 após demo):**
  > Olá, [Nome]! Obrigado pelo tempo na nossa demonstração. Conseguiu avaliar internamente com a equipe os pontos que conversamos sobre [dor principal citada]? Fico à disposição para tirar qualquer dúvida técnica ou enviar a proposta alinhada ao porte de vocês.
- **Encerramento Elegante / Break-up (D+10 sem resposta):**
  > Olá, [Nome]. Como não tive retorno nos últimos dias, imagino que a rotina esteja bem corrida ou que o tema não seja prioridade agora. Vou encerrar os contatos por aqui para não incomodar. Se precisarem organizar cotações e pedidos no futuro, será um prazer ajudar. Bom trabalho!

#### Roteiro 7 — Tratamento de Objeções (Respostas Consultivas)
1. **"Já tenho ERP, não quero outro sistema."**
   > *"Perfeito! O Nexo Compras não foi feito para substituir seu ERP fiscal/PDV, e sim para resolver o gargalo das cotações e comparação de fornecedores que normalmente fica fora do ERP. Com o sincronizador **SINc**, podemos ler seu catálogo do ERP atual sem alterar seus dados."*
2. **"Já faço tudo em planilha e WhatsApp."**
   > *"É exatamente o cenário da maioria das empresas antes de estruturar as compras. O problema da planilha e do WhatsApp é o tempo gasto digitando propostas manualmente e o risco de perder o histórico se alguém sair ou trocar de celular. No Nexo Compras, o próprio fornecedor preenche os valores pelo link e o comparativo sai pronto."*
3. **"Compro sempre dos mesmos fornecedores, não preciso cotar."**
   > *"Mesmo comprando de parceiros fixos, os preços e prazos oscilam. Ter o processo registrado garante que você acompanhe a variação de custo ao longo dos meses, formalize os pedidos de compra e tenha histórico claro para negociar melhores condições quando precisar."*
4. **"Meus fornecedores são simples e não vão saber usar sistema."**
   > *"Pensamos exatamente nisso: o fornecedor não precisa criar conta complexa nem baixar aplicativo. Ele clica no link que você envia, digita os preços e prazos direto do celular ou computador e pronto."*
5. **"Estou sem tempo para implantar agora."**
   > *"Entendo perfeitamente — justamente por faltar tempo que vale automatizar o trabalho repetitivo de cotação. Nossa demonstração dura 15 minutos e a implantação começa pelo fluxo básico de cotações para não travar sua rotina."*
6. **"Está caro / estamos sem orçamento agora."**
   > *"Entendo. Antes de falar em valor fechado, vale comparar o custo mensal com as horas semanais que sua equipe gasta montando cotações na mão e com compras feitas sem comparativo de preço. Se fizer sentido, podemos avaliar o plano inicial mais enxuto para a operação de vocês."*

#### Roteiro 8 — Encerramento da Negociação (Fechamento ou Descarte Limpo)
- **Avanço para Fechamento (após validação na Demo):**
  > [Nome], com base no que validamos na demonstração ([número] usuários, [número] filiais e necessidade de [SINc/OS]), o plano mais indicado para a [Empresa] é o **[Nome do Plano]** — sem exceder o que vocês realmente precisam hoje. Posso formalizar a proposta com os detalhes de ativação e cronograma de início para alinharmos os próximos passos?
- **Encerramento com Pedido de Opt-out (LGPD):**
  > Sem problemas, [Nome]! Agradeço pela atenção e pelo retorno. Já marquei aqui para não enviar novas mensagens. Desejo muito sucesso para a [Empresa]!

---

## 4. PLANO DE AÇÃO COMERCIAL DE 30, 60 E 90 DIAS

> [!WARNING]
> **Rotulagem obrigatória (Regra de Veracidade):**
> Os números de atividade e conversão abaixo são **hipóteses operacionais de planejamento**, usadas para dimensionar esforço e criar critério de gestão. **Não são promessas nem garantias** de faturamento, número de clientes ou taxas de conversão. Os percentuais reais serão medidos após os primeiros 30 dias de operação.

### 4.1. Visão Consolidada por Ciclo (30 / 60 / 90 Dias)

| Horizonte | Objetivo Principal | Foco de Segmentos e Canais | Atividades-Chave | Metas Sugeridas *(Hipóteses Comerciais)* |
|---|---|---|---|---|
| **Dias 1–30**<br>*(Validação e Primeiros Pilotos)* | Validar abordagem comercial, ativar Landing Page V2 e realizar as primeiras demonstrações reais com foco em Recife e RMR. | **Canais:** WhatsApp individualizado, Visitas presenciais (Recife/RMR), Instagram orgânico.<br>**Segmentos prioritários:** Distribuidoras, Pequenos Supermercados, Mercadinhos e Padarias (Lead A da base do Sherlock). | 1. Publicar LP V2 com formulário de 6 campos e capturas reais.<br>2. Higienizar/confirmar contatos da base de 100 empresas de Recife/RMR.<br>3. Executar cadência de prospecção ativa (D+0, D+2, D+5, D+10).<br>4. Conduzir demos e registrar **todas** as objeções reais ouvidas.<br>5. Iniciar calendário editorial do Instagram. | • **Esforço (controlável):** 100 empresas abordadas no mês (25/semana); 100% dos follow-ups em dia; 30 posts no IG.<br>• **Hipótese de resultado a testar:** 15 a 25 respostas; 6 a 10 demos realizadas; 1 a 3 pilotos/clientes iniciais. |
| **Dias 31–60**<br>*(Otimização e Expansão de Segmentos)* | Ajustar scripts com base nas objeções reais dos primeiros 30 dias, expandir para novos segmentos e testar piloto de tráfego pago se LP/produto estiverem estáveis. | **Canais:** WhatsApp + Presencial + Instagram Direct + **Piloto Google Ads** (Rede de Pesquisa local Recife/RMR, condicionado à estabilidade técnica).<br>**Segmentos:** Incluir Materiais de Construção, Autopeças, Ferramentas, Pet Shops e Agropecuárias. | 1. Revisar scripts que tiveram menor taxa de resposta no mês 1.<br>2. Expandir base qualificada para mais 100 empresas em Recife/RMR e cidades vizinhas.<br>3. Ativar campanha piloto de Google Ads com orçamento diário controlado e palavras negativas.<br>4. Refinar pitch de integração SINc conforme sistemas ERPs mais encontrados no campo. | • **Esforço (controlável):** 120 novos contatos ativos + gestão de leads inbound da LP/Ads.<br>• **Hipótese de resultado a testar:** 10 a 15 demos realizadas; 3 a 5 propostas enviadas; 2 a 4 novos clientes pagantes acumulados. |
| **Dias 61–90**<br>*(Consolidação e Escala Controlada)* | Consolidar funil previsível, calcular CAC/CPL real dos primeiros 60 dias e estruturar expansão para outros polos de PE/Nordeste. | **Canais:** Foco nos 2 canais com menor CPL/melhor conversão observados nos Dias 1–60 + indicação de clientes ativos.<br>**Segmentos:** Foco nos 3 segmentos com maior taxa de conversão real observada. | 1. Auditar taxa de conversão real de cada etapa do funil (Contato → Demo → Proposta → Cliente).<br>2. Documentar os primeiros casos reais de uso (somente com autorização formal do cliente).<br>3. Concentrar verba de Ads e tempo comercial nos segmentos mais rentáveis.<br>4. Planejar expansão geográfica remota. | • **Esforço (controlável):** Ritmo sustentável semanal de 30–40 novos contatos + inbound.<br>• **Hipótese de resultado a testar:** Funil com taxas reais medidas; definição do CAC real; base inicial recorrente validada para escala. |

### 4.2. Responsáveis, Cronograma Semanal e Ritual de Acompanhamento

| Papel | Responsabilidade no Plano 30/60/90 |
|---|---|
| **Comercial / Prospecção** | Execução diária dos roteiros (WhatsApp, Ligação, Presencial), atualização da planilha `Nexo_Compras_Prospeccao_Comercial.xlsx`, condução das demos e follow-ups. |
| **Marketing / Conteúdo** | Publicação do calendário no Instagram, gestão da Landing Page V2, configuração de eventos de conversão e análise do piloto de Google Ads. |
| **Produto / Implantação (SINc)** | Apoio técnico em validações de compatibilidade de ERP durante a fase de Avaliação do funil e onboarding dos primeiros clientes. |

**Cadência de Acompanhamento (Toda Sexta-feira — 30 minutos):**
1. Atualizar os **10 Indicadores Comerciais** (Leads identificados, Qualificados, Contatos feitos, Respostas, Demos agendadas, Demos realizadas, Propostas enviadas, Clientes convertidos, MRR ativo, Motivos de perda).
2. Revisar taxa de avanço entre etapas para identificar gargalos (ex.: *muitas respostas mas poucas demos* = ajustar convite; *muitas demos mas poucas propostas* = ajustar qualificação ou aderência).
3. **Critério de passagem de ciclo (Gates):**
   - **Gate Dia 30 → Dia 60:** Só ligar Google Ads se (a) LP V2 estiver publicada com formulário funcionando, (b) estabilidade técnica de produção validada e (c) scripts já testados em pelo menos 50 abordagens manuais.
   - **Gate Dia 60 → Dia 90:** Só ampliar orçamento ou expandir região se o processo de onboarding/SINc dos primeiros clientes estiver fluido e o motivo de perda principal estiver mapeado.

---

## 5. ESTRATÉGIA DE DEMONSTRAÇÃO E RECOMENDAÇÕES DE CANAIS DE AQUISIÇÃO

### 5.1. Estratégia de Demonstração (15–20 Minutos — Sem Improviso)
1. **Pré-Demonstração (5 min antes):**
   - Abrir ambiente de demonstração limpo, **exclusivamente com dados fictícios/ilustrativos** (nunca expor dados de outros clientes ou tenants).
   - Ter pré-carregados 5 a 10 itens compatíveis com o segmento do prospect (ex.: insumos de padaria se for padaria; peças se for autopeças).
2. **Durante a Demonstração (Roteiro em 4 Atos):**
   - **Ato 1 (3 min):** Validar as 6 perguntas de descoberta — ouvir antes de mostrar tela.
   - **Ato 2 (6 min):** Mostrar o "momento uau": criação da cotação → link do Portal do Fornecedor aberto em outra aba (mostrando simplicidade) → preenchimento → atualização automática no **Mapa Comparativo**.
   - **Ato 3 (4 min):** Converter em **Pedido de Compra** (e mostrar módulo de **Serviços/OS** se aplicável) + mostrar rapidamente **Economias** e **Indicadores**.
   - **Ato 4 (3 min):** Tirar dúvida de ERP (**SINc**) e alinhar próximo passo concreto (avaliação técnica ou envio de proposta).
3. **Pós-Demonstração (até 2 horas depois):**
   - Enviar resumo objetivo no WhatsApp com os 3 pontos validados e a data combinada para retorno/proposta.

### 5.2. Recomendações de Canais de Aquisição (Prioridade Progressiva)

| Prioridade | Canal | Papel na Estratégia | Recomendação Prática |
|---|---|---|---|
| **1ª (Imediata)** | **WhatsApp Comercial Consultivo + Presencial (Recife/RMR)** | Geração rápida de conversas reais e feedback direto de objeções sem custo de mídia. | Usar a base qualificada do Sherlock (`Lead A` primeiro), respeitando cadência anti-spam e LGPD. Combinar rotas presenciais por polo comercial com pré-aquecimento por WhatsApp. |
| **2ª (Contínua)** | **Instagram Orgânico (`@nexocompras`) + Direct** | Construção de autoridade visual, educação sobre dores de cotação e prova visual das telas reais. | Manter os 8 Destaques atualizados e usar o Direct apenas de forma consultiva após interação genuína com perfis ativos. |
| **3ª (Conversão)** | **Landing Page V2 Independente** | Hub central de conversão para todos os canais (bio do IG, QR Code presencial, links de WhatsApp e futuro tráfego pago). | Garantir formulário com os 6 campos funcionando em backend/webhook, velocidade mobile e capturas reais do sistema antes de divulgar em escala. |
| **4ª (Condicionada)** | **Google Ads (Rede de Pesquisa Local)** | Captura de demanda ativa de quem já busca `"sistema para cotação de preços"` ou `"software para pedidos de compra"`. | **Não ativar antes do Gate Dia 30.** Iniciar apenas em Recife/RMR com orçamento-piloto controlado, correspondência de frase/exata e lista rigorosa de palavras negativas (`grátis`, `planilha`, `excel`, `download`, `curso`). |

---

## 6. PRÓXIMOS PASSOS PARA INTEGRAÇÃO COM A PLANILHA EXCEL

Este documento fornece integralmente o conteúdo estruturado para:
- **Seção 4.2** (atualização de `NEXO-COMPRAS/landing-page/index.html` na etapa de implementação);
- **Aba 2** (Análise comercial dos 13 segmentos), **Aba 3** (Plano de abordagem e 6 perguntas de descoberta) e **Aba 5** (8 roteiros comerciais prontos) da planilha `Nexo_Compras_Prospeccao_Comercial.xlsx`, que será consolidada em seguida com os leads reais levantados pelo Sherlock Holmes.
