# Relatório QA — Token e Portal Público do Fornecedor

**Projeto:** Nexo Compras  
**Responsável:** Heisenberg / Temperance Brennan  
**Especificação:** `DOCUMENTACAO/MISSAO_CRITICA_TOKEN_PORTAL_FORNECEDOR.md`  
**Data:** 2026-11-28  
**Status:** **BLOQUEADO**

## Diagnóstico

O PostgreSQL de homologação configurado em `127.0.0.1:5433` não está disponível. A verificação TCP retornou `False` e o baseline `dotnet test backend.tests --no-restore --verbosity minimal` falhou durante a inicialização do `DbInitializer`, com conexão recusada pelo PostgreSQL. Não é possível declarar sucesso de geração, acesso público, envio de proposta ou segurança sem executar contra a aplicação integrada.

Nenhum banco foi resetado, nenhuma migration foi executada, nenhuma publicação foi feita e nenhuma mensagem real foi enviada a fornecedores.

## Evidência existente inspecionada

`backend.tests/ServiceAndPdfTests.cs` já contém o fluxo integrado esperado: cria fornecedor e cotação de serviço, chama `POST /api/servicos/{id}/enviar`, lê `linkAcesso`, valida `/api/portal-servico/{token}/validar` e `/detalhes`, envia proposta em `/proposta`, consulta comparação e valida isolamento entre tenants. Esse teste também ficou bloqueado pela indisponibilidade do PostgreSQL.

## Bateria dos cinco testes críticos

Estados: **BLOQUEADO** = infraestrutura indisponível; **PENDENTE** = execução posterior necessária; **PASS/FAIL** somente após evidência observável.

### Teste 1 — Geração e persistência

| ID | Caso | Verificações | Estado |
|---|---|---|---|
| T1.1 | Criar cotação de serviço com fornecedor | Cotação pertence ao tenant autenticado e fornecedor está vinculado | BLOQUEADO |
| T1.2 | Solicitar envio | `POST /api/servicos/{cotacaoId}/enviar` responde somente após gerar acesso real | BLOQUEADO |
| T1.3 | Token seguro | Token não é GUID previsível, timestamp, CNPJ ou sequência; entropia e comprimento adequados | BLOQUEADO |
| T1.4 | Persistência | Token/hash, tenant, cotação, fornecedor, criação, expiração e status persistem | BLOQUEADO |
| T1.5 | URL | `linkAcesso` é HTTPS em configuração de produção e aponta para endpoint público válido | BLOQUEADO |
| T1.6 | Histórico | Evento registra ator, cotação, fornecedor, horário e resultado sem expor segredo | BLOQUEADO |

### Teste 2 — Acesso público anônimo

| ID | Caso | Verificações | Estado |
|---|---|---|---|
| T2.1 | Janela anônima | `GET /api/portal-servico/{token}/validar` e `/detalhes` funcionam sem login administrativo | BLOQUEADO |
| T2.2 | Conteúdo autorizado | Exibe somente cotação, atividades e campos permitidos do fornecedor autorizado | BLOQUEADO |
| T2.3 | Sem painel | Portal não exige JWT do cliente nem expõe rotas administrativas | BLOQUEADO |
| T2.4 | Token inválido | Página/API explicativa, sem dados e sem stack trace | BLOQUEADO |

### Teste 3 — Envio de proposta e painel

| ID | Caso | Verificações | Estado |
|---|---|---|---|
| T3.1 | Proposta válida | `POST /api/portal-servico/{token}/proposta` persiste valores, condições, prazos e etapas | BLOQUEADO |
| T3.2 | Confirmação pública | Portal confirma recebimento somente após resposta 2xx real | BLOQUEADO |
| T3.3 | Painel do cliente | Comparação da cotação mostra proposta e fornecedor corretos | BLOQUEADO |
| T3.4 | Estado/histórico | Cotação e timeline/auditoria refletem recebimento sem duplicar evento | BLOQUEADO |
| T3.5 | Dados inválidos | Campos obrigatórios e valores incoerentes são rejeitados sem escrita parcial | BLOQUEADO |

### Teste 4 — Segurança

| ID | Caso | Verificações | Estado |
|---|---|---|---|
| T4.1 | Token aleatório/inválido | `404`/resposta segura, sem enumeração ou detalhe interno | BLOQUEADO |
| T4.2 | Token revogado | Acesso negado após revogação, mesmo com URL anteriormente válida | BLOQUEADO |
| T4.3 | Token expirado | Acesso negado após `expiresAt`, com relógio controlado | BLOQUEADO |
| T4.4 | Troca de IDs | Alterar cotação/fornecedor na URL ou payload não muda o escopo autorizado | BLOQUEADO |
| T4.5 | Token de outro fornecedor | Fornecedor B não acessa cotação concedida ao fornecedor A | BLOQUEADO |
| T4.6 | Outro tenant | Token de Tenant A nunca revela dados de Tenant B | BLOQUEADO |
| T4.7 | Rate limit/logs | Tentativas repetidas são limitadas; logs não registram token em claro | BLOQUEADO |
| T4.8 | Transporte | Homologação/produção usam HTTPS; nenhum link HTTP/localhost é gerado | BLOQUEADO |

### Teste 5 — Regressão, múltiplos fornecedores e duplicidade

| ID | Caso | Verificações | Estado |
|---|---|---|---|
| T5.1 | Dois fornecedores | Cada fornecedor recebe token próprio e vê somente seu escopo | BLOQUEADO |
| T5.2 | Reenvio | Gerar novo link segue política documentada e não revoga indevidamente outros acessos | BLOQUEADO |
| T5.3 | Envio duplicado | Repetir envio não cria tokens/propostas/eventos inconsistentes | BLOQUEADO |
| T5.4 | Fluxo legado | `QuotationAndAgentLifecycleTests.cs` e `ServiceAndPdfTests.cs` permanecem verdes | BLOQUEADO |
| T5.5 | Multi-tenancy | `MultiTenancyIsolationTests.cs` continua isolando fornecedores e cotações | BLOQUEADO |

## Critérios de aprovação

O item 8 só poderá ser considerado aprovado quando:

1. O PostgreSQL de homologação estiver acessível e isolado.
2. O fluxo T1–T5 for executado com dados sintéticos e resultado registrado.
3. O link for aberto em janela anônima real, sem login, e validado por resposta observável.
4. A proposta aparecer no painel correto e não em outro tenant/fornecedor.
5. Tokens inválidos, revogados, expirados e adulterados forem negados.
6. Não houver envio externo real durante os testes.
7. O baseline backend estiver verde ou as falhas forem classificadas e aprovadas pelo responsável.

## Desbloqueio

Disponibilizar o PostgreSQL de homologação em `127.0.0.1:5433` (ou atualizar a configuração documentada para uma instância isolada equivalente), sem resetar dados e sem usar produção. Depois disso, executar novamente a suíte e abrir o `linkAcesso` em janela anônima antes de emitir aprovação.
