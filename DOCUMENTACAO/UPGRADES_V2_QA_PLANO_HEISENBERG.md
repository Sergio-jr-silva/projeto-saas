# UPGRADES V2 — PLANO MESTRE DE QA E CRITÉRIOS DE ACEITAÇÃO

**Projeto:** Nexo Compras — Upgrades, Atualizações, Modernização Visual e Expansão Comercial
**Branch:** `feat/nexo-upgrades-expansao`
**Responsável:** Heisenberg (QA Engineer)
**Revisor:** Nick Fury (CTO)
**Data:** 02/12/2026
**Escopo:** Estratégia de testes, matriz de cenários e critérios de aceitação das Seções 3, 4, 5, 6, 7, 8, 9, 10 e 11 do README de Upgrades V2.
**Restrição:** Documento de planejamento. Nenhum código-fonte foi alterado; nenhum dado real, migration, commit, push ou deploy foi executado.

---

## 1. Baseline do ambiente local (verificado em 02/12/2026)

| Item | Resultado | Situação |
|---|---|---|
| Branch atual | `feat/nexo-upgrades-expansao` | OK |
| PostgreSQL `127.0.0.1:5433` | `TcpTestSucceeded = False` (conexão recusada) | **BLOQUEADO** para testes de integração |
| PostgreSQL `127.0.0.1:5432` | Porta aberta, processo `postgres` ativo | Não é a porta configurada pelos testes; não usado |
| `dotnet --version` | 9.0.201 | OK |
| `dotnet build` backend | Êxito, 0 erros, 0 avisos | OK |
| `dotnet build` backend.tests | Êxito, 0 erros, 0 avisos | OK |
| `node` / `npm` | v22.12.0 / 11.0.0 | OK |
| `npm run build` frontend (`tsc && vite build`) | Êxito em 2,81 s; apenas avisos `MODULE_LEVEL_DIRECTIVE` de dependências | OK |
| Playwright / Puppeteer | Não instalados no projeto | **INDISPONÍVEL** para E2E automatizado |
| Planilha comercial | `DOCUMENTACAO/Nexo_Compras_Prospeccao_Comercial.xlsx`, 6 abas, 100 empresas na aba 1 | OK (integridade estrutural) |

Consequência: os testes que sobem a API com `WebApplicationFactory` e acessam PostgreSQL ficam bloqueados até o serviço em `5433` existir. Testes de contrato, metadados e unidade continuam executáveis.

---

## 2. Estratégia de testes

### 2.1 Camadas

1. **Contrato e unidade (sem banco):** DTOs, validações, configuração de EF, regras puras, presença de endpoints e atributos de autorização.
2. **Integração com banco:** API real + PostgreSQL isolado em `5433`, com dois tenants sintéticos.
3. **Interface (estática):** inspeção de componentes, estados, textos, acessibilidade básica e comportamento de botões.
4. **Responsividade:** medição em navegador nas 11 resoluções obrigatórias, com verificação de rolagem horizontal, cortes, sobreposição, tabelas/cards, modais e alvos de toque.
5. **Segurança conjunta com Elliot Alderson:** IDOR, isolamento multi-tenant, RBAC e validação de identificadores no backend.
6. **Regressão:** fluxos críticos anteriores às mudanças.

### 2.2 Severidade de falhas

| Severidade | Critério | Ação |
|---|---|---|
| Crítica | Perda/corrupção de dados, vazamento entre tenants, operação financeira incorreta, endpoint aberto | Bloqueia liberação |
| Alta | Função principal inoperante, persistência ausente, permissão indevida, preço anterior incorreto | Bloqueia liberação |
| Média | Requisito funcional parcial, divergência de contrato, problema de layout em resolução obrigatória | Corrigir antes da produção; pode ir para homologação com ressalva |
| Baixa | Texto, documentação, inconsistência cosmética sem impacto funcional | Corrigir no ciclo seguinte |

### 2.3 Evidência obrigatória por caso

- Identificador do caso, pré-condição, passos, resultado esperado, resultado obtido.
- Comando, saída de teste, captura de tela ou trecho de código com arquivo e linha.
- Data, ambiente e versão da branch.
- Para falha: severidade, impacto e responsável sugerido.

### 2.4 Dados de teste

- **Somente sintéticos.** Proibido usar base operacional, `bm.fdb`, produção ou dados de clientes.
- **Tenant A:** produtos com preço anterior preenchido, zerado, nulo; cotações aberta, aprovada, cancelada e sem propostas; fornecedores com e sem e-mail/telefone.
- **Tenant B:** produtos e cotações equivalentes para provar isolamento.
- **Usuários:** `PlatformAdmin`/`AdministradorGeral`, `TenantAdmin`, `Buyer` e `Viewer`.
- **Limpeza:** recriar banco de teste descartável; nunca resetar banco compartilhado.

---

## 3. Matriz — Seção 3: Preço anterior em Produtos

**Critérios gerais:** coluna "Preço anterior" na listagem, cadastro, edição e API; duas casas decimais; `R$ 0,00` quando ausente ou zero; preço atual preservado e independente; persistência após recarregar; isolamento por tenant; layout móvel.

| ID | Cenário | Pré-condição | Passos | Resultado esperado | Tipo |
|---|---|---|---|---|---|
| QA-U2-301 | Produto com preço anterior cadastrado | Tenant A com produto `PrecoAnterior = 1234.56` | Abrir `/produtos`; conferir coluna; abrir edição; salvar sem alterar | Exibe `R$ 1.234,56`; edição carrega o mesmo valor; API retorna `1234.56` | Funcional |
| QA-U2-302 | Produto sem preço anterior | Produto com `PrecoAnterior` nulo/ausente | Abrir `/produtos`; conferir coluna e API | Exibe `R$ 0,00`; API retorna `0`; nenhuma célula vazia | Funcional |
| QA-U2-303 | Preço anterior igual a zero | Produto com `PrecoAnterior = 0` | Abrir listagem, edição e API | Exibe `R$ 0,00`; não confunde com "sem valor" | Funcional |
| QA-U2-304 | Edição do preço anterior | Produto existente | Editar para `99.90`; salvar; recarregar | Valor persiste em `99.90`, formatado `R$ 99,90`; auditoria registra antes/depois | Funcional |
| QA-U2-305 | Preço atual preservado | Produto com `PrecoVenda = 50.00` | Alterar apenas preço anterior para `45.00`; salvar | `PrecoVenda` continua `50.00`; nenhum cálculo automático substitui o preço atual | Funcional |
| QA-U2-306 | Persistência após reload | Produto editado | Recarregar página e reconsultar API | Valor mantido; sem fallback para zero após reload | Persistência |
| QA-U2-307 | Isolamento multi-tenant | Produto equivalente no Tenant B | Autenticado no Tenant A, listar/editar/consultar ID do Tenant B | Listagem não mostra dado do B; acesso direto retorna 404/403; nenhum valor cruzado | Segurança |
| QA-U2-308 | Exibição em dispositivo móvel | Produto com preço anterior | Abrir em 320, 360, 390 e 430 px | Coluna vira card ou tabela rolável sem corte; valor legível; sem rolagem horizontal da página | Responsividade |
| QA-U2-309 | Valores inválidos | Produto existente | Enviar preço anterior negativo, > 999.999.999 ou com mais de 2 casas | API retorna 400 com mensagem; nada é persistido | Negativo |
| QA-U2-310 | Migration segura | Banco de teste | Aplicar `MIGRATION_UPGRADES_V2.sql` em banco descartável | Coluna criada como `numeric(18,2) NOT NULL DEFAULT 0`; dados existentes viram `0`; script não é executado automaticamente | Integração |

**Aceite da Seção 3:** 301–307 e 309 aprovados; 308 aprovado nas 4 larguras móveis; 310 aprovado em banco descartável. Qualquer valor cruzado entre tenants = falha crítica.

---

## 4. Matriz — Seção 8: Botão "Aplicar esta recomendação"

**Critérios gerais:** a recomendação é calculada e validada no backend; aplicação persiste escolhas por item; não aprova cotação nem cria pedido; retorna confirmação somente após persistência; interface atualiza e exibe erro inline; sem `alert()`; protegida contra duplo clique; respeita tenant e permissão.

| ID | Cenário | Pré-condição | Passos | Resultado esperado | Tipo |
|---|---|---|---|---|---|
| QA-U2-801 | Recomendação válida | Cotação aberta, com propostas e recomendação do servidor | Clicar "Aplicar Esta Recomendação" | Botão entra em loading; API 200; escolhas persistidas; tela recarrega o comparativo; feedback de sucesso | Funcional |
| QA-U2-802 | Duplo clique | Mesma cotação | Dois cliques rápidos | Apenas uma requisição efetiva; botão desabilitado durante envio; sem duplicidade de auditoria ou escolha | Concorrência |
| QA-U2-803 | Recomendação inválida | Cotação com recomendação ausente/incompatível | Forçar chamada ao endpoint | Backend retorna 400; nenhuma escolha é gravada; frontend mostra erro inline | Negativo |
| QA-U2-804 | Cotação sem propostas | Cotação sem resposta de fornecedor | Abrir comparativo e tentar aplicar | Botão desabilitado; mensagem "Não há propostas recebidas..."; endpoint retorna 400 se chamado | Negativo |
| QA-U2-805 | Usuário sem permissão | Usuário `Viewer` | Chamar endpoint e usar a tela | 403; nenhuma persistência; interface não oferece ação ou trata o erro | Segurança |
| QA-U2-806 | Falha de conexão | API indisponível ou timeout | Clicar aplicar | Erro inline claro; botão volta ao estado normal; nenhuma mensagem de sucesso falsa | Resiliência |
| QA-U2-807 | Isolamento entre tenants | Cotação do Tenant B, sessão do Tenant A | Chamar endpoint com ID do B | 404/403; nenhuma alteração; auditoria não registra ação no tenant errado | Segurança |
| QA-U2-808 | Atualização após aplicação | Cotação já aplicada | Recarregar a página e reabrir o comparativo | Escolhas persistidas continuam selecionadas; status e slug preservados; sem reaplicação automática | Persistência |
| QA-U2-809 | Cotação aprovada/cancelada | Cotação fora de "Aberta" | Tentar aplicar | 400; botão desabilitado; nenhuma alteração | Negativo |
| QA-U2-810 | Auditoria | Aplicação válida | Consultar auditoria/histórico | Registro `RecomendacaoAplicada` com tipo, escolhas, economia e tenant; sem aprovação automática | Integração |

**Aceite da Seção 8:** 801–810 aprovados. Falha em 802, 807 ou 810 = crítica/alta.

---

## 5. Matriz — Seção 9: Remoção visual de `TenantAdmin`

| ID | Perfil | Verificação | Resultado esperado |
|---|---|---|---|
| QA-U2-901 | `TenantAdmin` | Cabeçalho superior | Nome, e-mail, avatar e menu presentes; texto `TenantAdmin` ausente |
| QA-U2-902 | `Buyer` | Cabeçalho superior | Nenhum rótulo de role exposto; menu funcional |
| QA-U2-903 | `Viewer` | Cabeçalho superior | Nenhum rótulo de role exposto; menu funcional |
| QA-U2-904 | `PlatformAdmin`/`AdministradorGeral` | Cabeçalho superior | Identificação correta; nenhuma regressão de acesso |
| QA-U2-905 | `TenantAdmin` | JWT, guards e API | Role `TenantAdmin` intacta no token e no backend; permissões de administração inalteradas |
| QA-U2-906 | Qualquer perfil | Console/rede | Nenhuma chamada extra ou erro causado pela remoção textual |

**Aceite:** 901–906 aprovados. Alteração de role, JWT ou autorização = falha crítica.

---

## 6. Matriz — Seções 6 e 7: Design system, pedido, nova cotação e responsividade

### 6.1 Telas e componentes alvo

- Produtos, cotações em andamento, comparação de ofertas, pedidos de compra, histórico, dashboard, todas as abas de serviços, nova cotação de serviço, portal do fornecedor e landing page.
- Componentes compartilhados: cabeçalho, menu lateral, botões, inputs, tabelas, cards, modais, filtros, paginação, indicadores e rodapé.
- Pedido de compra: bloco de itens no padrão DANFE 55 (item, unidade, quantidade, valor unitário, desconto, líquido, ST, subtotal), totais, fornecedor e status; sem reproduzir elementos fiscais desnecessários.
- Nova cotação de serviço: 8 etapas — Identificação, Dados do serviço, Descrição e escopo, Fornecedores participantes, Prazos, Condições comerciais, Revisão e Envio; indicar obrigatórios, posição atual, próxima etapa, salvar e enviar.

### 6.2 Checklist por resolução

| Largura | Layout e navegação | Tabelas/cards | Formulários | Modais | Toque | Sem corte/sobreposição | Sem rolagem horizontal indevida |
|---|---|---|---|---|---|---|---|
| 320 px | | | | | | | |
| 360 px | | | | | | | |
| 390 px | | | | | | | |
| 430 px | | | | | | | |
| 768 px | | | | | | | |
| 1024 px | | | | | | | |
| 1280 px | | | | | | | |
| 1366 px | | | | | | | |
| 1440 px | | | | | | | |
| 1600 px | | | | | | | |
| 1920 px | | | | | | | |

Preencher cada célula com ✓/— e evidência (captura + largura). Rolagem horizontal interna deliberada de abas é aceitável somente se não arrastar a página inteira.

### 6.3 Casos transversais

| ID | Cenário | Resultado esperado |
|---|---|---|
| QA-U2-701 | Menu lateral em 320–768 px | Abre/fecha, itens acessíveis, sem sobrepor conteúdo |
| QA-U2-702 | Tabela de produtos em 320–430 px | Vira cards ou tabela contida; valores não cortados |
| QA-U2-703 | Modal de edição em 320 px | Cabe dentro da tela, campos acessíveis, botões visíveis |
| QA-U2-704 | Comparação de ofertas em tablet | Colunas reorganizadas sem perda de dados |
| QA-U2-705 | Pedido DANFE em mobile | Bloco de itens vira cards legíveis; totais corretos |
| QA-U2-706 | Nova cotação de serviço — 8 etapas | Avanço/volta preservam dados; obrigatórios bloqueiam avanço; revisão e envio funcionam |
| QA-U2-707 | Histórico e relatórios em mobile | Cards/tabelas adaptados; filtros e paginação acessíveis |
| QA-U2-708 | Alvos de toque | Botões e links com área mínima de 44×44 px nas telas touch |
| QA-U2-709 | Contraste e foco | Texto legível, foco visível, sem depender só de cor |
| QA-U2-710 | Design system | Tipografia, cores, espaçamento, bordas e sombras consistentes entre telas |

**Aceite:** nenhuma rolagem horizontal de página, corte de texto, sobreposição ou perda de função em nenhuma das 11 larguras. Falha em 320–430 px = alta.

---

## 7. Matriz — Seções 4 e 5: Landing page, leads e planilha

### 7.1 Landing page (8 seções)

| ID | Verificação | Resultado esperado |
|---|---|---|
| QA-U2-401 | Isolamento do painel | Landing em `NEXO-COMPRAS/landing-page`, sem dependência do bundle operacional |
| QA-U2-402 | Seção 1 — Hero | Título, subtítulo e CTAs "Solicitar demonstração"/"Conhecer a plataforma" |
| QA-U2-403 | Seção 2 — Problemas | Dores reais listadas, sem promessa numérica |
| QA-U2-404 | Seção 3 — Como funciona | Fluxo em 7 passos, coerente com o produto |
| QA-U2-405 | Seção 4 — Segmentos | Segmentos do README, sem excluir os prioritários |
| QA-U2-406 | Seção 5 — Demonstração | Capturas/mockups identificados como ilustrativos; sem telas fictícias apresentadas como reais |
| QA-U2-407 | Seção 6 — Formulário | Campos nome, empresa, WhatsApp, segmento, cidade e quantidade aproximada de produtos; botão "Quero conhecer o Nexo Compras"; consentimento LGPD |
| QA-U2-408 | Seção 7 — FAQ | Dúvidas do README respondidas sem inventar prazos/preços |
| QA-U2-409 | Seção 8 — Rodapé | Contato comercial, WhatsApp, privacidade, termos e redes sociais |
| QA-U2-410 | Conteúdo comercial | Nenhum depoimento, cliente, economia média ou resultado inventado |
| QA-U2-411 | Payload de lead | `consentimentoLgpd` booleano; WhatsApp normalizado; honeypot; endpoint configurado; CORS restrito |
| QA-U2-412 | Responsividade | 320–480, 768–1024 e desktop sem corte, sobreposição ou rolagem horizontal |
| QA-U2-413 | Acessibilidade básica | Labels, foco, `aria-live` no status, contraste e navegação por teclado |
| QA-U2-414 | Integração de lead | POST em `/api/leads` grava somente com consentimento; honeypot e sem consentimento retornam 400 sem persistir |

### 7.2 Planilha comercial

| ID | Verificação | Resultado esperado |
|---|---|---|
| QA-U2-501 | Arquivo abre | `.xlsx` válido, sem corrupção |
| QA-U2-502 | 6 abas | Empresas potenciais, Análise comercial, Plano de abordagem, Controle de prospecção, Roteiros comerciais, Fontes e metodologia |
| QA-U2-503 | Aba 1 | 100 empresas com colunas de fonte, data, prioridade, justificativa e status de validação |
| QA-U2-504 | Dados fictícios | Nenhuma empresa/telefone/e-mail inventado; lacunas marcadas como "Não localizado"/"Necessita validação" |
| QA-U2-505 | Filtros e formatação | Cabeçalho legível, filtros funcionais, sem fórmulas quebradas |

**Aceite:** 401–414 e 501–505 aprovados. Registrar como "conteúdo não verificável" qualquer dado comercial sem fonte pública conferível.

---

## 8. Matriz — Seção 10: Segurança e isolamento multi-tenant

Executar em conjunto com Elliot Alderson. Todos os testes usam IDs do Tenant B com sessão do Tenant A.

| ID | Cenário | Resultado esperado |
|---|---|---|
| QA-U2-1001 | `GET /api/produtos/{id}` cross-tenant | 404/403; nenhum dado do B |
| QA-U2-1002 | `PUT /api/produtos/{id}` cross-tenant | 404/403; nenhuma alteração |
| QA-U2-1003 | `POST /api/cotacoes/{id}/aplicar-recomendacao` cross-tenant | 404/403; nenhuma alteração |
| QA-U2-1004 | Comparativo e PDF de cotação/pedido cross-tenant | 404/403; sem vazamento em HTML/PDF |
| QA-U2-1005 | Listagens com `tenantId` manipulado no payload/query | Backend ignora ou rejeita; usa apenas o tenant do token |
| QA-U2-1006 | Download/exportação de anexo cross-tenant | 404/403; arquivo de outro tenant não é servido |
| QA-U2-1007 | `Viewer` em endpoints de escrita | 403 em produtos, cotações, serviços, pedidos e recomendações |
| QA-U2-1008 | JWT ausente/expirado/adulterado | 401; nenhuma operação |
| QA-U2-1009 | Lead comercial sem consentimento/honeypot | 400; nada persistido |
| QA-U2-1010 | Enumeração de IDs | Respostas não revelam existência de recurso de outro tenant |

**Aceite:** 100% dos casos negativos aprovados. Qualquer vazamento = crítica, bloqueia liberação.

---

## 9. Regressão obrigatória

| Área | Fluxos que não podem quebrar |
|---|---|
| Autenticação | Login, logout, expiração de sessão, troca de perfil |
| Produtos | Listar, criar, editar, filtrar, pesquisar, paginar, estoque mínimo/crítico |
| Cotações | Criar, editar, enviar a fornecedores, acompanhar, comparar, aprovar, cancelar |
| Propostas | Portal do fornecedor, envio, reenvio, duplicidade, token inválido/expirado |
| Pedidos | Gerar a partir de cotação, criar direto, alterar status, imprimir/PDF |
| Serviços | Nova cotação em 8 etapas, propostas, comparação, contratação, OS |
| Financeiro | Relatórios, economias e indicadores separados; proposta não contratada não entra na economia realizada |
| Filiais | Restrição ao Administrador Geral; painel `/admin/filiais`; API 403 para os demais |
| Landing/Leads | Formulário, consentimento, endpoint, CORS |
| Multi-tenant | Todas as listagens e acessos por ID |
| Build | Backend, testes e frontend compilam sem erro |

---

## 10. Critérios de entrada e saída

**Entrada:**
1. Implementação da Fase 3/4 concluída na branch.
2. Build de backend, testes e frontend sem erro.
3. Banco de teste isolado disponível em `127.0.0.1:5433`.
4. Usuários sintéticos dos quatro perfis e dois tenants.
5. Navegador/ferramenta de medição de viewport disponível.

**Saída (Seção 11.7):**
1. Todos os casos P0/P1 executados ou explicitamente bloqueados com motivo.
2. Nenhuma falha crítica/alta aberta.
3. Evidência anexada para cada resultado.
4. Relatório final com aprovados, reprovados, bugs, pendências, riscos e recomendação.
5. Aprovação formal de Heisenberg.

---

## 11. Riscos e bloqueios atuais

| Risco/Bloqueio | Impacto | Mitigação |
|---|---|---|
| PostgreSQL `5433` indisponível | 24 testes de integração não executam; persistência real não comprovada | Subir o serviço de teste isolado e reexecutar a suíte |
| Sem Playwright/Puppeteer | Responsividade e E2E não são medidos automaticamente | Instalar ferramenta ou validar manualmente nas 11 larguras com evidência |
| Landing page sem quantity field | Divergência da Seção 4.2 | Alinhar spec/campo com Edna/Saul antes da publicação |
| Endpoint de leads relativo | Se a landing for publicada em subdomínio separado, `/api/leads` pode apontar para o host errado | Configurar URL absoluta/proxy e CORS na publicação |
| Migration não executada | Coluna e tabela de leads não existem no banco alvo | Aplicar em banco descartável, validar e só depois homologar |
| Dados comerciais da planilha | Fontes não conferidas nesta auditoria | Validação amostral com Hermione/Sherlock antes do uso comercial |

---

**Conclusão do plano:** a estratégia cobre os requisitos das Seções 3 a 11 e está pronta para execução. A liberação permanece condicionada ao banco de testes em `5433`, à execução dos casos bloqueados e à correção/aceite formal das divergências registradas no relatório final.
