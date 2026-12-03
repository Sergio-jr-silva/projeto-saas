# Upgrades V2 — diagnóstico e plano técnico do backend

**Projeto:** Nexo Compras  
**Branch inspecionada:** `feat/nexo-upgrades-expansao`  
**Data:** 02/12/2026  
**Escopo:** diagnóstico somente leitura do código-fonte; sem alteração de código, banco, produção, commit, push ou deploy.

## Resumo

| Frente | Situação observada |
|---|---|
| Preço anterior | Não existe em `Produto`, nos DTOs ou na resposta da API. Também não existe endpoint `PUT /api/produtos/{id}` para edição completa. |
| Aplicar recomendação | O botão apenas copia escolhas para o estado React. A recomendação já é pré-carregada; nenhuma chamada de API é feita até a aprovação final, que cria pedidos. |
| Leads da landing | `NEXO_LEAD_ENDPOINT` está vazio e não existe endpoint, entidade ou `DbSet` de leads no backend. O formulário atual tem sete campos comerciais, enquanto a especificação da Fase 2 define seis. |

## 1. Produtos — `PrecoAnterior` (Seção 3)

### Estado atual e impacto

- `Models/OperationModels.cs` define `Produto` com `TenantId`, `PrecoVenda`, `CustoAtual` e `UltimoCusto`; não há `PrecoAnterior`. `UltimoCusto` representa custo de compra e não substitui semanticamente o preço anterior.
- `Controllers/ProdutosController.cs`: `GET /api/produtos` e `GET /api/produtos/{id}` produzem `ProdutoDto` por `ToDto`; o DTO não inclui o campo. `CreateProdutoRequest` não o inclui. O POST cria produto, mas só inicializa `PrecoVenda`, `CustoAtual` e `UltimoCusto`.
- Não há PUT de edição completa. Existem apenas `PUT /api/produtos/{id}/estoque-minimo` e `PUT /api/produtos/{id}/estoque-critico`.
- A sincronização ocorre em `Controllers/AgentController.cs`, `POST /api/agent/sync/produtos`, com `ProdutoSync`. Ela atualiza `PrecoVenda` e `CustoAtual`; não transporta preço anterior. Seu histórico é de custos/últimas compras, não um histórico explícito da alteração de `PrecoVenda`.
- `NexoDbContext` já aplica filtro global de `TenantId` a `Produto`. As consultas e validações novas devem mantê-lo, sem `IgnoreQueryFilters()` nem confiança em `TenantId` enviado pelo cliente.

### Plano proposto

1. Adicionar propriedade persistida própria `PrecoAnterior`, distinta de `PrecoVenda` e `CustoAtual`; mapear precisão monetária de duas casas e default `0`. A API deve sempre serializar valor decimal, usando `0.00` quando o armazenamento/valor de entrada estiver ausente ou nulo.
2. Incluir o campo no `ProdutoDto` e no mapeamento comum `ToDto`, para que listagem, detalhe e respostas de cadastro/edição tenham o mesmo contrato. Validar escala e intervalo sem arredondamento silencioso nem alteração do preço atual.
3. Decidir e documentar a origem do valor antes de implementar escrita: entrada explícita de usuário/ERP ou snapshot do `PrecoVenda` anterior quando o preço atual mudar. Na sincronização, ausência do campo não deve apagar um valor anterior já armazenado; não confundir `UltimoCusto` com `PrecoAnterior`.
4. Ajustar `CreateProdutoRequest` e o cadastro com campo opcional separado, se isso fizer parte da regra aprovada; ausência deve resultar em zero e nunca substituir `PrecoVenda`.
5. Criar DTO e `PUT /api/produtos/{id}` para edição completa, restrito a `TenantAdmin`/`Buyer`, com validação, consulta sob filtro do tenant, validação de fornecedor vinculado no mesmo tenant, atualização explícita de `PrecoAnterior` e auditoria. A implementação não deve sobrescrever campos operacionais geridos pelo SINc sem regra definida.
6. Atualizar `ProdutoSync`/`SyncProdutos` somente depois de aprovada a regra de origem; testar criação, leitura, edição, sincronização com campo ausente/nulo e isolamento entre tenants.
7. Planejar alteração de esquema não destrutiva. Não há diretório de migrations EF; `DbInitializer` usa `EnsureCreatedAsync` e SQL idempotente para alterações incrementais. A mudança de banco precisa seguir o mecanismo de deploy aprovado e não foi executada nesta etapa.

**Decisão ainda necessária:** se `PrecoAnterior` é informado como dado independente ou capturado automaticamente antes de uma mudança em `PrecoVenda`. O comportamento de importação depende dessa definição.

## 2. Botão “Aplicar esta recomendação” (Seção 8)

### Causa raiz confirmada

- `GET /api/cotacoes/{id}/comparacao` chama `ComparacaoService.Comparar` e calcula `Recomendacao.Escolhas`; não persiste a recomendação.
- Em `frontend/src/pages/Tenant/ComparacaoCotacao.tsx`, `carregarComparativo()` já inicializa `escolhas` com `recomendacao.escolhas`. `aplicarRecomendacao()` apenas executa `setEscolhas(...)`; não chama a API. Por isso, o clique normalmente reaplica os mesmos valores já exibidos e não grava nada no PostgreSQL.
- A persistência atual só ocorre em `POST /api/cotacoes/{id}/aprovar`. Esse endpoint valida cotação aberta, itens e ofertas, grava `CotacaoItem.CotacaoFornecedorEscolhidoId`, altera status/aprovação e economia, registra auditoria/histórico de preços e cria pedidos. Usá-lo no botão de recomendação aprovaria a compra e geraria pedidos — efeito comercial incorreto para um botão de seleção.
- `CotacaoItem.CotacaoFornecedorEscolhidoId` e o retorno `ComparacaoDto.Escolhas` já existem. Não é necessária nova coluna para guardar escolhas; precisa-se persistir antes da aprovação.

### Plano proposto

Criar `POST /api/cotacoes/{id}/aplicar-recomendacao`, autenticado para `TenantAdmin` e `Buyer`, sem aceitar IDs de fornecedor/escolha arbitrários do navegador. O backend deve carregar a cotação no tenant corrente, exigir status aberto e propostas atuais, recalcular a recomendação no servidor e validar que cada item e fornecedor escolhido ainda pertence à cotação e que a oferta está disponível. Gravar as escolhas nos itens em uma operação atômica e registrar evento de auditoria específico, por exemplo `CotacaoRecomendacaoAplicada`; não alterar status comercial, não gerar pedido e não criar histórico de compra.

Retornar confirmação estruturada com a cotação e as escolhas efetivamente persistidas. Repetir a mesma aplicação deve ser idempotente, sem duplicar efeitos; ausência de recomendação ou dados desatualizados deve retornar erro explícito, não sucesso vazio. No frontend, aguardar a resposta, usar as escolhas confirmadas, desabilitar o botão enquanto a chamada estiver pendente e apresentar erro sem falso positivo. Ao carregar a tela, priorizar escolhas já persistidas antes de pré-carregar uma nova recomendação.

## 3. Landing — captação de leads (Seção 4.2)

### Estado atual e divergências

- `landing-page/config.js` define `window.NEXO_LEAD_ENDPOINT = ""`. `script.js` só envia quando o endpoint está configurado; no estado atual mostra aviso e não transmite dados.
- O formulário usa JSON via `fetch`, `credentials: 'omit'`, e envia o conteúdo do formulário, consentimento booleano e honeypot `website`. `index.html` contém sete campos comerciais: `nome`, `empresa`, `segmento`, `cidade`, `whatsapp`, `fornecedores` e `dificuldade`.
- A especificação mais recente da Seção 4.2 em `DOCUMENTACAO/UPGRADES_V2_SAUL_COMERCIAL.md` exige seis campos (`nome`, `empresa`, `segmento`, `cidade`, `whatsapp`, `dificuldade`), consentimento e honeypot. Portanto, `fornecedores` é uma divergência da landing atual; alinhar o formulário/contrato antes de ativar a captação, sem tratá-lo como campo obrigatório da API.
- Não há controller de leads, rota `POST /api/leads`, modelo ou `DbSet` de leads. O backend não tem destino de persistência identificado para essa captação.
- `Program.cs` define rate limits para autenticação e portal, não para leads. O CORS de produção pode ser restringido por `CORS_ALLOWED_ORIGINS`; sem essa variável, permite domínios Nexo e subdomínios `*.up.railway.app`. O ambiente não-prod permite qualquer origem. Nenhuma policy específica de leads está aplicada.

### Plano proposto

1. Alinhar a landing ao contrato de seis campos da especificação e manter o envio sem credenciais.
2. Criar endpoint público `POST /api/leads` com DTO limitado aos campos aprovados. Validar no servidor campos obrigatórios, comprimentos, opções de segmento/desafio, WhatsApp normalizado e consentimento verdadeiro; rejeitar payload inválido. Honeypot preenchido deve ser tratado como spam, sem aceitar nem persistir o lead como sucesso.
3. Adicionar policy de rate limiting específica ao endpoint (retorno `429`) e restringir CORS às origens exatas da landing via configuração aprovada. Não ampliar a allowlist com qualquer origem pública para acomodar a página.
4. Definir o destino de armazenamento/encaminhamento e sua retenção antes da ativação: não existe hoje tabela de leads, e o lead é pré-cadastro, sem tenant autenticado. Não reutilizar tabelas operacionais de clientes nem expor uma rota pública de listagem. A persistência requer entidade/schema e alteração de banco aprovados.
5. Responder ao cliente somente confirmação genérica; não devolver nem registrar em logs conteúdo pessoal desnecessário. A configuração do endpoint e a ativação do tráfego ficam fora desta fase.

## Evidência e limites

Inspecionados: `ProdutosController.cs`, `OperationModels.cs`, `AuthAndAdminDtos.cs`, `AgentController.cs`, `NexoDbContext.cs`, `DbInitializer.cs`, `CotacoesController.cs`, `ComparacaoService.cs`, `ComparacaoCotacao.tsx`, `landing-page/index.html`, `script.js`, `config.js`, `Program.cs` e especificação comercial V2.

Resultado: diagnóstico e plano documentados. Nenhum código-fonte, banco de dados ou ambiente de produção foi alterado; não foi executado build/teste, pois esta fase é somente diagnóstico. A semântica de origem de `PrecoAnterior` e o destino de persistência dos leads permanecem decisões para consolidação antes da Fase 2.
