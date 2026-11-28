# RELATÓRIO TÉCNICO DE UI/UX E IDENTIDADE VISUAL COMERCIAL
## Nexo Compras — Gestão Inteligente B2B

> **Responsável:** Edna Moda (UI/UX Designer)  
> **Revisores:** Nick Fury (CTO) e Saul Goodman (Comercial/Marketing)  
> **Prioridade:** P0  
> **Projeto:** Nexo Compras (`C:\Users\sergi\OneDrive\Desktop\pedido_compras`)  
> **Documento de Referência:** `DOCUMENTACAO/MISSAO_12_AGENTES_NEXO_COMPRAS.md` (Parte 2 — Item 2; Parte 3 — Item 8; Parte 5 — Item 12)  
> **Status:** CONCLUÍDO  

---

## 1. Sumário Executivo

Este documento consolida a entrega técnica de **UI/UX e Design de Produto** para a missão de expansão e correções do **Nexo Compras**. O trabalho abrange três frentes essenciais:

1. **Kit Completo de Identidade Visual e Redes Sociais (`marketing-assets/`):** Construção da marca comercial oficial, foto de perfil, 8 capas de destaques temáticos e templates editáveis para Feed e Stories no Instagram, todos desenvolvidos em SVG de alta precisão vetorial.
2. **Diretrizes de UX para Separação das 3 Telas Analíticas (Item 2):** Resolução do problema crítico em que `Relatórios`, `Economias` e `Indicadores` convergiam para a mesma tela. Definição estrita de rotas, títulos, breadcrumbs, paletas cromáticas diferenciadas, cards de métricas e regras de negócio para cálculo de economia (*saving real*).
3. **Arquitetura de Informação e Layout Responsivo da Landing Page Independente (Item 12):** Wireframes lógicos, hierarquia tipográfica, mapeamento de seções e formulário de captação de leads com validação e conformidade LGPD, projetado para celulares (320px–480px), tablets (768px–1024px) e desktops, sem alterar o código operacional do SaaS.

---

## 2. Ativos Visuais e Kit Instagram Criados (`DOCUMENTACAO/marketing-assets/`)

Todos os arquivos foram criados com código vetorial limpo, sem dependência de bibliotecas externas, compatíveis com renderizadores web e ferramentas de design (Figma, Illustrator, Inkscape).

| Arquivo SVG | Dimensões | Proporção | Finalidade Operacional |
|---|:---:|:---:|---|
| [`logo-comercial.svg`](marketing-assets/logo-comercial.svg) | 1080×1080 px | 1:1 | Logotipo comercial quadrado com símbolo, tipografia e assinatura: *"Nexo Compras · Gestão Inteligente"*. |
| [`foto-perfil-instagram.svg`](marketing-assets/foto-perfil-instagram.svg) | 1080×1080 px | 1:1 | Foto de perfil de alto impacto com o símbolo emblemático do Nexo, contraste escuro e safe-zone circular de 960px testada para mobile. |
| [`destaque-01-conheca.svg`](marketing-assets/destaque-01-conheca.svg) | 1080×1920 px | 9:16 | Capa do Destaque 1: **Conheça o Nexo** (Ícone: Estrela/Inovação). Apresentação da plataforma e missão. |
| [`destaque-02-cotacoes.svg`](marketing-assets/destaque-02-cotacoes.svg) | 1080×1920 px | 9:16 | Capa do Destaque 2: **Cotações** (Ícone: Balança comparativa de preços e prazos). |
| [`destaque-03-pedidos.svg`](marketing-assets/destaque-03-pedidos.svg) | 1080×1920 px | 9:16 | Capa do Destaque 3: **Pedidos** (Ícone: Prancheta com ordem de compra validada). |
| [`destaque-04-ordens-servico.svg`](marketing-assets/destaque-04-ordens-servico.svg) | 1080×1920 px | 9:16 | Capa do Destaque 4: **Ordens de Serviço** (Ícone: Engrenagem e ferramenta técnica). |
| [`destaque-05-integracao-erp.svg`](marketing-assets/destaque-05-integracao-erp.svg) | 1080×1920 px | 9:16 | Capa do Destaque 5: **Integração ERP** (Ícone: Nuvem sincronizada ao banco local SINc/Firebird). |
| [`destaque-06-beneficios.svg`](marketing-assets/destaque-06-beneficios.svg) | 1080×1920 px | 9:16 | Capa do Destaque 6: **Benefícios** (Ícone: Gráfico ascendente de economia e ROI). |
| [`destaque-07-demonstracao.svg`](marketing-assets/destaque-07-demonstracao.svg) | 1080×1920 px | 9:16 | Capa do Destaque 7: **Demonstração** (Ícone: Tela de software em ação / Play). |
| [`destaque-08-contato.svg`](marketing-assets/destaque-08-contato.svg) | 1080×1920 px | 9:16 | Capa do Destaque 8: **Contato** (Ícone: Balão de mensagem / WhatsApp comercial). |
| [`template-post-feed.svg`](marketing-assets/template-post-feed.svg) | 1080×1080 px | 1:1 | Template mestre de post de Feed, contendo card de contraste *"Manual vs Automatizado"*, manchete, estatística de economia e CTA comercial. |
| [`template-story.svg`](marketing-assets/template-story.svg) | 1080×1920 px | 9:16 | Template de Story com áreas de segurança superior (150px) e inferior (250px), card de enquete interativa, tópicos de valor e sticker de clique. |

### 2.1. Conceito do Logotipo e Paleta Cromática
O símbolo do **Nexo Compras** representa a união de três forças: **Comprador**, **Fornecedor** e **ERP**, interligados por um "nó" central de inteligência que agiliza a tomada de decisão.
- **Azul Primário (`#2563EB` / `#1D4ED8`):** Transmite solidez institucional, segurança corporativa e tecnologia.
- **Verde Esmeralda (`#10B981` / `#15803D`):** Representa o resultado final do cliente: **economia de custos (saving)**, aprovação e rentabilidade.
- **Azul Noturno (`#0B1120` / `#0F172A`):** Base neutra premium que destaca os elementos de interface e garante contraste superior a 12:1 (WCAG AAA).

---

## 3. Diretrizes de UI/UX: Separação de Relatórios, Economias e Indicadores (Item 2)

### 3.1. Diagnóstico do Problema da v1.0
Na versão anterior, os menus laterais direcionavam para a mesma rota ou utilizavam uma tela genérica com filtros sobrepostos. Isso causava três falhas graves de experiência:
1. **Sobrecarga Cognitiva:** O comprador não sabia se a tela servia para auditar compras passadas, ver o lucro obtido ou avaliar fornecedores.
2. **Cálculo Distorcido de Economia:** Propostas recusadas ou canceladas eram misturadas com compras efetivadas, gerando números falsos de saving.
3. **Falta de Títulos e Breadcrumbs Específicos:** O usuário perdia a referência espacial dentro do sistema.

### 3.2. Matriz de Arquitetura das 3 Telas Independentes

```mermaid
graph TD
  App[Menu Lateral Nexo Compras] --> R1["/relatorios (Operacional)"]
  App --> R2["/economias (Financeiro / Saving)"]
  App --> R3["/indicadores (Gestão / KPIs)"]
  
  R1 --> D1[Listagens, Auditoria, Filtros de Status, Exportação PDF/Excel]
  R2 --> D2[Saving Real Efetivado, Negociações Concluídas, Comparativo de Preço]
  R3 --> D3[Tempo Médio SLA, Taxa de Resposta, Ranking de Parceiros]
```

### 3.3. Especificação Detalhada por Rota

#### Tela 1: Relatórios Operacionais (`/relatorios`)
- **Foco Primário:** Operação, controle de fluxo e auditoria de compras.
- **Cor de Destaque:** Azul Primário (`#2563EB`).
- **Título da Tela:** `Relatórios Operacionais de Compras`
- **Subtítulo:** `Consulte o histórico detalhado de cotações, pedidos de compra e ordens de serviço por período e status.`
- **Breadcrumb:** `Nexo Compras › Relatórios › Operacional`
- **Cards de Métricas Superiores:**
  1. `Total de Pedidos Gerados` (Contagem absoluta no período).
  2. `Cotações Concluídas` (Processos finalizados com pedido emitido).
  3. `Ordens de Serviço Abertas` (Serviços em cotação ou execução).
  4. `Fornecedores com Pedidos Ativos` (Parceiros com entregas pendentes).
- **Conteúdo Central:**
  - Barra de filtros com busca textual, seleção de filial, seletor de período (datas início/fim) e status (`Todos`, `Em cotação`, `Aprovado`, `Cancelado`).
  - Tabela operacional rica com paginação: Código, Data, Filial, Tipo (Produto/Serviço), Fornecedor Vencedor, Valor Total, Status e Ação (`Visualizar Pedido`).
  - Botões de exportação destacados: `Exportar PDF` e `Exportar Excel (XLSX)`.

---

#### Tela 2: Economias e Saving Financeiro (`/economias`)
- **Foco Primário:** Inteligência financeira, demonstração do retorno sobre investimento (ROI) e economia de caixa.
- **Cor de Destaque:** Verde Esmeralda (`#10B981` / `#15803D`).
- **Título da Tela:** `Painel de Economia e Saving Financeiro`
- **Subtítulo:** `Acompanhe a economia real gerada em negociações concluídas em relação aos preços iniciais e orçados.`
- **Breadcrumb:** `Nexo Compras › Gestão Financeira › Economias`
- **Regra de Negócio Mandatória:**
  > **Atenção:** A economia real só deve ser contabilizada para **pedidos efetivamente contratados e concluídos**. Cotações canceladas, rejeitadas ou em andamento não entram no totalizador principal, podendo apenas figurar em cartão isolado como *"Economia Potencial em Aberto"*.
- **Cards de Métricas Superiores:**
  1. `Economia Total Realizada (R$)` (Diferença entre o preço de referência/maior proposta e o valor final contratado).
  2. `Taxa Média de Saving (%)` (Média ponderada do desconto conquistado).
  3. `Cotação com Maior Economia` (Destaque do processo com maior redução de custo em R$).
  4. `Economia Potencial em Negociação` (Estimativa das cotações ativas aguardando fechamento).
- **Conteúdo Central:**
  - Gráfico de linha/área demonstrando a evolução da economia mês a mês.
  - Tabela de Saving por Fornecedor: Fornecedor, Total Negociado (R$), Preço Inicial de Referência (R$), Preço Fechado (R$), Economia Absoluta (R$) e Percentual de Ganho.
  - Indicador de economia por categoria de produto (ex: Materiais de Limpeza, Alimentos, Manutenção).

---

#### Tela 3: Indicadores de Desempenho e SLA (`/indicadores`)
- **Foco Primário:** Eficiência do time de compras, agilidade dos fornecedores e indicadores de qualidade (SLA).
- **Cor de Destaque:** Âmbar (`#F59E0B`) e Roxo (`#8B5CF6`).
- **Título da Tela:** `Indicadores de Desempenho e Gestão (KPIs)`
- **Subtítulo:** `Monitore a produtividade do setor de compras, prazos de atendimento e eficiência dos fornecedores parceiros.`
- **Breadcrumb:** `Nexo Compras › Indicadores › Performance e Gestão`
- **Cards de Métricas Superiores:**
  1. `Tempo Médio de Fechamento` (Duração média desde a abertura da cotação até o pedido emitido — meta: < 24h).
  2. `Taxa de Resposta de Fornecedores` (% de fornecedores convidados que efetivamente enviaram proposta).
  3. `Cumprimento de Prazo de Entrega (OTD)` (% de pedidos entregues dentro da data combinada).
  4. `Índice de Cotações com Disputa` (% de processos com 3 ou mais propostas válidas recebidas).
- **Conteúdo Central:**
  - Gráfico de barras com volume mensal de cotações abertas vs concluídas.
  - Gráfico de distribuição do tempo médio de resposta por categoria.
  - Ranking de Fornecedores por SLA: Pontualidade de resposta, preço competitivo e índice de atendimento.
  - Quadro de gargalos operacionais (ex: cotações abertas há mais de 48h sem propostas suficientes).

---

## 4. Especificação da Landing Page Comercial Independente (Item 12)

A Landing Page deve ser implementada como uma aplicação web separada (ex: `marketing-landing-page/` em React/Vite, Next.js ou HTML estático moderno com Tailwind CSS), hospedada independentemente para garantir alta performance, SEO e não interferir no ambiente de produção do SaaS.

### 4.1. Arquitetura de Seções (12 Blocos Estruturados)

```mermaid
graph TD
  S1[1. Header Fixo & Nav] --> S2[2. Hero Section com Headline de Impacto]
  S2 --> S3[3. O Problema das Compras Manuais Dores Reais]
  S3 --> S4[4. Solução Nexo Compras & Benefícios de ROI]
  S4 --> S5[5. Funcionalidades Cotações, Pedidos, OS]
  S5 --> S6[6. Tabela Comparativa Manual vs Nexo]
  S6 --> S7[7. Integração ERP e Sincronizador SINc]
  S7 --> S8[8. Demonstração Visual das Telas Mockups]
  S8 --> S9[9. Segmentos Atendidos Varejo, Serviços, Dist.]
  S9 --> S10[10. Perguntas Frequentes FAQ]
  S10 --> S11[11. Formulário de Captura de Leads LGPD]
  S11 --> S12[12. Rodapé & Contatos Comerciais]
```

#### Seção 1: Header Fixo (Navegação & Conversão)
- **Logotipo comercial:** [`logo-comercial.svg`](marketing-assets/logo-comercial.svg).
- **Links de âncora:** `Como Funciona`, `Benefícios`, `Funcionalidades`, `Segmentos`, `FAQ`.
- **CTA Principal no Header:** Botão `Solicitar Demonstração` (fundo azul primário `#2563EB`, texto branco, altura 40 px, cantos arredondados 8 px).

#### Seção 2: Hero Section (Apresentação Principal)
- **Título de Impacto (H1):**  
  `Menos tempo fazendo cotações, mais economia nas suas compras!`
- **Subtítulo (Lead):**  
  `Organize fornecedores, compare propostas em segundos, acompanhe pedidos e elimine planilhas manuais na gestão de compras da sua empresa.`
- **Botões de Ação:**
  - Botão Primário: `Agendar Demonstração Gratuita ➔` (leva diretamente ao formulário).
  - Botão Secundário: `Ver Como Funciona (Vídeo de 2 min) ▷`.
- **Destaque Visual:** Mockup flutuante do mapa comparativo de cotações do Nexo Compras, com badges de *"Melhor Preço"* e *"Economia de 16,8%"*.

#### Seção 3: O Problema Real do Setor de Compras
- Cards com dores identificadas nos segmentos de supermercados, padarias e distribuidoras:
  - *Perda de tempo ligando e cobrando respostas no WhatsApp.*
  - *Dificuldade para cruzar propostas de 5 ou mais fornecedores em planilhas.*
  - *Falta de histórico de preços para saber se o produto subiu de verdade.*
  - *Compras emergenciais feitas com pressa e pagando mais caro.*

#### Seção 4: Benefícios Quantificáveis (ROI)
- Grade de 4 pilares com ícones destacados:
  - **-80% de tempo gasto:** Cotações disparadas para toda a carteira com 1 clique.
  - **Até 18% de redução de custos:** Concorrência saudável entre fornecedores e mapa de menores preços.
  - **Histórico 100% auditável:** Saiba quem comprou, de quem comprou e qual foi o desconto obtido.
  - **Zero digitação dupla:** Conexão direta com seu ERP local.

#### Seção 5: Principais Funcionalidades da Plataforma
- Abas interativas ou cartões visuais:
  - **Cotações Inteligentes:** Montagem rápida de listas, disparo automático e preenchimento direto pelos fornecedores em link seguro.
  - **Mapa Comparativo Automático:** O sistema destaca o menor preço por item, menor prazo e melhor condição de pagamento.
  - **Gestão de Pedidos e OS:** Emissão de pedidos formais de compra e ordens de serviço com controle de aprovação.
  - **Gestão da Carteira de Fornecedores:** Cadastro unificado, histórico de cotações e pontuação de atendimento.

#### Seção 6: Tabela Comparativa (Processo Manual vs Nexo Compras)

| Critério de Comparação | Processo Manual (Planilhas / WhatsApp) | Nexo Compras (Gestão Inteligente) |
|---|:---:|:---:|
| Tempo para cotar com 5 fornecedores | 4 a 8 horas de trabalho | **Menos de 15 minutos** |
| Comparação de preços | Digitação manual e cruzamento em planilhas | **Mapa comparativo gerado automaticamente** |
| Erros de preenchimento e valores | Frequentes por falha humana | **Zero erro: dados preenchidos pelo fornecedor** |
| Histórico de negociações passadas | Disperso em e-mails e conversas | **Armazenado e pesquisável com 1 clique** |
| Integração com o ERP de retaguarda | Redigitação manual de pedidos | **Sincronização automática via SINc** |

#### Seção 7: Integração ERP & Sincronizador Local (SINc)
- Explicação clara e tranquilizadora para diretores e técnicos de TI:
  - *"O Nexo Compras conecta-se ao banco de dados do seu sistema de gestão (Firebird, PostgreSQL, etc.) através do nosso agente local seguro, mantendo cadastros de produtos e pedidos sincronizados sem expor sua rede interna."*

#### Seção 8: Demonstração Visual das Telas
- Carrossel responsivo com capturas de tela e legendas explicativas das 3 telas principais (Cotação, Mapa Comparativo e Painel de Economias).

#### Seção 9: Segmentos de Clientes Atendidos
- Cartões dedicados aos 6 segmentos mapeados no plano comercial:
  1. *Supermercados e Mercadinhos* (volume alto de itens e giro rápido).
  2. *Padarias e Confeitarias* (insumos com alta variação de preço).
  3. *Distribuidoras e Atacados* (compras de giro e cotações contínuas).
  4. *Autopeças e Oficinas* (peças e compras fracionadas).
  5. *Lojas de Materiais de Construção* (compras pesadas e negociação de frete).
  6. *Empresas de Manutenção e Serviços* (cotação combinada de insumos e mão de obra).

#### Seção 10: Perguntas Frequentes (FAQ)
- Acordeão interativo com as 6 dúvidas mais comuns:
  1. *Preciso trocar de sistema para usar o Nexo Compras?* (Não, ele se integra ao seu ERP atual).
  2. *O meu fornecedor precisa pagar para responder cotações?* (Não, o acesso do fornecedor é gratuito).
  3. *Como funciona a demonstração?* (Apresentação online guiada de 20 minutos com dados do seu segmento).
  4. *Meus dados de compras ficam seguros?* (Sim, isolamento total por empresa e criptografia de ponta a ponta).
  5. *Quanto tempo leva para começar a usar?* (Instalação e treinamento concluídos no mesmo dia).
  6. *Como são os planos de contratação?* (Planos sob medida conforme o porte da sua empresa).

#### Seção 11: Formulário de Captação de Leads (Conversão Principal)
- **Título do Bloco:** `Veja na prática como economizar tempo e dinheiro nas compras da sua empresa.`
- **Subtítulo:** `Preencha o formulário abaixo para receber uma demonstração personalizada com um consultor especialista.`
- **Campos Estruturados:**
  1. `Nome completo` (Obrigatório / Texto).
  2. `Nome da empresa` (Obrigatório / Texto).
  3. `Segmento de atuação` (Dropdown: Supermercado, Padaria, Distribuidora, Autopeças, Construção, Serviços, Outro).
  4. `Cidade e Estado (UF)` (Obrigatório / Texto curto).
  5. `WhatsApp comercial com DDD` (Obrigatório / Máscara: `(00) 00000-0000`).
  6. `Quantidade aproximada de fornecedores` (Seleção: `Até 10`, `11 a 30`, `31 a 100`, `Mais de 100`).
  7. `Principal dificuldade hoje` (Seleção: `Falta de tempo para cotar`, `Preços altos sem comparativo`, `Dificuldade de controle de pedidos`, `Outra`).
  8. `Checkbox de consentimento LGPD:`  
     *"Concordo em receber contato da equipe Nexo Compras para agendamento da demonstração conforme a Política de Privacidade."*
- **Botão de Envio:**  
  `QUERO AGENDAR UMA DEMONSTRAÇÃO GRATUITA ➔` (Botão grande, fundo verde esmeralda `#10B981`, texto branco, altura 54 px).
- **Feedback Visual:** Modal imediato de sucesso: *"Obrigado! Recebemos sua solicitação. Nosso consultor entrará em contato pelo seu WhatsApp em até 2 horas úteis."*

#### Seção 12: Rodapé Institucional
- Links para Termos de Uso e Política de Privacidade.
- Link direto para o perfil do Instagram: `@nexocompras`.
- Botão flutuante de WhatsApp no canto inferior direito (`fixed bottom-6 right-6 z-50`).

---

### 4.2. Especificação de Layout Responsivo (Breakpoints)

A Landing Page deve manter fluidez e legibilidade absoluta em três faixas de resolução:

```text
+-----------------------+-------------------------+----------------------------+
| MOBILE (320px–480px)  | TABLET (768px–1024px)   | DESKTOP (1200px+)          |
+-----------------------+-------------------------+----------------------------+
| • Coluna única (1 col)| • Grid de 2 colunas     | • Grid de 3 e 4 colunas    |
| • Menu hambúrguer     | • Menu compacto         | • Menu de navegação aberto |
| • Fonte H1: 32px      | • Fonte H1: 44px        | • Fonte H1: 56px           |
| • Botões touch (48px) | • Botões padrão (44px)  | • Botões padrão (44px)     |
| • Tabelas em cards    | • Tabelas com scroll    | • Tabelas completas        |
| • Padding lateral:16px| • Padding lateral: 24px | • Container max: 1280px    |
+-----------------------+-------------------------+----------------------------+
```

1. **Celulares (320px a 480px):**
   - Todos os blocos organizam-se em pilha vertical única (`flex flex-col`).
   - O menu de navegação colapsa em gaveta lateral (drawer) ou menu expansível.
   - Os cards da tabela comparativa transformam-se em cartões individuais com swiper ou rolagem vertical.
   - Todos os inputs e botões possuem altura mínima de 44 px para garantir alvo de toque ergonômico no polegar.
   - Textos de título ajustam-se para evitar quebra de palavras órfãs.
2. **Tablets (768px a 1024px):**
   - Grades de 2 colunas para apresentação de benefícios e segmentos.
   - A Hero Section exibe headline à esquerda e imagem de mockup à direita com empilhamento suave em resoluções verticais.
3. **Desktops e Telas Largas (1200px+):**
   - Container centralizado com largura máxima de 1280 px (`max-w-7xl mx-auto`).
   - Grades de 3 a 4 colunas com microinterações de hover nos cards (elevação suave e borda iluminada em azul).

---

## 5. Próximos Passos e Integração com Outros Agentes

1. **Saul Goodman (Comercial / Marketing):**
   - Utilizar as capas e templates SVG em `marketing-assets/` para montar o perfil oficial do Instagram `@nexocompras`.
   - Implementar o calendário de postagens de 30 dias utilizando os layouts de Feed e Stories padronizados.
2. **Shuri e Tony Stark (Frontend Engineers):**
   - Configurar as rotas `/relatorios`, `/economias` e `/indicadores` no React Router com componentes desacoplados, implementando os títulos, breadcrumbs e cards detalhados na Seção 3.
   - Aplicar a trava de cálculo em `/economias` para somar apenas pedidos de cotações contratadas.
3. **Hermione Granger (Frontend / Landing Page):**
   - Construir o código da Landing Page Comercial independente na pasta `marketing-landing-page/` seguindo rigorosamente a estrutura das 12 seções e o formulário de captação especificados na Seção 4.
4. **Nick Fury (CTO):**
   - Consolidar as entregas e aprovar a transição para publicação dos materiais.

---
*Relatório emitido e assinado por Edna Moda — UI/UX Designer.*
