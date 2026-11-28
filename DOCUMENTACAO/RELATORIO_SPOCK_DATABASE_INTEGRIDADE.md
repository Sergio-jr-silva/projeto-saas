# Relatório Técnico — Diagnóstico e Integridade de Banco de Dados

**Agente:** Spock (Database Engineer)  
**Revisão prevista:** Nick Fury / Tony Stark  
**Prioridade:** P0  
**Data da inspeção:** 2026-11-28  
**Escopo:** Itens 1, 2, 3 e 4 da Parte 2 e Item 15 da Parte 6 da missão `MISSAO_12_AGENTES_NEXO_COMPRAS.md`.

## Resumo executivo

Inspeção realizada em modo somente leitura sobre modelos EF Core, `NexoDbContext`, controllers relacionados e scripts SQL do projeto `NEXO-COMPRAS`. Não foi executado reset, migration, exclusão, escrita em banco, nem alteração em arquivos `.cs`. A estrutura do modelo apresenta base de integridade razoável (FKs, índices, filtros de tenant, `DeleteBehavior`), porém há riscos de integridade operacional/processual que devem ser tratados antes de declarar os itens como corrigidos.

| Item | Diagnóstico DB | Status |
|---|---|---|
| 1. Cotações de Serviços | Estrutura e FKs principais existem; falta garantia transacional/idempotente no envio/reenvio e não há registro persistido de resultado por fornecedor no envio | **Risco médio/alto** |
| 2. Economias/Indicadores | `EconomiaRealizada` existe em `Cotacoes` e `CotacoesServico`; cálculo de serviço só considera contratado-aprovado; relatório de produtos usa `Status == "Aprovada"` — regra correta, mas depende de consistência do fluxo de aprovação | **Risco médio** |
| 3. Assinatura sem vitrine de planos | Tabelas de planos/assinaturas/faturas preservadas no modelo; alteração deve ser apenas UI/API de exposição, sem migration destrutiva | **Compatível se UI-only** |
| 4. Filiais restritas ao Admin Geral | Tabelas/relacionamentos de filiais preservados; DB não exige destruição; controle atual de controller não é restrito a PlatformAdmin e há resolução de tenant por header/query | **Risco alto de autorização** |

## Artefatos inspecionados

- `NEXO-COMPRAS/backend/Data/NexoDbContext.cs`
- `NEXO-COMPRAS/backend/Models/ServiceModels.cs`
- `NEXO-COMPRAS/backend/Models/OperationModels.cs`
- `NEXO-COMPRAS/backend/Models/TenantModels.cs`
- `NEXO-COMPRAS/backend/Controllers/ServicosController.cs`
- `NEXO-COMPRAS/backend/Controllers/RelatoriosController.cs`
- `NEXO-COMPRAS/backend/Controllers/FiliaisController.cs`
- `NEXO-COMPRAS/database/scripts/01-roles.sql`
- `NEXO-COMPRAS/database/scripts/02-grants.sql`
- Especificação: `DOCUMENTACAO/MISSAO_12_AGENTES_NEXO_COMPRAS.md`

Observação: não foi encontrada pasta `backend/Migrations` no estado inspecionado; scripts SQL encontrados limitam-se a roles/grants PostgreSQL.

## Item 1 — Cotações de Serviços (envio/reenvio para fornecedores)

### Estrutura verificada

Entidades e relacionamentos no modelo:

- `CotacaoServico` (`ServiceModels.cs`): possui `TenantId`, `Numero`, `Status`, `TimelineJson`, `TotalEstimado`, `TotalContratado`, `EconomiaRealizada`, coleções `Atividades`, `Fornecedores`, `Anexos`.
- `AtividadeServico`: FK `CotacaoServicoId`, `TenantId`, `Ordem`, valores estimados. Configurada em DbContext com `HasOne(CotacaoServico).WithMany(Atividades).OnDelete(Cascade)`.
- `FornecedorServico`: FK `CotacaoServicoId`, FK `FornecedorId`, `TenantId`, `Status`, navegação 1:1 `Acesso` e `Proposta`. Índice único `(CotacaoServicoId, FornecedorId)`.
- `AcessoFornecedorServico`: FK `FornecedorServicoId` com índice único; `Token`, `CodigoHash`, `ExpiraEm`, `Revogado`, tentativas/bloqueio/visualizações.
- `PropostaServico`: FK `FornecedorServicoId` com índice único; valores comerciais, prazos, notas, `PontuacaoPonderada`. Cascade a partir de `FornecedorServico`.
- `PropostaServicoEtapa`: FK `PropostaServicoId` e `AtividadeServicoId`; índice único `(PropostaServicoId, AtividadeServicoId)`. `AtividadeServicoId` com `DeleteBehavior.Restrict`.
- `AnexoServico`: origem/referência genérica (`Origem`, `ReferenciaId`) e campos opcionais `CotacaoServicoId`/`PropostaServicoId`; índice `(Origem, ReferenciaId)`.

Evidências de DbContext:

- `TenantTables` inclui `cotacoes_servico`, `atividades_servico`, `fornecedores_servico`, `acessos_fornecedor_servico`, `propostas_servico`, `proposta_servico_etapas`, `anexos_servico`, `ordens_servico`.
- Índices/constraints: `CotacaoServico` único `(TenantId, Numero)`; `FornecedorServico` único `(CotacaoServicoId, FornecedorId)`; `AcessoFornecedorServico` único `FornecedorServicoId`; `PropostaServico` único `FornecedorServicoId`; `PropostaServicoEtapa` único `(PropostaServicoId, AtividadeServicoId)`.
- Query filters por tenant aplicados para todas as entidades de serviço.

### Diagnóstico de integridade

**Pontos positivos:**
- O vínculo fornecedor-cotação é protegido contra duplicidade por índice único `(CotacaoServicoId, FornecedorId)`.
- O acesso público do fornecedor tem cardinalidade 1:1 com `FornecedorServico`, reduzindo ambiguidade de token por convite.
- Proposta tem cardinalidade 1:1 por `FornecedorServico`, evitando múltiplas propostas ativas no mesmo vínculo (ao custo de não versionar histórico de propostas; ver risco).
- Cascades principais evitam órfãos: remover `CotacaoServico` cascateia atividades/fornecedores; remover `FornecedorServico` cascateia acesso/proposta.

**Riscos encontrados:**

1. **Envio/reenvio não idempotente e sem trilha por fornecedor.** `ServicosController.EnviarParaFornecedores` (linhas ~311-354) percorre todos os fornecedores, cria `AcessoFornecedorServico` apenas quando `Acesso == null`, mas não registra evento de envio por fornecedor, não diferencia "já enviado" de "novo envio", não persiste resultado de integração externa e não altera `ExpiraEm`/token em reenvio. O status do fornecedor é sempre setado para `Convidado`.
2. **Sem garantia explícita de transação de negócio para envio.** O método faz alterações em entidades e chama `SaveChangesAsync()` uma vez ao final; não há transação explícita com tratamento por fornecedor. Se futuramente houver integração externa (e-mail/WhatsApp/ERP), falha parcial pode gerar estado inconsistente entre "enviado externamente" e "persistido".
3. **Histórico de envio insuficiente.** `TimelineJson` existe em `CotacaoServico`, mas o endpoint de envio não adiciona evento à timeline. O requisito pede registrar histórico da operação e preservar histórico da cotação.
4. **Reenvio pode invalidar expectativa de segurança/comunicação.** Como o acesso é 1:1 e o token não é rotacionado no reenvio, não há política clara de revogação/expiração em reenvio. Se houver necessidade de novo código, o modelo suporta `Revogado`/`ExpiraEm`, mas o fluxo não usa.
5. **Anexos com referência polimórfica.** `AnexoServico` usa `Origem + ReferenciaId` sem FK forte para a origem; isso permite órfãos lógicos se a referência for removida por fluxo fora do cascade esperado. Os campos `CotacaoServicoId`/`PropostaServicoId` existem, mas a integridade depende do uso consistente pela aplicação.
6. **Ausência de versionamento de proposta.** `PropostaServico` 1:1 por fornecedor impede histórico de versões da proposta; reenvio/correção pode sobrescrever dados sem trilha, dependendo da implementação do portal.

### Recomendações DB (sem executar agora)

- Criar tabela de eventos de envio `cotacao_servico_envios` (tenant, cotacao_servico_id, fornecedor_servico_id, canal, status, tentativa, payload_hash, erro, enviado_em, usuario_id) com índice por cotação/fornecedor/data.
- Em reenvio, registrar evento e decidir política: manter token ativo até expirar ou revogar/rotacionar com trilha.
- Adicionar constraint/check para status conhecidos ou tabela de domínio (evita status inválidos).
- Avaliar FK forte para anexos por origem (duas FKs anuláveis com check XOR) ou tabela por tipo.
- Garantir transação por operação de envio; se integração externa existir, usar padrão outbox/idempotency key.

## Item 2 — Relatórios, Economias e Indicadores

### Estrutura verificada

- `Cotacao` (produto): possui `Status`, `TotalAprovado`, `EconomiaPotencial`, `EconomiaRealizada` (`OperationModels.cs`, linhas ~68-89; DbContext mapeia precisões).
- `CotacaoServico`: possui `TotalEstimado`, `TotalContratado`, `EconomiaRealizada` (`ServiceModels.cs`, linhas ~69-72); não possui `EconomiaPotencial` explícita.
- Aprovação de serviço (`ServicosController.AprovarCotacao`, linhas ~552-651): define `FornecedorVencedorId`, `PropostaVencedoraId`, `TotalContratado = proposta.ValorTotal`, `EconomiaRealizada = max(TotalEstimado - proposta.ValorTotal, 0)`, status `Contratada`, gera `OrdemServico`.
- Relatório de economia de produtos (`RelatoriosController.RelatorioEconomia`, linhas ~134-198): filtra `Cotacoes` com `Status == "Aprovada"` e soma `EconomiaRealizada/EconomiaPotencial/TotalAprovado`.
- Relatório de saving (`RelatorioCotacoesSaving`, linhas ~900+): filtra `Status == "Aprovada" || TotalAprovado > 0`.
- Relatório de serviços (`RelatorioServicos`, linhas ~408-506): soma `EconomiaRealizada` de cotações de serviço e agrega por categoria/top fornecedores; inclui cotações em vários status na listagem, mas os valores vêm dos campos persistidos.

### Diagnóstico de integridade

**Pontos positivos:**
- A economia realizada de serviço é calculada no ato de aprovação/contratação com base na proposta vencedora, não em propostas não selecionadas.
- `RelatorioEconomia` usa `Status == "Aprovada"`, o que evita inflar economia realizada com cotações abertas/em análise/canceladas, desde que o status seja confiável.
- Campos monetários têm precisão definida (`decimal(15,2)`/`decimal(12,2)` conforme caso).

**Riscos encontrados:**

1. **Regra de economia potencial não está formalizada no modelo de serviço.** `CotacaoServico` não tem `EconomiaPotencial`; se a UI/reporting criar potencial, deve ser claramente separado e não somar em realizada.
2. **`RelatorioCotacoesSaving` aceita `TotalAprovado > 0` como critério alternativo.** Isso pode incluir registros com status inconsistente caso `TotalAprovado` tenha sido preenchido por fluxo indevido. Melhor exigir status aprovado/contratado e consistência do campo.
3. **Economia realizada é campo persistido, não derivado sob demanda.** Isso é bom para performance, mas exige regra única de escrita. Qualquer endpoint que altere `TotalEstimado`, `TotalContratado` ou status deve recalcular/validar `EconomiaRealizada`.
4. **Não há constraint DB garantindo coerência.** Ex.: `EconomiaRealizada >= 0`, `TotalContratado >= 0`, `Status='Contratada' => FornecedorVencedorId IS NOT NULL`, `Status='Aprovada'` em cotação produto com fornecedor aprovado, etc. Hoje a integridade é principalmente de aplicação.
5. **Relatórios/Indicadores podem compartilhar consultas, mas a separação é de contrato de API/UI.** O risco de negócio citado na missão é real: rotas/componentes iguais. No DB, a mitigação é garantir que cada endpoint use filtros semânticos corretos (realizada x potencial x operacional).

### Recomendações DB

- Adicionar checks: `EconomiaRealizada >= 0`, `EconomiaPotencial >= 0` onde aplicável, `TotalContratado >= 0`.
- Padronizar semântica: "realizada" somente status final contratado/aprovado com vencedor; "potencial" apenas simulação/comparativo, nunca somada à realizada.
- Em `CotacaoServico`, avaliar campos `EconomiaPotencial`, `DataContratacao`, `ContratoId/OrdemServicoId` para rastreabilidade.
- Criar view/materialized view ou consultas dedicadas para Relatórios, Economias e Indicadores, evitando reaproveitamento acidental.

## Item 3 — Assinatura sem vitrine de planos

### Estrutura verificada

- `Tenant` mantém `PlanoId`, `MensalidadeFinal`, `SituacaoFinanceira`, limites contratados e histórico comercial.
- `Plano`: catálogo com preços, limites e recursos; não há dependência de UI.
- `Assinatura`: `TenantId`, `PlanoId`, `Status`, `Ciclo`, datas, `Valor`, `Gateway`, `GatewayAssinaturaId`, coleção `Faturas`.
- `Fatura`: `TenantId`, `AssinaturaId?`, valor, status, vencimento/pagamento, gateway, comprovante.
- `SolicitacaoAlteracaoPlano`: permite cliente solicitar alteração para Admin Geral; preserva fluxo comercial sem expor vitrine pública na assinatura.
- DbContext registra índices/FKs e query filters por tenant para `assinaturas`, `faturas`, `planos` não é tenant-scoped (catálogo global) — adequado.
- Scripts SQL não contêm DROP/ALTER destrutivo; apenas roles/grants.

### Diagnóstico de integridade

**Compatível com a alteração solicitada, desde que seja somente UI/API de apresentação.** Remover a vitrine de planos disponíveis da tela de assinatura não requer exclusão de tabelas, colunas, FKs ou dados. Os dados de cobrança/assinatura permanecem em `Assinaturas`, `Faturas`, `TransacoesPagamento`, `Tenants` e `Planos`.

**Riscos a evitar:**
- Não remover `PlanoId`/FKs nem endpoints de cobrança usados por renovação/webhook.
- Não alterar cobranças existentes; qualquer mudança deve esconder somente componentes comerciais na tela do cliente.
- Garantir que `SolicitacaoAlteracaoPlano` continue funcional para upgrade/downgrade mediado pelo Admin Geral, se esse for o fluxo desejado.

## Item 4 — Filiais e Unidades restritas ao Administrador Geral

### Estrutura verificada

- `Filial` (`TenantModels.cs`): `TenantId`, código, CNPJ, endereço, contato, `Ativa`, token, vínculo opcional `AgenteId`.
- `Usuario` possui `FilialId` opcional; `Tenant` tem coleção `Filiais`.
- `ConfiguracaoTenant`, `Agente`, `Cotacao`, `PedidoCompra`, `CotacaoServico`, `OrdemServico` possuem `FilialId` opcional em vários pontos (rastreabilidade operacional).
- DbContext: `Filiais` no `TenantTables` e com query filter por tenant; índice `(TenantId)` e `(TenantId, Codigo)`; FK para `Agente` com `SetNull`.
- `FiliaisController`: `[Authorize(Roles = "TenantAdmin,Buyer,PlatformAdmin")]` e permite listar/criar/atualizar/desativar/estoque/token. Também resolve tenant por `X-Tenant-Slug`, `X-Tenant-Id`, query `tenantId` ou primeiro tenant ativo.

### Diagnóstico de integridade

**Integridade de dados pode ser preservada sem migration destrutiva.** A restrição solicitada é de autorização/visibilidade. Não é necessário excluir tabela `filiais`, histórico, vínculos ou dados existentes.

**Riscos encontrados:**

1. **Autorização insuficiente no controller.** `TenantAdmin` e `Buyer` ainda têm acesso; requisito pede exclusividade do Administrador Geral.
2. **Resolução de tenant perigosa.** `ObterTenantId()` aceita header/query e cai para "primeiro tenant ativo". Isso é inadequado para operação administrativa sensível e pode gerar exposição/IDOR se combinado a falhas de autorização.
3. **Ausência de política server-side explícita por operação.** O requisito exige validação no backend em cada operação. Esconder menu não basta.
4. **Impacto em dados existentes deve ser preservado.** Desativar/ocultar gestão no cliente não pode remover `FilialId` de cotações/pedidos/OS/usuários/agentes. Usar `SetNull`/restrições já existentes conforme modelo.
5. **Auditoria.** Operações administrativas de filiais devem registrar `LogAuditoria` com ator, tenant, filial, antes/depois.

### Recomendações DB/segurança de dados

- Manter tabela `filiais` e dados; alterar apenas autorização.
- Restringir endpoints a `PlatformAdmin`/perfil de Administrador Geral definido pelo produto.
- Remover fallback para "primeiro tenant ativo" em endpoints administrativos.
- Validar que `tenantId` do recurso pertence ao escopo autorizado; impedir IDOR por `id` de filial.
- Registrar auditoria para create/update/desativar/renovar/revogar token.

## Item 15 — Regras de segurança e publicação (impacto em DB)

| Regra | Situação observada | Risco |
|---|---|---|
| Não apagar dados de clientes | Nenhuma ação destrutiva executada nesta inspeção | OK |
| Não realizar reset do PostgreSQL | Não executado | OK |
| Não executar migrations destrutivas | Não executado; não há migrations no diretório inspecionado | OK |
| Não alterar cobranças reais | Não executado | OK |
| Não expor credenciais | Relatório não inclui segredos | OK |
| Backup/ambiente antes de alteração de banco | Não houve alteração de banco | Pendente antes de qualquer mudança futura |
| Separar dev/homolog/prod | Scripts roles/grants indicam ambiente dev; validar em pipeline | Atenção |

## Conclusões

1. **Item 1:** a base de dados/modelo suporta cotações de serviço, mas o fluxo de envio/reenvio precisa de reforço de idempotência, trilha por fornecedor e política transacional para evitar duplicidade operacional, perda de histórico ou estado ambíguo.
2. **Item 2:** economia realizada está modelada em cotações de produtos e serviços; a regra de negócio deve garantir que apenas cotações contratadas/aprovadas alimentem economia realizada. Há pontos de relatório que merecem critério mais estrito (`TotalAprovado > 0`).
3. **Item 3:** remover vitrine de planos na assinatura é compatível com preservação total de dados, desde que não haja alteração destrutiva em planos/assinaturas/faturas.
4. **Item 4:** restringir filiais ao Administrador Geral é viável sem migration destrutiva e sem apagar dados; o principal risco atual é autorização no backend, não estrutura relacional.

## Evidências técnicas (referências)

- `NexoDbContext.cs`: TenantTables de serviço (linhas 61-70), mapeamento CotacaoServico/FornecedorServico/Acesso/Proposta/Etapa/Anexo/OrdemServico (272-367), filtros por tenant (454-461), SaveChanges com tenant enforcement (469-490).
- `ServiceModels.cs`: CotacaoServico (9-84), AtividadeServico (89-106), FornecedorServico (111-129), AcessoFornecedorServico (134-150), PropostaServico (156-207), PropostaServicoEtapa (212-226), AnexoServico (231-243), OrdemServico (248-300).
- `OperationModels.cs`: Cotacao.EconomiaPotencial/EconomiaRealizada (84-85), CotacaoFornecedor/Resposta.
- `TenantModels.cs`: Tenant/Plano/Assinatura/Fatura/Filial/Usuario/SolicitacaoAlteracaoPlano.
- `ServicosController.cs`: criação com tokens (277-301), envio/reenvio `POST {id}/enviar` (311-354), aprovação calcula economia realizada (552-651).
- `RelatoriosController.cs`: economia produtos filtra `Status == "Aprovada"` (134-198); saving aceita `Aprovada || TotalAprovado > 0` (900+); serviços agrega economia realizada (408-506).
- `FiliaisController.cs`: `[Authorize(Roles = "TenantAdmin,Buyer,PlatformAdmin")]` e resolução de tenant por headers/query/fallback (14-49).

## Limitações da inspeção

- Não foi executada consulta em banco real/dev/prod; diagnóstico baseado em código e metadados do EF Core.
- Não foram inspecionadas migrations EF (pasta ausente no caminho verificado) nem schema PostgreSQL efetivo em execução.
- Não foram inspecionados testes automatizados de integração/regressão para esses fluxos.
- Não foram alterados arquivos `.cs` nem gerada migration corretiva.