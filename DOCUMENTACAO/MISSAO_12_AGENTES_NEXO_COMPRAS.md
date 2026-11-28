# MISSÃO DOS 12 AGENTES — NEXO COMPRAS
## Correções de produção + estratégia de marketing, divulgação e prospecção comercial

**Coordenador geral:** Nick Fury  
**Projeto:** Nexo Compras  
**Objetivo:** corrigir os problemas identificados na aplicação, melhorar o controle de permissões e construir uma estratégia comercial para conquistar empresas que tenham necessidade real de automatizar cotações, pedidos de compra e ordens de serviço.

---

# PARTE 1 — ORGANIZAÇÃO DOS 12 AGENTES

Nick Fury deve atuar como coordenador geral, distribuindo tarefas, acompanhando o progresso, resolvendo conflitos entre agentes e validando as entregas.

| Agente | Função | Responsabilidade nesta missão |
|---|---|---|
| Nick Fury | Chief / CTO | Coordenar os 12 agentes e consolidar entregas |
| Hermione Granger | Product Manager | Requisitos, fluxos e experiência do cliente |
| Bruce Wayne | Financeiro | Planos comerciais, precificação e viabilidade |
| Edna Moda | UI/UX | Interface, navegação e identidade visual |
| Tony Stark | Backend | Correções de API e regras de negócio |
| Shuri | Frontend | Correções de telas, rotas e componentes |
| Spock | Database | Banco de dados, relacionamentos e integridade |
| Hank Pym | DevOps | Deploy, infraestrutura e monitoramento |
| Temperance Brennan | QA | Testes funcionais e regressão |
| Elliot Alderson | Cybersecurity | Segurança, autenticação e isolamento multiempresa |
| Saul Goodman | Marketing / Growth | Divulgação, vendas e prospecção |
| Sherlock Holmes | Research / Documentation | Pesquisa de mercado, concorrentes e documentação |

## Regras de coordenação

1. Nick Fury recebe esta missão e divide as tarefas.
2. Os agentes podem trabalhar em paralelo quando não houver conflito nos mesmos arquivos.
3. Cada agente deve apresentar seu diagnóstico antes de implementar alterações relevantes.
4. Agentes que modificarem o código devem informar os arquivos alterados.
5. Temperance Brennan deve testar as entregas de Tony Stark, Shuri e Spock.
6. Elliot Alderson deve revisar todas as alterações que envolvam permissões e dados de empresas.
7. Hank Pym somente deve publicar alterações após aprovação dos testes e autorização necessária.
8. Saul Goodman e Sherlock Holmes devem desenvolver a frente comercial em paralelo à equipe técnica.
9. Nick Fury deve revisar todas as entregas antes de considerá-las concluídas.

Não inventar resultados, clientes, métricas, depoimentos ou funcionalidades.

---

# PARTE 2 — CORREÇÕES DA APLICAÇÃO EM PRODUÇÃO

## 1. Corrigir botão "Enviar para fornecedor" nas cotações de serviços

<escape>URL:</escape> https://nexoscompras.com.br/servicos/29e23a56-09e8-43a1-b134-a79ff58ed89d

<text>**Responsáveis: Tony Stark, Shuri, Spock e Temperance Brennan.**</text>

Existe um problema no botão de envio da cotação para o fornecedor. Ao utilizar a opção, o botão não executa corretamente a ação esperada.

### Investigar

- Evento `onClick` do botão.
- Função responsável pelo envio.
- Validação dos dados da cotação.
- Identificação dos fornecedores selecionados.
- Existência de contatos válidos.
- Endpoint utilizado pela API.
- Autenticação e autorização.
- Formato do payload.
- Resposta HTTP.
- Tratamento de erros.
- Logs do frontend e backend.
- Possíveis problemas de CORS ou comunicação.

### Comportamento esperado

Ao clicar em "Enviar para fornecedor":

1. Validar se existe uma cotação válida.
2. Verificar se há fornecedores selecionados.
3. Verificar os dados de contato necessários.
4. Preparar a solicitação de envio.
5. Executar a integração correspondente já utilizada pelo sistema.
6. Apresentar confirmação de envio quando houver sucesso.
7. Apresentar mensagem específica quando houver falha.
8. Registrar o histórico da operação.

Não considerar uma cotação enviada apenas porque o usuário clicou no botão. A confirmação deve depender do resultado real da operação.

### Regras adicionais

- Evitar envios duplicados por cliques consecutivos.
- Exibir carregamento enquanto a solicitação estiver sendo processada.
- Permitir identificar quais fornecedores receberam a solicitação e quais apresentaram erro, quando essa informação estiver disponível.
- Preservar o histórico da cotação.
- Não enviar mensagens reais para fornecedores durante testes sem autorização.
- Não criar integrações fictícias nem substituir o mecanismo atual sem justificativa técnica.

---

## 2. Corrigir separação entre Relatórios, Economias e Indicadores

**Responsáveis: Shuri, Tony Stark, Hermione Granger e Temperance Brennan.**

Atualmente, as opções:

- Relatórios.
- Economias.
- Indicadores.

Estão direcionando o usuário para a mesma tela.

Isso precisa ser corrigido.

### Objetivo

Cada opção deve ter sua própria rota, conteúdo e finalidade.

### Relatórios

Apresentar informações operacionais e relatórios do sistema.

Exemplos:

- Relatórios de compras.
- Pedidos realizados.
- Cotações abertas e concluídas.
- Histórico de fornecedores.
- Ordens de serviço.
- Relatórios por período.
- Exportação PDF e Excel, quando disponível.

### Economias

Apresentar informações financeiras relacionadas à economia obtida nas negociações.

Exemplos:

- Economia realizada.
- Economia por cotação.
- Economia por fornecedor.
- Comparativo entre preço inicial e preço negociado.
- Evolução da economia por período.
- Histórico de negociações concluídas.

Não calcular economia com base em propostas que não foram efetivamente contratadas ou concluídas, salvo se identificadas separadamente como economia potencial.

### Indicadores

Apresentar indicadores de desempenho e gestão.

Exemplos:

- Quantidade de cotações.
- Taxa de resposta dos fornecedores.
- Tempo médio de conclusão das cotações.
- Pedidos realizados.
- Desempenho dos fornecedores.
- Evolução mensal das operações.
- Indicadores de ordens de serviço.

### Implementação técnica

- Auditar o React Router.
- Verificar os caminhos das rotas.
- Verificar os componentes associados a cada menu.
- Conferir se há componentes compartilhados configurados incorretamente.
- Corrigir links e navegação.
- Garantir títulos e breadcrumbs específicos.
- Manter filtros e permissões adequados.
- Utilizar dados reais da empresa autenticada.

Não basta mudar o título da tela: cada opção deve apresentar conteúdo e finalidade próprios.

---

## 3. Remover os planos disponíveis da tela de assinatura

<escape>URL:</escape> https://nexoscompras.com.br/binhos/assinatura

**Responsáveis: Hermione Granger, Shuri e Tony Stark.**

Na tela de assinatura do cliente, retirar a seção de planos disponíveis.

### Alteração solicitada

- Remover a exibição dos planos disponíveis para contratação.
- Retirar botões e chamadas que direcionem para a escolha de outros planos nessa tela.
- Manter a apresentação das informações atuais da assinatura, quando existentes.
- Preservar informações de cobrança, vencimento e status da assinatura.
- Não excluir o mecanismo de assinatura do sistema.
- Não apagar planos do banco de dados.
- Não modificar cobranças existentes.
- Não interromper integrações de pagamento.

O objetivo é somente retirar a apresentação comercial dos planos disponíveis nessa página.

---

## 4. Restringir Filiais e Unidades ao Administrador Geral

**Responsáveis: Tony Stark, Shuri, Spock e Elliot Alderson.**

Quero retirar completamente a opção "Filiais e Unidades" do painel do cliente.

Todas as funcionalidades dessa tela devem ficar disponíveis exclusivamente na minha área de Administrador Geral.

### Painel do cliente

- Retirar a opção Filiais e Unidades do menu.
- Retirar os botões e atalhos relacionados.
- Impedir acesso pela URL direta.
- Impedir acesso aos endpoints administrativos correspondentes.
- Não permitir cadastro de novas filiais.
- Não permitir edição ou exclusão de filiais.
- Não permitir alteração de vínculos de empresas e filiais.

### Painel do Administrador Geral

Manter todas as funcionalidades administrativas:

- Listagem de empresas.
- Cadastro de filiais.
- Edição de filiais.
- Visualização de detalhes.
- Associação de filial à empresa.
- Consulta dos dados cadastrais.
- Gerenciamento dos vínculos.
- Demais operações administrativas existentes.

### Segurança obrigatória

Não resolver isso somente escondendo o item do menu.

O backend precisa validar o perfil e as permissões em cada operação.

Requisitos:

- Apenas Administrador Geral pode executar operações administrativas de filiais.
- Usuários clientes não podem acessar essas operações diretamente pela API.
- Validar autenticação e autorização no servidor.
- Evitar IDOR e manipulação de IDs.
- Preservar o isolamento multiempresa.
- Registrar operações administrativas relevantes.

### Banco de dados

Não excluir filiais existentes.

Não realizar reset.

Não remover tabelas, relacionamentos ou histórico.

A alteração deve preservar os dados e transferir o gerenciamento exclusivamente para o Administrador Geral.

---

# PARTE 3 — PLANO COMERCIAL, MARKETING E PROSPECÇÃO

## 5. Objetivo comercial

**Responsáveis principais: Saul Goodman e Sherlock Holmes.**

Os demais agentes devem contribuir com suas respectivas especialidades.

Quero transformar o Nexo Compras em um SaaS com clientes pagantes.

A prospecção deve priorizar empresas que realmente tenham problemas com:

- Compras frequentes.
- Diversos fornecedores.
- Cotações realizadas manualmente.
- Comparação de preços em planilhas.
- Pedidos de compra desorganizados.
- Falta de histórico das negociações.
- Dificuldade de controlar entregas.
- Ordens de serviço e controle operacional.

Não quero somente seguidores no Instagram.

Quero contatos de empresas com potencial real de contratação.

## 6. Identificar os segmentos de clientes ideais

Sherlock Holmes deve pesquisar o mercado e identificar quais segmentos apresentam maior aderência ao Nexo Compras.

Investigar inicialmente:

### Segmento 1 — Supermercados e mercadinhos

Problemas potenciais:

- Compras recorrentes.
- Muitos fornecedores.
- Grande variedade de produtos.
- Necessidade frequente de comparar preços.
- Reposição de estoque.

### Segmento 2 — Padarias e confeitarias

Problemas potenciais:

- Compra constante de ingredientes.
- Fornecedores diferentes.
- Oscilação de preços.
- Necessidade de reposição.
- Controle de pedidos.

### Segmento 3 — Distribuidoras

Problemas potenciais:

- Grande volume de compras.
- Diversidade de fornecedores.
- Negociações frequentes.
- Controle de pedidos e entregas.
- Gestão de custos.

### Segmento 4 — Autopeças

Problemas potenciais:

- Muitos fornecedores.
- Grande variedade de produtos.
- Comparação de preços.
- Compras recorrentes.
- Controle de estoque.

### Segmento 5 — Materiais de construção

Problemas potenciais:

- Diversidade de fornecedores.
- Variação de preços.
- Cotações de materiais.
- Compras por demanda.
- Controle de pedidos.

### Segmento 6 — Empresas de manutenção e prestação de serviços

Problemas potenciais:

- Solicitações de serviços.
- Ordens de serviço.
- Cotações de materiais e mão de obra.
- Comparação de propostas.
- Controle de execução.

### Entrega de Sherlock

Criar um estudo comparativo contendo:

- Segmento.
- Problema que o sistema resolve.
- Frequência provável de utilização.
- Potencial de pagamento.
- Facilidade de abordagem comercial.
- Concorrentes e alternativas utilizadas.
- Principais objeções.
- Funcionalidades do Nexo Compras que resolvem essas dores.

Não presumir que todos os segmentos possuem a mesma necessidade.

Classificar os segmentos por potencial comercial e justificar a classificação.

---

## 7. Pesquisa de potenciais clientes

**Responsáveis: Sherlock Holmes e Saul Goodman.**

Começar pela região de Recife e Região Metropolitana de Pernambuco e avaliar oportunidades de expansão para outras cidades.

Pesquisar empresas reais utilizando fontes públicas.

Priorizar:

- Supermercados independentes.
- Redes regionais.
- Padarias.
- Distribuidoras.
- Autopeças.
- Lojas de materiais de construção.
- Oficinas e empresas de manutenção.
- Empresas que realizam compras recorrentes.

### Criar uma base de prospecção

Para cada empresa, coletar quando publicamente disponível:

- Nome comercial.
- Segmento.
- Cidade.
- Site.
- Instagram comercial.
- Telefone comercial.
- Canal de contato.
- Indícios de necessidade do sistema.
- Funcionalidade mais adequada.
- Prioridade comercial.
- Fonte da informação.

Não inventar contatos.

Não utilizar dados privados ou obtidos indevidamente.

Não confundir uma empresa cadastrada em uma lista com um potencial cliente qualificado.

### Classificação dos leads

<text>**Lead A — Alta prioridade:**</text> empresa com compras recorrentes, diversos fornecedores e sinais concretos de dificuldade no processo atual.

<text>**Lead B — Média prioridade:**</text> empresa com potencial de uso, mas necessidade ainda não confirmada.

<text>**Lead C — Baixa prioridade:**</text> empresa sem evidência suficiente de necessidade ou capacidade de contratação.

O objetivo inicial é construir uma base de 100 empresas qualificadas, sem preencher a lista com contatos fictícios ou empresas sem aderência.

---

## 8. Criar estratégia de divulgação no Instagram

**Responsáveis: Saul Goodman e Edna Moda.**

Desenvolver uma estratégia para o perfil comercial do Nexo Compras.

### Identidade

Nome sugerido:

**Nexo Compras | Gestão Inteligente**

Bio sugerida:

"Menos tempo fazendo cotações, mais economia nas compras!  
Gestão de fornecedores, cotações e pedidos em um só lugar.  
Conheça o Nexo Compras e solicite uma demonstração."

### Estrutura do perfil

Criar:

- Logotipo comercial.
- Foto de perfil.
- Identidade visual.
- Capas para destaques.
- Templates de publicações.
- Templates de stories.
- Artes para divulgação.
- Apresentação das funcionalidades.
- Conteúdo educativo.

### Destaques

1. Conheça o sistema.
2. Cotações.
3. Pedidos.
4. Ordens de serviço.
5. Integração ERP.
6. Benefícios.
7. Demonstração.
8. Contato.

### Calendário de conteúdo

Criar um planejamento inicial de 30 dias.

Publicar conteúdos que mostrem problemas reais enfrentados pelos compradores.

Exemplos:

**Post 1:** Ainda compara preços de fornecedores manualmente?

**Post 2:** Quanto tempo sua empresa perde fazendo cotações?

**Post 3:** Como comparar propostas de diferentes fornecedores.

**Post 4:** Como organizar pedidos de compra.

**Post 5:** Como evitar perder o histórico de negociações.

**Post 6:** Como controlar ordens de serviço.

**Post 7:** Como a integração com ERP pode simplificar as compras.

**Post 8:** Demonstração prática do Nexo Compras.

**Post 9:** Cinco sinais de que sua empresa precisa automatizar o setor de compras.

**Post 10:** Como transformar cotações em decisões de compra melhores.

Cada publicação deve ter:

- Título.
- Texto.
- Arte ou roteiro de vídeo.
- Legenda.
- Chamada para ação.
- Hashtags pertinentes.

Não publicar apenas propaganda. O conteúdo deve ensinar, demonstrar e gerar interesse.

---

## 9. Estratégia de prospecção direta

**Responsáveis: Saul Goodman e Sherlock Holmes.**

Criar um processo comercial para abordar empresas que tenham potencial de contratação.

### Canal 1 — WhatsApp comercial

Preparar mensagens curtas e personalizadas.

Exemplo:

"Olá, tudo bem? Estou entrando em contato porque trabalhamos com uma plataforma de gestão de compras que ajuda empresas a organizar cotações, comparar preços entre fornecedores e acompanhar pedidos.

Gostaria de saber como vocês realizam esse processo atualmente. Se fizer sentido, posso apresentar uma demonstração rápida do sistema."

Não enviar mensagens em massa sem segmentação.

Respeitar pedidos de não contato e as regras aplicáveis de proteção de dados.

### Canal 2 — Instagram

- Encontrar empresas dos segmentos definidos.
- Analisar o perfil comercial.
- Identificar sinais de aderência.
- Interagir de forma profissional.
- Fazer uma abordagem personalizada.
- Convidar para demonstração.

### Canal 3 — Prospecção presencial

Avaliar oportunidades em Recife e Região Metropolitana.

Preparar:

- Apresentação comercial.
- Cartão digital.
- QR Code da landing page.
- Demonstração pelo notebook ou celular.
- Roteiro de diagnóstico do processo de compras.

### Canal 4 — Google e presença digital

Estudar oportunidades de anúncios para pesquisas com intenção comercial, como:

- Sistema para cotação de preços.
- Sistema de gestão de compras.
- Comparação de preços de fornecedores.
- Software para pedidos de compra.
- Sistema de ordem de serviço.

Avaliar palavras-chave, intenção de busca, concorrência e custo estimado antes de recomendar investimento.

---

## 10. Construir um funil comercial

Saul Goodman deve estruturar um processo de acompanhamento dos potenciais clientes.

<CodeBlock language="text" editable>
LEAD IDENTIFICADO
       |
       v
EMPRESA QUALIFICADA
       |
       v
PRIMEIRO CONTATO
       |
       v
NECESSIDADE CONFIRMADA?
       |
   +---+---+
   |       |
  NÃO     SIM
   |       |
   v       v
Nutrição  Demonstração
           |
           v
     AVALIAÇÃO DO SISTEMA
           |
           v
     PROPOSTA COMERCIAL
           |
           v
       NEGOCIAÇÃO
           |
       +---+---+
       |       |
      SIM     NÃO
       |       |
       v       v
    CLIENTE  Acompanhamento
    PAGANTE  e aprendizado
</CodeBlock>

### Indicadores comerciais

Acompanhar:

- Leads identificados.
- Leads qualificados.
- Contatos realizados.
- Respostas recebidas.
- Demonstrações agendadas.
- Demonstrações realizadas.
- Propostas enviadas.
- Conversões em clientes.
- Receita recorrente mensal.
- Motivos de perda.

Criar metas iniciais de atividade e ajustar com base nos resultados reais. Não prometer quantidade de vendas ou taxa de conversão sem dados.

---

# PARTE 4 — PLANO DE OFERTA E MONETIZAÇÃO

## 11. Definir como vender o Nexo Compras

**Responsáveis: Bruce Wayne, Hermione Granger e Saul Goodman.**

Analisar a estrutura comercial atual e elaborar uma proposta de planos adequada aos diferentes portes de empresas.

Considerar:

- Pequenas empresas.
- Empresas em crescimento.
- Empresas com múltiplas filiais.
- Empresas com alto volume de compras.

Avaliar critérios de cobrança:

- Quantidade de usuários.
- Número de filiais.
- Volume de operações.
- Funcionalidades contratadas.
- Necessidade de integração com ERP.
- Suporte e implantação.

Entregar:

1. Estrutura sugerida de planos.
2. Funcionalidades por plano.
3. Limites comerciais.
4. Preço sugerido.
5. Justificativa de preço.
6. Custo estimado de atendimento e infraestrutura.
7. Margem de contribuição estimada.
8. Estratégia de demonstração e conversão.

Não alterar preços ou cobranças existentes automaticamente.

Primeiro apresentar a proposta comercial para aprovação.

---

# PARTE 5 — LANDING PAGE E MATERIAL DE VENDAS

## 12. Desenvolver a estrutura de captação

**Responsáveis: Edna Moda, Shuri, Hermione Granger e Saul Goodman.**

A landing page comercial deve ser um projeto independente do código principal do Nexo Compras.

Não alterar a aplicação operacional para implementar a página de marketing.

### Objetivo

Converter visitantes em solicitações de demonstração.

### Estrutura sugerida

1. Cabeçalho com logotipo e navegação.
2. Apresentação do Nexo Compras.
3. Problema que a plataforma resolve.
4. Benefícios para o setor de compras.
5. Funcionalidades.
6. Comparação entre processo manual e automatizado.
7. Integração ERP/SINc.
8. Demonstração das telas.
9. Segmentos atendidos.
10. Perguntas frequentes.
11. Chamada para solicitar demonstração.
12. Contato e redes sociais.

### Texto principal

"Menos tempo fazendo cotações, mais economia nas suas compras!"

Subtítulo:

"Organize fornecedores, compare propostas, acompanhe pedidos e simplifique a gestão de compras da sua empresa."

### Conversão

Criar CTAs:

- Solicitar demonstração.
- Conhecer o sistema.
- Falar com um consultor.
- Conhecer as funcionalidades.

Formulário de interesse:

- Nome.
- Empresa.
- Segmento.
- Cidade.
- WhatsApp comercial.
- Quantidade aproximada de fornecedores.
- Principal dificuldade no processo de compras.

Implementar consentimento e tratamento adequado dos dados coletados.

### Responsividade

A landing page deve funcionar em:

- Celulares de 320px a 480px.
- Tablets de 768px a 1024px.
- Notebooks e desktops.

Testar navegação, formulários, botões, imagens e velocidade.

### Entregáveis

- Projeto independente.
- Código-fonte.
- Identidade visual.
- Logotipo.
- Landing page.
- Imagens e artes.
- README de execução e publicação.
- Configuração de domínio ou subdomínio proposta, sem alterar DNS ou publicar sem autorização.

---

# PARTE 6 — DOCUMENTAÇÃO E ENTREGA FINAL

## 13. Entregas de cada agente

Cada agente deverá apresentar:

- Diagnóstico.
- Tarefas executadas.
- Arquivos alterados, quando aplicável.
- Resultados.
- Testes realizados.
- Pendências.
- Recomendações.

## 14. Relatório consolidado do Nick Fury

Ao concluir, Nick Fury deverá entregar quatro relatórios independentes:

### Relatório A — Correções técnicas
- Botão de envio ao fornecedor.
- Separação de Relatórios, Economias e Indicadores.
- Tela de assinatura sem planos disponíveis.
- Restrição de Filiais e Unidades ao Administrador Geral.
- Resultado dos testes de segurança.

### Relatório B — Pesquisa comercial
- Segmentos prioritários.
- Perfil de cliente ideal.
- Dores identificadas.
- Concorrentes e alternativas.
- Base de empresas qualificadas.
- Fontes utilizadas.

### Relatório C — Marketing e prospecção
- Estratégia de Instagram.
- Identidade visual.
- Calendário de 30 dias.
- Roteiros de abordagem.
- Funil de vendas.
- Estratégia de anúncios.
- Metas e indicadores.

### Relatório D — Produto e monetização
- Proposta de planos.
- Precificação sugerida.
- Argumentos comerciais.
- Estrutura da landing page.
- Plano de captação e conversão.

## 15. Regras de segurança e publicação

- Não apagar dados de clientes.
- Não realizar reset do PostgreSQL.
- Não executar migrations destrutivas.
- Não alterar cobranças reais.
- Não expor credenciais.
- Não publicar informações privadas de empresas.
- Não remover funcionalidades administrativas necessárias.
- Não comprometer o SINc.
- Não publicar código em produção sem validação.
- Fazer backup e verificar o ambiente antes de qualquer alteração de banco.
- Separar desenvolvimento, homologação e produção.
- Não declarar correções aprovadas sem testes.

---

# RESULTADO FINAL ESPERADO

O Nexo Compras deve terminar esta missão com:

1. Envio de cotações de serviços funcionando.
2. Relatórios, Economias e Indicadores independentes.
3. Tela de assinatura sem exposição dos planos disponíveis.
4. Cadastro e gerenciamento de filiais exclusivos do Administrador Geral.
5. Segurança de permissões validada.
6. Pesquisa de mercado estruturada.
7. Lista de potenciais clientes reais e qualificados.
8. Instagram comercial planejado.
9. Landing page independente e responsiva.
10. Estratégia de prospecção com mensagens e funil de vendas.
11. Proposta comercial de monetização.
12. Relatório final consolidado pelo Nick Fury.

**MISSÃO DO NICK FURY:** não entregar apenas documentos ou ideias. Coordenar a execução das correções técnicas, produzir os materiais comerciais, validar os resultados e apresentar um plano concreto para transformar o Nexo Compras em um SaaS com clientes pagantes.