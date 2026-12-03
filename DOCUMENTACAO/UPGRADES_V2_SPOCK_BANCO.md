# UPGRADES V2 — Diagnóstico de Banco de Dados e Migrations (Spock)

**Projeto:** NEXO COMPRAS  
**Branch de trabalho:** `feat/nexo-upgrades-expansao`  
**Data:** 2026-11-28  
**Responsável:** Spock — Database Engineer  
**Escopo:** somente leitura no código; nenhuma migration executada; nenhum dado real alterado; nenhum commit/push/deploy.

## Fontes inspecionadas

- `NEXO-COMPRAS/backend/Models/OperationModels.cs`
- `NEXO-COMPRAS/backend/Models/ServiceModels.cs`
- `NEXO-COMPRAS/backend/Models/TenantModels.cs`
- `NEXO-COMPRAS/backend/Models/BaseEntity.cs`
- `NEXO-COMPRAS/backend/Data/NexoDbContext.cs`
- `NEXO-COMPRAS/backend/Controllers/ProdutosController.cs`
- `NEXO-COMPRAS/backend/Controllers/CotacoesController.cs`
- `NEXO-COMPRAS/backend/Controllers/PedidosController.cs`
- `NEXO-COMPRAS/backend/Services/ComparacaoService.cs`
- `NEXO-COMPRAS/backend/DTOs/AuthAndAdminDtos.cs`
- `NEXO-COMPRAS/backend/Migrations/` (ausente; não há migrations EF versionadas no diretório)
- `NEXO-COMPRAS/database/scripts/01-roles.sql`, `02-grants.sql` (apenas roles/grants; sem DDL de tabelas de negócio)

Busca textual realizada no backend: `PrecoAnterior|UltimoPreco|PrecoCompraAnterior|PrecoUltimaCompra|preco_anterior`, `LeadComercial|LeadLanding|class Lead|DbSet<.*Lead`, `Aplicar*recomend*` em backend/frontend. Não foram encontradas correspondências para campo "Preço anterior" de produto nem para entidade/DbSet de lead comercial.

---

## 1) Produtos — Preço anterior (Seção 3)

### Achado

**Não existe campo de "Preço anterior"** no modelo `Produto` nem em DTOs/controladores com a semântica solicitada ("preço anterior", distinto do preço atual e não substituído automaticamente por ele).

Campos existentes relacionados a preço/custo em `Produto` (`OperationModels.cs:13-16`):

| Campo | Tipo C# | EF Core/DB | Nulável | Regra atual |
|---|---:|---|---:|---|
| `PrecoVenda` | `decimal` | `numeric(15,4)` (`NexoDbContext.cs:145`) | NÃO (default 0) | Preço de venda informado/manual ou sincronizado. |
| `CustoAtual` | `decimal` | `numeric(15,4)` (`:146`) | NÃO (default 0) | Custo atual. |
| `UltimoCusto` | `decimal` | `numeric(15,4)` (`:147`) | NÃO (default 0) | "Último preço de compra conhecido" (comentário no modelo). Atualizado pela sincronização do agente quando há último custo/data (`AgentController.cs:389-397`) e usado como referência em cotação/comparação/relatórios. No `POST /api/produtos`, é inicializado com `CustoAtual` (`ProdutosController.cs:146`). |
| `UltimaCompraEm` | `DateTime?` | sem precisão específica | SIM | Data da última compra conhecida. |

Evidências de uso: `ProdutosController.cs:19,21,146`; `CotacoesController.cs:95,287`; `PedidosController.cs:335`; `ComparacaoService.cs:88,98`; `RelatoriosController.cs:318-319,332,881`; `HistoricoController.cs:68,104`; `AgentController.cs:389-397`.

**Conclusão:** `UltimoCusto` não é o mesmo que "Preço anterior" para exibição/auditoria de variação de preço atual vs anterior. Ele representa o último custo de compra conhecido e pode ser sobrescrito por sincronização/fluxos de compra. A Seção 3 requer um campo dedicado para preço anterior.

### Alteração segura planejada (não executada)

Objetivo: adicionar `PrecoAnterior` ao produto, isolado por `TenantId` (já existente na tabela `produtos`), sem substituir automaticamente `PrecoVenda`/`CustoAtual` e sem confundir com preço atual.

#### EF Core (planejado)

Em `Models/OperationModels.cs`, classe `Produto`:

```csharp
/// <summary>Preço anterior registrado antes da última alteração de preço. 0 = não informado. Não substitui PrecoVenda/CustoAtual automaticamente.</summary>
public decimal PrecoAnterior { get; set; } = 0m;
```

Em `Data/NexoDbContext.cs`, mapeamento de `Produto`:

```csharp
e.Property(x => x.PrecoAnterior).HasPrecision(18, 2).HasDefaultValue(0m);
```

Observação de tipo: a tarefa solicita `NUMERIC(18,2)`. O modelo atual usa `numeric(15,4)` para custos/preços existentes; manter `18,2` para `PrecoAnterior` atende ao requisito explícito e é compatível com valores monetários. Não alterar tipos existentes.

DTO/Controller (planejado, quando implementar): expor `PrecoAnterior` em `ProdutoDto` e aceitar somente por fluxo explícito que defina regra de negócio (ex.: ao atualizar preço, mover preço atual para anterior), **nunca** sobrescrever automaticamente `PrecoVenda` em sync/importação. Não incluir em `CreateProdutoRequest` como substituto do preço atual; se incluído, tratar como campo informativo separado.

#### SQL PostgreSQL não destrutivo e idempotente (planejado)

```sql
-- UPGRADES V2 / Seção 3 — Preço anterior em produtos
-- Não destrutivo, idempotente. Não altera PrecoVenda/CustoAtual.
BEGIN;

ALTER TABLE IF EXISTS public."Produtos"
    ADD COLUMN IF NOT EXISTS "PrecoAnterior" numeric(18,2) NOT NULL DEFAULT 0;

COMMENT ON COLUMN public."Produtos"."PrecoAnterior"
    IS 'Preço anterior registrado antes da última alteração de preço. 0 = não informado. Não substitui preço atual automaticamente.';

COMMIT;
```

Verificação pós-migration (somente leitura):

```sql
SELECT column_name, data_type, numeric_precision, numeric_scale, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'Produtos' AND column_name = 'PrecoAnterior';
```

Risco/compatibilidade: coluna com default 0 e NOT NULL é segura para linhas existentes. Não exige backfill destrutivo. Não altera PK/FK/índices existentes. `TenantId` já existe em `Produtos` (`OperationModels.cs:5`, índice/filtro EF em `NexoDbContext.cs:438`).

---

## 2) Botão "Aplicar esta recomendação" (Seção 8)

### Achado funcional

Não foi encontrado endpoint ou handler com nome "Aplicar esta recomendação" no backend, nem correspondência textual no frontend `src` para `aplicar/recomendação/escolhas`. A recomendação é **calculada on-the-fly** e a persistência da decisão ocorre pela aprovação.

Fluxo real identificado:

1. **Cálculo da recomendação (sem persistência da recomendação):** `GET /api/cotacoes/{id}/comparacao` (`CotacoesController.cs:208-215`) chama `ComparacaoService.Comparar(...)` (`ComparacaoService.cs:40-113,117-148`). Retorna `RecomendacaoDto(Tipo, Escolhas, CustoEfetivoTotal, Justificativa)`, onde `Escolhas` é `Dictionary<CotacaoItemId, CotacaoFornecedorId>`.
2. **Persistência da decisão do comprador:** `POST /api/cotacoes/{id}/aprovar` (`CotacoesController.cs:218-362`, `[Authorize(Roles="TenantAdmin,Buyer")]`) recebe `AprovarCotacaoRequest(Dictionary<Guid, Guid> Escolhas, string? Observacao)` (`DTOs/AuthAndAdminDtos.cs:238`). Valida cotação aberta, existência de propostas, pertencimento do item à cotação e oferta do fornecedor para o item (`:224-236`). Calcula economia por `ComparacaoService.CalcularEconomia` (`:238`, `ComparacaoService.cs:150-175`).
3. **Persistência por item:** grava `CotacaoItem.CotacaoFornecedorEscolhidoId` para cada escolha (`:240`). Itens não escolhidos ficam `null`.
4. **Persistência por fornecedor/cotação:** atualiza `CotacaoFornecedor.Status` para `Aprovada`/`NaoSelecionada` preservando `Cancelada` (`:241-243`); atualiza `Cotacao.Status="Aprovada"`, `AprovadaPorId/Nome/Em`, `ObservacaoAprovacao`, `TotalAprovado`, `EconomiaPotencial`, `EconomiaRealizada` (`:257-259`).
5. **Efeitos colaterais persistidos:** insere `HistoricoPreco` com `Origem="cotacao"` (`:245-255`) e cria `PedidoCompra`/`PedidoCompraItem` por fornecedor vencedor (`:261-357`), com `TimelineJson` inicial.
6. **Auditoria:** `audit.Add("CotacaoAprovada", ...)` com escolhas e contagem de pedidos (`:359`).

Implicação para o botão "Aplicar esta recomendação": a UI pode aplicar a recomendação enviando `recomendacao.escolhas` para `/aprovar`; hoje não há endpoint dedicado que persista "recomendação aplicada" como evento separado. Se a Seção 8 exigir rastreabilidade explícita da ação "aplicar recomendação" (antes/após aprovação, ou sem aprovar), será necessário desenho adicional — não implementado aqui.

### Integridade referencial, constraints e índices

| Entidade/Tabela | TenantId | PK | FKs relevantes | Índices/constraints | Observações |
|---|---:|---|---|---|---|
| `Cotacao` | Sim (`:70`) | `BaseEntity.Id` | Sem FK explícita para usuário aprovador; `FilialId` opcional sem FK configurada no trecho. | `IX (TenantId, Numero) UNIQUE` (`NexoDbContext.cs:174`); filtro global por tenant (`:441`). | Status/economia/aprovação persistidos na própria cotação. |
| `CotacaoItem` | Sim (`:93`) | `BaseEntity.Id` | `CotacaoId -> Cotacoes.Id` CASCADE (`:188`). `ProdutoId` **sem FK** configurada. `CotacaoFornecedorEscolhidoId` **sem FK** configurada. | `IX (CotacaoId)` (`:183`); filtro global (`:442`). | Risco de integridade: `CotacaoFornecedorEscolhidoId` pode apontar para CF inexistente/ de outra cotação se escrito fora da validação atual; `ProdutoId` sem FK pode ficar órfão. A validação existe no controller, mas não há constraint de banco. |
| `CotacaoFornecedor` | Sim (`:109`) | `BaseEntity.Id` | `CotacaoId -> Cotacoes.Id` CASCADE (`:193`); `FornecedorId -> Fornecedores.Id` RESTRICT (`:194`). | `IX (CotacaoId, FornecedorId) UNIQUE` (`:192`); filtro global (`:443`). | Boa integridade para fornecedor/cotação. |
| `RespostaCotacao` | Sim (`:138`) | `BaseEntity.Id` | `CotacaoFornecedorId -> CotacaoFornecedores.Id` CASCADE, 1:1 (`:208`); `UNIQUE(CotacaoFornecedorId)` (`:205`). | Filtro global (`:445`). | Correto para uma resposta por CF. |
| `RespostaCotacaoItem` | Sim (`:157`) | `BaseEntity.Id` | `RespostaCotacaoId -> RespostasCotacao.Id` CASCADE (`:223`). `CotacaoItemId` **sem FK** configurada. | `IX (RespostaCotacaoId, CotacaoItemId) UNIQUE` (`:212`); filtro global (`:446`). | Risco: item pode referenciar CotacaoItem inválido sem constraint de banco. |
| `PedidoCompra` | Sim (`:188`) | `BaseEntity.Id` | `CotacaoId -> Cotacoes.Id` SET NULL (`:247`); `FornecedorId -> Fornecedores.Id` RESTRICT (`:248`); `FilialId` relação declarada no modelo, sem FK explícita no trecho. | `IX (TenantId, Numero) UNIQUE` (`:237`); filtro global (`:448`). | Boa integridade principal. `CotacaoId` pode ser nulo; apagar cotação não apaga pedido (SetNull). |
| `PedidoCompraItem` | Sim (`:222`) | `BaseEntity.Id` | `PedidoCompraId -> PedidosCompra.Id` CASCADE (`:268`); `ProdutoId -> Produtos.Id` RESTRICT (`:269`). | `IX (PedidoCompraId)` (`:253`); filtro global (`:449`). | Boa integridade. |

### Persistência da decisão por TenantId

- Todas as entidades envolvidas implementam `ITenantEntity` e possuem filtros globais de tenant no `NexoDbContext`.
- `SaveChangesAsync` preenche `TenantId` vazio com tenant corrente e bloqueia gravação cross-tenant quando `BypassRls` é falso (`NexoDbContext.cs:470-491`).
- `CotacoesController.Aprovar` atribui `TenantId` explicitamente aos `PedidoCompra` e `PedidoCompraItem` criados (`:300,333`).
- `HistoricoPreco` criado na aprovação **não atribui TenantId explicitamente** no trecho (`:252-253`), mas herda de `ITenantEntity`; o `SaveChangesAsync` deve preencher pelo contexto. Ponto a confirmar em teste de integração.

### Recomendações não destrutivas (planejadas)

1. **Adicionar FKs faltantes** (idempotente, após validar dados órfãos):
   - `CotacaoItens.CotacaoFornecedorEscolhidoId -> CotacaoFornecedores.Id` ON DELETE SET NULL.
   - `CotacaoItens.ProdutoId -> Produtos.Id` ON DELETE RESTRICT (ou SET NULL conforme regra de negócio; requer avaliar semântica).
   - `RespostaCotacaoItens.CotacaoItemId -> CotacaoItens.Id` ON DELETE CASCADE.
2. **Índices de apoio:** `CotacaoItens(TenantId, CotacaoFornecedorEscolhidoId)` e `RespostaCotacaoItens(TenantId, CotacaoItemId)` se consultas/reporting precisarem; validar cardinalidade antes.
3. **Rastreabilidade "Aplicar recomendação":** se Seção 8 exigir, registrar evento de auditoria específico (ex.: `CotacaoRecomendacaoAplicada`) com snapshot das escolhas/recomendação e usuário; não confundir com aprovação.

SQL planejado (somente após checagem de órfãos; **não executar sem validação**):

```sql
-- Verificação prévia de órfãos (somente leitura)
SELECT ci."Id" FROM "CotacaoItens" ci
LEFT JOIN "CotacaoFornecedores" cf ON cf."Id" = ci."CotacaoFornecedorEscolhidoId"
WHERE ci."CotacaoFornecedorEscolhidoId" IS NOT NULL AND cf."Id" IS NULL;

SELECT ci."Id" FROM "CotacaoItens" ci
LEFT JOIN "Produtos" p ON p."Id" = ci."ProdutoId"
WHERE p."Id" IS NULL;

SELECT ri."Id" FROM "RespostaCotacaoItens" ri
LEFT JOIN "CotacaoItens" ci ON ci."Id" = ri."CotacaoItemId"
WHERE ci."Id" IS NULL;
```

```sql
-- Aplicar apenas após validação de órfãos = 0
BEGIN;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_CotacaoItens_CotacaoFornecedores_Escolhido') THEN
    ALTER TABLE public."CotacaoItens"
      ADD CONSTRAINT "FK_CotacaoItens_CotacaoFornecedores_Escolhido"
      FOREIGN KEY ("CotacaoFornecedorEscolhidoId") REFERENCES public."CotacaoFornecedores"("Id")
      ON DELETE SET NULL;
  END IF;
END $$;
COMMIT;
```

As FKs de `ProdutoId` e `RespostaCotacaoItem.CotacaoItemId` exigem decisão de negócio sobre ON DELETE e limpeza prévia de órfãos; não incluí execução automática.

---

## 3) Landing page — Formulário comercial (Seção 4.2)

### Achado

**Não existe tabela/entidade de lead comercial** no backend inspecionado. Busca por `LeadComercial|LeadLanding|class Lead\b|DbSet<.*Lead|SolicitacaoComercial` em `*.cs` não retornou entidade de domínio; os matches encontrados foram apenas `LeadTimePadraoDias` (configuração de prazo). Não há `DbSet` correspondente no `NexoDbContext`.

### Schema seguro planejado (não executado)

Entidade proposta: `LeadComercial` (nome pode ser ajustado pelo padrão do projeto), isolada por ausência de TenantId se for lead público pré-cadastro; se for lead associado a tenant/landing específica, incluir `TenantId` opcional. Como é formulário comercial da landing, **não** deve depender de tenant autenticado; tratar como dado público controlado pela plataforma.

Campos solicitados: nome, empresa, whatsapp, segmento, cidade, qtd_produtos, criado_em, origem.

#### EF Core (planejado)

```csharp
public class LeadComercial : BaseEntity
{
    public string Nome { get; set; } = string.Empty;
    public string Empresa { get; set; } = string.Empty;
    public string Whatsapp { get; set; } = string.Empty;
    public string Segmento { get; set; } = string.Empty;
    public string Cidade { get; set; } = string.Empty;
    public int? QtdProdutos { get; set; }
    public string Origem { get; set; } = "landing"; // landing, whatsapp, indicacao etc.
    // BaseEntity.DataCriacao cobre criado_em (UTC).
}
```

`NexoDbContext` (planejado):

```csharp
public DbSet<LeadComercial> LeadsComerciais => Set<LeadComercial>();

b.Entity<LeadComercial>(e =>
{
    e.ToTable("LeadsComerciais");
    e.Property(x => x.Nome).HasMaxLength(150).IsRequired();
    e.Property(x => x.Empresa).HasMaxLength(200);
    e.Property(x => x.Whatsapp).HasMaxLength(30);
    e.Property(x => x.Segmento).HasMaxLength(100);
    e.Property(x => x.Cidade).HasMaxLength(120);
    e.Property(x => x.Origem).HasMaxLength(50).HasDefaultValue("landing");
    e.Property(x => x.QtdProdutos);
    e.HasIndex(x => x.DataCriacao);
    e.HasIndex(x => x.Whatsapp);
});
```

Decisão de isolamento: **sem TenantId** por padrão, pois lead vem da landing pública antes do cadastro. Se futuramente houver landing por tenant, adicionar `TenantId` nullable + filtro; não presumir agora. Não incluir dados sensíveis desnecessários; WhatsApp/nome devem ter tratamento LGPD/política de retenção definida pelo produto.

#### SQL PostgreSQL não destrutivo e idempotente (planejado)

```sql
-- UPGRADES V2 / Seção 4.2 — Leads comerciais da landing
-- Não destrutivo, idempotente.
BEGIN;

CREATE TABLE IF NOT EXISTS public."LeadsComerciais" (
    "Id" uuid NOT NULL,
    "Nome" character varying(150) NOT NULL,
    "Empresa" character varying(200) NOT NULL DEFAULT '',
    "Whatsapp" character varying(30) NOT NULL DEFAULT '',
    "Segmento" character varying(100) NOT NULL DEFAULT '',
    "Cidade" character varying(120) NOT NULL DEFAULT '',
    "QtdProdutos" integer NULL,
    "Origem" character varying(50) NOT NULL DEFAULT 'landing',
    "DataCriacao" timestamp with time zone NOT NULL DEFAULT now(),
    "DataAtualizacao" timestamp with time zone NULL,
    CONSTRAINT "PK_LeadsComerciais" PRIMARY KEY ("Id")
);

CREATE INDEX IF NOT EXISTS "IX_LeadsComerciais_DataCriacao" ON public."LeadsComerciais" ("DataCriacao");
CREATE INDEX IF NOT EXISTS "IX_LeadsComerciais_Whatsapp" ON public."LeadsComerciais" ("Whatsapp");

COMMENT ON TABLE public."LeadsComerciais" IS 'Leads comerciais capturados pela landing/formulário público. Sem TenantId por ser pré-cadastro.';

COMMIT;
```

Validação pós-migration (somente leitura):

```sql
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema='public' AND table_name='LeadsComerciais'
ORDER BY ordinal_position;
```

Riscos/controles: endpoint público deve ter rate limit, captcha/antispam, validação de tamanho, normalização de WhatsApp e política de privacidade. Não expor listagem publicamente.

---

## Resumo executivo

| Item | Status | Ação de banco |
|---|---|---|
| Produto.PrecoAnterior | **Não existe**. Existem `PrecoVenda`, `CustoAtual`, `UltimoCusto` (semântica diferente). | Migration não destrutiva planejada: `Produtos.PrecoAnterior numeric(18,2) NOT NULL DEFAULT 0`. |
| "Aplicar esta recomendação" | **Não há endpoint/botão dedicado no backend/frontend inspecionado**. Recomendação calculada em `GET /comparacao`; decisão persistida em `POST /aprovar` via `CotacaoItem.CotacaoFornecedorEscolhidoId`, status/economias da cotação, histórico de preço e geração de pedidos. | Sem migration obrigatória; recomendadas FKs faltantes para `CotacaoFornecedorEscolhidoId`, `CotacaoItem.ProdutoId` e `RespostaCotacaoItem.CotacaoItemId` após validação de órfãos. |
| Lead comercial landing | **Não existe** entidade/tabela/DbSet. | Migration não destrutiva planejada: tabela `LeadsComerciais` com campos solicitados + índices. |

## Restrições respeitadas

- Nenhuma tabela/coluna inventada como existente; achados baseados em inspeção de código.
- Nenhuma migration executada; nenhum dado real alterado; nenhuma alteração em produção.
- Nenhum arquivo `.cs`/código-fonte alterado.
- Scripts SQL apresentados como plano idempotente/não destrutivo.