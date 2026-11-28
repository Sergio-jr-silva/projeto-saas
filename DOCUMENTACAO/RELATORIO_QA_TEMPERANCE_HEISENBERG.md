# Relatório QA — Nexo Compras

**Responsável:** Heisenberg / Temperance Brennan — QA Engineer  
**Escopo:** correções de produção 1–4, regra de segurança da Parte 1, Item 12 (landing page) e regressão backend.  
**Data:** 2026-11-28  
**Parecer atual:** **BLOQUEADO PARA HOMOLOGAÇÃO FINAL**

## 1. Diagnóstico

O projeto possui uma suíte backend existente com cobertura de cotações, fornecedores, relatórios, assinatura, multi-tenancy e isolamento. A missão exige cobertura adicional de rotas/componentes frontend, autorização específica de filiais, comportamento visual da assinatura e uma landing page independente.

Nenhum arquivo `.cs` ou `.tsx` foi alterado nesta entrega. Nenhuma mensagem real foi enviada a fornecedores e nenhum dado de produção foi modificado.

### 1.1 Execução do baseline disponível

Comando executado:

```powershell
dotnet test backend.tests --no-restore --verbosity minimal
```

O build dos projetos `Nexo.Agent.Core`, `Nexo.Api` e `Nexo.Api.Tests` foi concluído. A execução dos testes de integração ficou bloqueada na inicialização do host porque o PostgreSQL configurado em `127.0.0.1:5433` recusou conexão, em `DbInitializer.InitializeAsync`. Portanto, não há resultado válido de aprovação funcional para os testes que dependem do host/API.

Suíte inspecionada: `EstoqueFiltroTests.cs`, `Fase8Fase9Tests.cs`, `MultiTenancyIsolationTests.cs`, `QuotationAndAgentLifecycleTests.cs`, `RelatoriosAndComparativoTests.cs`, `SaasMultiTenantSlugAndPricingTests.cs`, `ServiceAndPdfTests.cs` e demais arquivos `.cs` de `backend.tests`.

## 2. Matriz funcional e de segurança

Estados usados: **PENDENTE** = caso preparado, ainda não executado; **BLOQUEADO** = infraestrutura/patch ausente; **PASS/FAIL** somente após execução observável.

### 2.1 Item 1 — “Enviar para fornecedor” em `/servicos/:id`

| ID | Cenário | Pré-condição/dados sintéticos | Resultado verificável | Estado |
|---|---|---|---|---|
| I1-01 | Cotação válida | Cotação aberta, itens válidos, fornecedor selecionado | Clique chama endpoint correto uma única vez e só confirma após resposta de sucesso | PENDENTE |
| I1-02 | Cotação inexistente/fechada | ID inexistente e cotação em estado inválido | Botão bloqueado ou erro explícito; nenhuma chamada de envio | PENDENTE |
| I1-03 | Nenhum fornecedor selecionado | Cotação válida sem seleção | Validação impede envio e informa a seleção necessária | PENDENTE |
| I1-04 | Contato válido por e-mail | Fornecedor sintético com e-mail válido | Payload contém fornecedor correto; retorno individual = sucesso | PENDENTE |
| I1-05 | Contato válido por telefone | Fornecedor sintético com telefone válido | Canal configurado é usado; retorno individual = sucesso | PENDENTE |
| I1-06 | Sem contato válido | Fornecedor sem e-mail e sem telefone | Fornecedor retorna erro específico; demais fornecedores continuam | PENDENTE |
| I1-07 | Mistura sucesso/erro | Dois fornecedores, um contato válido e um inválido | Resposta detalha status por fornecedor, sem falso sucesso global | PENDENTE |
| I1-08 | Cliques duplicados | Dois cliques síncronos e um durante a requisição | Apenas uma requisição efetiva; segundo clique ignorado/desabilitado | PENDENTE |
| I1-09 | Loading e falha HTTP | Stub HTTP com latência e respostas 4xx/5xx | Loading visível durante a chamada; erro recuperável e específico após resposta | PENDENTE |
| I1-10 | Status e histórico | Envio simulado aprovado | Status da cotação atualizado somente conforme resultado; `TimelineJson` e auditoria registram ator, horário, fornecedores e resultado | PENDENTE |
| I1-11 | Segurança de teste | Fake transport/inbox local | Nenhum SMTP, WhatsApp, e-mail ou mensagem externa real é disparado | PENDENTE |

**Critério de saída:** I1 só passa se o sucesso depender do retorno real do adaptador testável, houver idempotência de clique e existir evidência de histórico. Mock de transporte deve falhar se tentar sair do processo.

### 2.2 Item 2 — Relatórios, Economias e Indicadores

| ID | Cenário | Resultado verificável | Estado |
|---|---|---|---|
| I2-01 | Navegação para `/relatorios` | Rota distinta, componente próprio, título e breadcrumb “Relatórios” | PENDENTE |
| I2-02 | Navegação para `/economias` | Rota distinta, componente próprio, título e breadcrumb “Economias” | PENDENTE |
| I2-03 | Navegação para `/indicadores` | Rota distinta, componente próprio, título e breadcrumb “Indicadores” | PENDENTE |
| I2-04 | Não é apenas troca de título | Componentes/queries e finalidade diferem; conteúdo não é a mesma tela | PENDENTE |
| I2-05 | Economia realizada | Proposta não contratada/concluída | Não entra em economia realizada; se exibida, fica marcada como potencial | PENDENTE |
| I2-06 | Economia contratada | Cotação concluída com preço inicial e final | Cálculo usa somente negociação efetivada e valores da empresa autenticada | PENDENTE |
| I2-07 | Isolamento financeiro | Dados sintéticos de Tenant A e B | Nenhum valor, filtro ou KPI de B aparece para A | PENDENTE |
| I2-08 | Regressão de relatórios | APIs já cobertas em `RelatoriosAndComparativoTests.cs` | Endpoints existentes continuam respondendo com contrato preservado | BLOQUEADO: PostgreSQL indisponível |

### 2.3 Item 3 — Assinatura em `/assinatura` e `/:slug/assinatura`

| ID | Cenário | Resultado verificável | Estado |
|---|---|---|---|
| I3-01 | Assinatura do tenant | Usuário cliente autenticado | Status, limites, vencimento e faturas continuam visíveis | PENDENTE |
| I3-02 | Vitrine removida | Cliente acessa ambas as rotas | Planos disponíveis, cards comerciais, “trocar plano” e CTAs equivalentes não aparecem no DOM | PENDENTE |
| I3-03 | Dados preservados | Fixture com assinatura ativa, vencimento e faturas | Valores permanecem iguais antes/depois da alteração visual | PENDENTE |
| I3-04 | Não apagar mecanismo | APIs de assinatura/checkout continuam registradas e sem alteração destrutiva | PENDENTE |
| I3-05 | Regressão backend | `Fase8Fase9Tests.cs` e `SaasMultiTenantSlugAndPricingTests.cs` | Consulta de assinatura e faturas preservada; planos não precisam ser removidos do banco | BLOQUEADO: PostgreSQL indisponível |

### 2.4 Item 4 — Filiais e Unidades exclusivas do Administrador Geral

| ID | Papel/cenário | Resultado verificável | Estado |
|---|---|---|---|
| I4-01 | `TenantAdmin` no menu | Item e atalhos de Filiais/Unidades ausentes | PENDENTE |
| I4-02 | `Buyer` no menu | Item e atalhos ausentes | PENDENTE |
| I4-03 | `Viewer` no menu | Item e atalhos ausentes | PENDENTE |
| I4-04 | `TenantAdmin` por URL | `/filiais` e `/:slug/filiais` recusam acesso, sem apenas esconder conteúdo | PENDENTE |
| I4-05 | `Buyer`/`Viewer` por URL | Mesmo bloqueio, sem vazamento de dados | PENDENTE |
| I4-06 | API `/api/filiais` | `TenantAdmin`, `Buyer`, `Viewer` recebem `403 Forbidden` em GET/POST/PUT/DELETE | PENDENTE |
| I4-07 | API `/api/tenant/branches` | Mesmos papéis recebem `403 Forbidden` em todas as operações | PENDENTE |
| I4-08 | IDOR | Usuário de Tenant A usa ID de filial de B | `403`/`404` conforme contrato, nunca dados ou mutação de B | PENDENTE |
| I4-09 | Administrador Geral | `/admin/filiais` lista, cria, edita, associa e consulta | Todas as operações permitidas e auditadas | PENDENTE |
| I4-10 | Integridade | Fixture antes/depois | Nenhuma filial, tabela, vínculo ou histórico é apagado/resetado | PENDENTE |

## 3. Item 12 — Landing Page Comercial Independente

| ID | Cenário | Resultado verificável | Estado |
|---|---|---|---|
| LP-01 | Isolamento de código | Projeto/entrada/rotas da landing não importam nem alteram aplicação operacional | PENDENTE |
| LP-02 | Conteúdo comercial | Cabeçalho, problema, benefícios, funcionalidades, FAQ e contato presentes | PENDENTE |
| LP-03 | CTAs | “Solicitar demonstração”, “Conhecer o sistema” e “Falar com um consultor” navegam para destino correto | PENDENTE |
| LP-04 | Formulário | Nome, empresa, segmento, cidade, WhatsApp, quantidade de fornecedores e dificuldade aceitos | PENDENTE |
| LP-05 | Consentimento LGPD | Consentimento explícito obrigatório, finalidade visível, sem submissão sem aceite | PENDENTE |
| LP-06 | 320–480 px | Sem overflow horizontal; menu, CTA, formulário e imagens utilizáveis | PENDENTE |
| LP-07 | 768–1024 px | Layout de tablet sem sobreposição ou perda de CTA | PENDENTE |
| LP-08 | Desktop | Layout, navegação, imagens e formulário legíveis | PENDENTE |
| LP-09 | Segurança de formulário | Validação, sanitização, anti-spam/rate limit e nenhum segredo no cliente | PENDENTE |
| LP-10 | Publicação | README de execução/publicação presente; nenhum DNS/deploy real sem autorização | PENDENTE |

## 4. Regressão, segurança e evidências

### 4.1 Regressão backend obrigatória

- `QuotationAndAgentLifecycleTests.cs`: ciclo de cotação, fornecedores e histórico.
- `ServiceAndPdfTests.cs`: serviços, fornecedores, portal e relatórios.
- `RelatoriosAndComparativoTests.cs`: relatórios, economia e comparativos.
- `Fase8Fase9Tests.cs`: assinatura, faturas e filiais existentes.
- `SaasMultiTenantSlugAndPricingTests.cs`: slug, limites e isolamento SaaS.
- `MultiTenancyIsolationTests.cs`: isolamento entre empresas e permissões.
- `EstoqueFiltroTests.cs` e `SincronizacaoIncrementalRealTests.cs`: regressões relacionadas a filial e dados por tenant.

### 4.2 Segurança

- Usar contas sintéticas por papel: `GeneralAdmin`, `TenantAdmin`, `Buyer`, `Viewer`.
- Usar dois tenants e IDs cruzados para IDOR.
- Interceptar o adaptador de mensagem e afirmar zero chamadas externas.
- Verificar `403` no servidor, não somente ausência de menu.
- Verificar logs/auditoria sem token, senha, e-mail de fornecedor desnecessário ou payload sensível.
- Não executar reset, migration destrutiva, cobrança real ou alteração em produção.

### 4.3 Evidência exigida por caso

Cada caso deve registrar build/commit, ambiente, papel, tenant, dados sintéticos, request/response sanitizados, screenshot quando visual, log de auditoria, resultado e severidade. Severidades: **Crítica** (vazamento, envio externo indevido, bypass de autorização, corrupção); **Alta** (fluxo principal quebrado, economia incorreta, duplicidade); **Média** (diagnóstico, histórico parcial ou responsividade); **Baixa** (cosmética).

## 5. Gates para homologação final

1. Tony Stark e Shuri concluem os patches sem alterações ocultas fora do escopo.
2. PostgreSQL de homologação em `127.0.0.1:5433` ou configuração documentada fica disponível.
3. A suíte backend executa sem falha de infraestrutura.
4. Todos os casos I1, I2, I3, I4 e LP críticos/altos passam.
5. Não há envio externo real, alteração de cobrança ou exclusão de dados.
6. Elliot Alderson revisa os casos de autorização e IDOR.
7. Nick Fury revisa evidências e emite o parecer final.

**Próxima ação:** após os patches frontend/backend, reexecutar esta matriz em homologação isolada e anexar os resultados; este documento não declara as correções aprovadas.
