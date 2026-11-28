# Relatório — Auditoria de Banco: Token e Portal do Fornecedor (Cotações de Serviços)

**Agente:** Spock (Database Engineer)  
**Missão:** MISSAO_CRITICA_TOKEN_PORTAL_FORNECEDOR.md (Nick Fury) — Item 4  
**Data:** 2026-11-28  
**Status:** **done** (auditoria somente leitura; sem alterações em banco, sem migrations, sem alterações em produção)

## Escopo auditado

Arquivos inspecionados (somente leitura):
- `NEXO-COMPRAS/backend/Models/ServiceModels.cs`
- `NEXO-COMPRAS/backend/Data/NexoDbContext.cs`
- `NEXO-COMPRAS/backend/Models/TenantModels.cs` (contexto de `Tenant`)
- `NEXO-COMPRAS/database/scripts/01-roles.sql`, `02-grants.sql`
- Verificação de existência: `backend/Migrations` (não encontrada)

Nenhum token, cotação, histórico ou dado de cliente foi apagado. Nenhum comando de reset PostgreSQL foi executado. Nenhuma alteração de produção foi realizada.

## 1) Estrutura e campos auditados

### AcessoFornecedorServico (`ServiceModels.cs`, linhas ~134-150)

| Campo | Tipo | Observação |
|---|---:|---|
| `TenantId` | `Guid` | Presente; `ITenantEntity`. |
| `FornecedorServicoId` | `Guid` | FK para o convite do fornecedor na cotação. |
| `Token` | `string` | MaxLength 64 no DbContext; armazenado como token (não hash). |
| `CodigoHash` | `string` | Hash do código; segredo do código não armazenado. |
| `ExpiraEm` | `DateTime` | Presente. |
| `Revogado` | `bool` | Presente. |
| `Tentativas` | `int` | Controle de tentativas. |
| `BloqueadoAte` | `DateTime?` | Bloqueio temporário. |
| `Visualizacoes` | `int` | Presente. |
| `PrimeiraVisualizacaoEm` / `UltimaVisualizacaoEm` | `DateTime?` | Rastreabilidade. |

### FornecedorServico (`ServiceModels.cs`, linhas ~111-129)

| Campo | Tipo | Observação |
|---|---:|---|
| `TenantId` | `Guid` | Presente; `ITenantEntity`. |
| `CotacaoServicoId` | `Guid` | Vincula convite à cotação de serviço. |
| `FornecedorId` | `Guid` | Vincula convite ao fornecedor cadastrado. |
| `Status` | `string` | Convidado/Visualizado/PropostaEnviada/etc. |
| `Acesso` | navegação 1:1 | `AcessoFornecedorServico?`. |
| `Proposta` | navegação 1:1 | `PropostaServico?`. |

### CotacaoServico (`ServiceModels.cs`, linhas ~9-84)

| Campo | Tipo | Observação |
|---|---:|---|
| `TenantId` | `Guid` | Presente; `ITenantEntity`. |
| `Numero`, `Titulo`, `Status` | string | Identificação e ciclo de vida. |
| `TimelineJson` | string | Histórico/auditoria funcional da cotação. |
| `Fornecedores` | coleção | `FornecedorServico`. |
| `Atividades` / `Anexos` | coleções | Escopo e anexos. |

### Tenant (`TenantModels.cs`)

- `Tenant` herda `BaseEntity` (possui `Id`); contém dados cadastrais, status, plano e coleções. Não é `ITenantEntity` (é a entidade raiz do tenant).
- `NexoDbContext` aplica query filter: `Tenant` visível quando `BypassRls || Id == CurrentTenantId`.

## 2) Índices, unicidade e integridade referencial

Evidências `NexoDbContext.cs`:

| Entidade | Índice/constraint | Efeito |
|---|---|---|
| `CotacaoServico` | `HasIndex(TenantId, Numero).IsUnique()` | Número único por tenant. |
| `CotacaoServico` | FKs `FilialId`, `FornecedorVencedorId` `SetNull` | Preserva cotação se referências opcionais forem removidas. |
| `AtividadeServico` | `HasIndex(CotacaoServicoId)`; FK `CotacaoServicoId` `Cascade` | Atividades dependem da cotação. |
| `FornecedorServico` | `HasIndex(CotacaoServicoId, FornecedorId).IsUnique()` | **Impede fornecedor duplicado na mesma cotação.** |
| `FornecedorServico` | FK `CotacaoServicoId` `Cascade`; FK `FornecedorId` `Restrict` | Não remove fornecedor cadastrado por cascade; remove convites ao remover cotação. |
| `AcessoFornecedorServico` | `HasIndex(FornecedorServicoId).IsUnique()` | **1:1 acesso por convite fornecedor-cotação.** |
| `AcessoFornecedorServico` | `Property(Token).HasMaxLength(64)` | Compatível com token hex de 32 bytes (64 chars). |
| `AcessoFornecedorServico` | FK `FornecedorServicoId` `Cascade` | Remove acesso ao remover convite. |
| `AcessoFornecedorServico` | **Sem índice único em `Token`** | Lacuna: lookup/garantia de unicidade do token depende da aplicação. |

Observação comparativa: `AcessoFornecedor` (cotação de produtos) possui `HasIndex(Token).IsUnique()` e `HasIndex(CotacaoFornecedorId).IsUnique()`; `AcessoFornecedorServico` só possui o índice 1:1 por `FornecedorServicoId`.

## 3) Vínculo do token a tenant + cotação + fornecedor

**Confirmação:** o token de serviço fica vinculado logicamente a **tenant + cotação de serviço + fornecedor**, pelo caminho relacional:

1. `AcessoFornecedorServico.TenantId` identifica o tenant do acesso.
2. `AcessoFornecedorServico.FornecedorServicoId` (único, FK cascade) aponta para `FornecedorServico`.
3. `FornecedorServico.TenantId` + `CotacaoServicoId` + `FornecedorId` identifica o convite específico.
4. `FornecedorServico` tem unicidade `(CotacaoServicoId, FornecedorId)`, impedindo dois convites do mesmo fornecedor na mesma cotação.
5. `CotacaoServico.TenantId` ancora a cotação ao tenant.

**Força da garantia:**
- Forte para cardinalidade (1 acesso por convite, 1 convite por fornecedor/cotação).
- Forte para isolamento por tenant no EF Core: query filters de tenant aplicados a `CotacaoServico`, `FornecedorServico`, `AcessoFornecedorServico`, etc.
- Forte no SaveChanges: entidades `ITenantEntity` recebem/validam `TenantId` e bloqueiam gravação cross-tenant quando `_t.BypassRls` é falso.
- **Ponto de atenção:** a unicidade global do `Token` não está garantida por índice único no banco. A geração usa `RandomNumberGenerator` (entropia adequada), mas o controle de unicidade deveria ser também de banco (não destrutivo).

## 4) Migrations destrutivas pendentes

- **Pasta `backend/Migrations`:** não encontrada na inspeção.
- **Scripts SQL em `database/scripts`:** apenas `01-roles.sql` e `02-grants.sql` (criação de roles/grants; não destrutivos).
- **DbContext:** contém modelo e filtros; não há evidência de migration destrutiva pendente no repositório inspecionado.

**Conclusão:** não foi identificada migration destrutiva pendente nos artefatos inspecionados. Antes de qualquer migration futura, validar schema real de dev/homolog/prod e gerar migration aditiva/reversível.

## 5) Riscos e recomendações não destrutivas

| Prioridade | Achado | Recomendação não destrutiva |
|---:|---|---|
| Alta | `AcessoFornecedorServico.Token` sem índice único | Criar migration aditiva: `CREATE UNIQUE INDEX CONCURRENTLY` (PostgreSQL) em `Token` após verificar duplicatas; em EF, `HasIndex(x => x.Token).IsUnique()`. Não apagar dados; se houver duplicata, revogar/rotacionar apenas o registro conflitante com auditoria. |
| Alta | Validação do portal deve sempre resolver token→acesso→fornecedorServico→cotacao→tenant | No endpoint público, buscar por token e validar `!Revogado`, `ExpiraEm`, tenant/cotação/fornecedor consistentes; nunca confiar em IDs enviados pelo cliente. |
| Média | Sem índice por `TenantId` em `AcessoFornecedorServico` | Adicionar índice aditivo `(TenantId)` ou `(TenantId, Token)` para consultas administrativas/auditoria; não altera dados. |
| Média | `AnexoServico` usa referência polimórfica | Considerar FKs fortes opcionais/XOR no futuro; por ora, validar origem/referência na aplicação. |
| Média | Token armazenado em texto claro | Avaliar modelo com hash do token (como senha) e lookup por prefixo/hash; mudança exige migração compatível em duas fases, sem invalidar acessos ativos sem comunicação. |
| Baixa | Ausência de tabela de eventos de envio/reenvio | Criar tabela aditiva de auditoria de envios por fornecedor (outbox/evento), sem tocar em tokens existentes. |

## 6) Checklist de confirmação

- [x] `TenantId` presente em `AcessoFornecedorServico`, `FornecedorServico`, `CotacaoServico`.
- [x] `CotacaoServicoId` presente em `FornecedorServico`.
- [x] `FornecedorId` presente em `FornecedorServico`.
- [x] `Token`, `ExpiraEm`, `Revogado`, `Visualizacoes` presentes em `AcessoFornecedorServico`.
- [x] Unicidade `FornecedorServico(CotacaoServicoId, FornecedorId)` confirmada.
- [x] Unicidade 1:1 `AcessoFornecedorServico(FornecedorServicoId)` confirmada.
- [x] Vínculo lógico do token a tenant+cotação+fornecedor confirmado.
- [ ] Índice único em `AcessoFornecedorServico.Token` **não encontrado** (recomendação aditiva).
- [x] Nenhuma migration destrutiva identificada nos artefatos inspecionados.
- [x] Nenhum dado apagado; nenhum reset; nenhuma alteração em produção.