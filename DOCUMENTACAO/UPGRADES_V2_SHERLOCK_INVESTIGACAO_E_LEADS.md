# Investigacao e leads - Nexo Compras Upgrades V2

**Data da investigacao:** 2026-12-02

## 1. Bug "Aplicar esta recomendacao"

### Resultado da auditoria

O fluxo confirma que o clique no botao esta conectado ao handler `aplicarRecomendacao` em `frontend/src/pages/Tenant/ComparacaoCotacao.tsx`.

O handler executa somente:

```ts
setEscolhas(comparativo.recomendacao.escolhas);
```

Nao chama a API, nao persiste a escolha e nao apresenta confirmacao ou carregamento. Portanto, o botao apenas altera o estado local dos radio buttons. Qualquer recarregamento da comparacao pode restaurar `comparativo.escolhas` ou o estado previo vindo do backend. Isso explica uma aplicacao que parece nao sobreviver ou nao produzir efeito final, especialmente se o usuario entende o botao como aprovacao/persistencia.

### Causa raiz tecnica

**Causa raiz principal:** `Aplicar Esta Recomendacao` nao implementa uma operacao de aplicacao persistida. E um ajuste visual/local do mapa `item -> fornecedor`, enquanto a unica operacao persistente existente e `POST /cotacoes/{id}/aprovar`, acionada por `Aprovar Compra Selecionada` e pelo modal de confirmacao.

**Contratos divergentes:** o backend retorna o tipo de recomendacao `"Combinacao"` em `backend/Services/ComparacaoService.cs`, mas a interface React declara `tipo: 'FornecedorUnico' | 'CombinacaoItens'` em `frontend/src/types/index.ts`. A tela nao usa esse campo em uma validacao funcional, mas o contrato esta incorreto e pode quebrar consumidores futuros.

### Fluxo observado

1. `GET /cotacoes/{id}/comparacao` carrega o comparativo.
2. `aplicarRecomendacao` copia `recomendacao.escolhas` para o estado React `escolhas`.
3. A matriz e os totais recalculam com o estado local.
4. Nenhuma chamada HTTP e feita pelo botao.
5. `POST /cotacoes/{id}/aprovar` persiste as escolhas finais, gera os pedidos e registra o historico.

### Pontos confirmados no backend

- A rota de aprovacao valida cada item, fornecedor, propostas e status da cotacao.
- A rota persiste `CotacaoFornecedorEscolhidoId`, status dos fornecedores, historico de preco, cotacao aprovada e pedidos de compra.
- A implementacao gera pedidos por fornecedor vencedor e chama `SaveChangesAsync`.
- A recomendacao backend usa IDs GUID e e serializada como mapa de strings no payload JSON.

### Efeito de usuario e recomendacao correta

Para que o botao faca sentido no fluxo atual, ele deve:

1. Atualizar as escolhas locais.
2. Informar claramente que a recomendacao foi aplicada.
3. Desabilitar ou inibir acoes duplicadas no estado da aprovacao.
4. Prosseguir para o modal de aprovacao, sem aprovar ou gerar pedidos automaticamente.

Se a expectativa comercial for aplicar e aprovar em um unico clique, seria necessario implementar uma chamada explicita a `POST /cotacoes/{id}/aprovar`, com o mesmo payload e confirmacao humana; isso nao existia no codigo auditado.

**Certeza:** alta para a ausencia de persistencia; media para o impacto visivel em producao, pois nao houve acesso a uma cotacao real nem teste GUI autenticado nesta investigacao.

### Limites desta auditoria

Nao foram alterados codigo, banco ou dados; nao foram executados testes contra ambiente real; nao houve envio a fornecedores.

## 2. Dominios

Consultados via RDAP publico do Registro.br em 2026-12-02.

| Dominio | Resultado RDAP | Interpretacao |
|---|---|---|
| `nexocompras.com.br` | HTTP 404 | Disponibilidade indicativa; nao confirmar registro ate consulta oficial em tempo de registro |
| `usenexocompras.com.br` | HTTP 404 | Disponibilidade indicativa |
| `appnexocompras.com.br` | HTTP 404 | Disponibilidade indicativa |
| `nexocompras.app.br` | HTTP 404 | Disponibilidade indicativa |
| `nexocomprasbrasil.com.br` | HTTP 404 | Disponibilidade indicativa |
| `comprasnexo.com.br` | HTTP 404 | Disponibilidade indicativa |
| `nexodecompras.com.br` | HTTP 404 | Disponibilidade indicativa |
| `nexo-compras.com.br` | HTTP 404 | Disponibilidade indicativa |

`RDAP 404` indica que o objeto nao foi encontrado no RDAP consultado. Na pratica, deve ser reconfirmado no Registro.br no momento da compra. Nenhum dominio foi comprado ou reservado.

### INPI

Nao foi encontrada uma base publica clara e verificavel sobre uma marca exata "Nexo Compras" sem acessar o portal de consulta ou atravessar captcha. O endpoint antigo pesquisado nao respondeu a essa data. Em consequencia, nao foi confirmado nem descartado conflito de marca.

Antes de usar ou registrar comercialmente o nome, deve-se realizar consulta formal no INPI por nome, classe/NCL e logo, idealmente com apoio juridico. Esta pesquisa nao burlarou autenticao ou captcha.

## 3. Base de prospeccao

Foram reaproveitados 100 registros reais da base anterior:

- Arquivo original: `DOCUMENTACAO/BASE_PROSPECCAO_RECIFE_RMR.csv`
- Novo JSON: `DOCUMENTACAO/UPGRADES_V2_LEADS_VALIDADOS.json`
- Total registrado no JSON: **100**
- Cobertura: Recife e RMR, conforme a base anterior.
- Cidades: Recife, Olinda, Jaboatao dos Guararapes, Paulista, Cabo de Santo Agostinho, Camaragibe, Igarassu e Abreu e Lima.

Nenhuma empresa, telefone, site, Instagram, endereco ou faturamento foi inventado. O JSON preserva os contatos e fontes que estavam publicamente registrados na base anterior e marca `"status": "Necessita validacao"` para todo registro. A justificativa de prioridade tambem deixa claro que foi herdada e precisa ser reconfirmada.

O campo `"fonte"` aponta para a URL publica registrada anteriormente; a data da consolidacao desta versao e `2026-12-02`. Os indicios de necessidade continuam tratados como inferencia por segmento, nao como necessidade confirmada em conversa.

### Campos registrados

- Nome comercial
- Segmento
- Cidade
- Site
- Instagram comercial
- Telefone comercial
- Canal de contato
- Indicios de necessidade do sistema
- Funcionalidade mais adequada
- Prioridade comercial
- Justificativa da prioridade
- Fonte da informacao
- Endereco publicado na fonte
- Data da pesquisa
- Status

## 4. Arquivos produzidos

- `C:\Users\sergi\OneDrive\Desktop\pedido_compras\DOCUMENTACAO\UPGRADES_V2_LEADS_VALIDADOS.json`
- `C:\Users\sergi\OneDrive\Desktop\pedido_compras\DOCUMENTACAO\UPGRADES_V2_SHERLOCK_INVESTIGACAO_E_LEADS.md`

Nenhum codigo-fonte foi alterado.
