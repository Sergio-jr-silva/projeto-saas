# NEXO COMPRAS — Upgrades V2 | Plano Frontend (Shuri)

- **Data:** 2026-12-02
- **Responsável:** Shuri (Frontend Engineer)
- **Branch alvo:** `feat/nexo-upgrades-expansao`
- **Escopo desta entrega:** somente diagnóstico e planejamento. **Nenhum código-fonte foi alterado.**
- **Dependências externas antes da implementação:** Design System da Edna; diagnóstico backend/API do Tony/Spock para campos/endpoints novos; aprovação de copy/ativos comerciais da landing.

## 1. Arquivos inspecionados

### Frontend app (`NEXO-COMPRAS/frontend/src`)
- Layout/shell: `layouts/AppLayout.tsx`, `styles/theme.css`, `App.tsx`, `main.tsx`
- Tipos/serviços: `types/index.ts`, `types/service.ts`, `services/api.ts`, `contexts/AuthContext.tsx`
- Seção 3 (Produtos): `pages/Tenant/Produtos.tsx`
- Seção 6.1 (Pedidos): `pages/Tenant/Pedidos.tsx`
- Seção 6.2 (Nova cotação de serviços): `pages/Tenant/NovaCotacaoServico.tsx`
- Seção 7 (Responsividade): `pages/Tenant/NovaCotacao.tsx`, `pages/Tenant/CotacoesEmAndamento.tsx`, `pages/Tenant/ComparacaoCotacao.tsx`, `pages/Tenant/Pedidos.tsx`, `pages/Tenant/Historico.tsx`, `pages/Tenant/CotacoesServicoLista.tsx`, `pages/Tenant/NovaCotacaoServico.tsx`, `pages/Tenant/CotacaoServicoDetalhe.tsx`, `pages/Tenant/ComparacaoServico.tsx`, `pages/Tenant/OrdensServicoLista.tsx`, `pages/Tenant/Dashboard.tsx`, `layouts/AppLayout.tsx`, `styles/theme.css`
- Seção 8 (Aplicar recomendação): `pages/Tenant/ComparacaoCotacao.tsx`
- Seção 9 (TenantAdmin): `layouts/AppLayout.tsx` (renderização), referências não visuais em `types/index.ts`, `pages/Admin/CadastrarEmpresaWizard.tsx`, `pages/Admin/AdminUsuarios.tsx`, `pages/Tenant/Usuarios.tsx`
- Contexto relacionado: `pages/Tenant/Relatorios.tsx`, `pages/Tenant/Economias.tsx`, `pages/Tenant/Indicadores.tsx`

### Landing page independente (`NEXO-COMPRAS/landing-page`)
- `index.html`, `styles.css`, `script.js`, `config.js`, `README.md`, `privacy.html`, `terms.html`, `assets/logo-comercial.svg`

## 2. Achado Seção 9 — rótulo `TenantAdmin` no cabeçalho

- **Arquivo exato:** `NEXO-COMPRAS/frontend/src/layouts/AppLayout.tsx`
- **Linha:** 318
- **Trecho atual:** `{user?.email} • <strong style={{ fontWeight: 600, color: 'var(--blue-primary)' }}>{user?.perfil}</strong>`
- **Efeito:** o cabeçalho exibe o valor bruto do perfil (`TenantAdmin`, `Buyer`, etc.) para qualquer usuário não-platform-admin no bloco de usuário.
- **Remoção 100% visual:** sim, é viável remover apenas a exibição do perfil no header. **Não tocar** em `user.perfil`, `AuthContext`, guards de rota, JWT, permissões, filtros de API, tipos ou comparações de role.
- **Implementação segura proposta:** manter nome/e-mail; substituir o rótulo técnico por nada, ou por um label amigável somente de apresentação mapeado localmente no layout (ex.: "Administrador", "Comprador", "Visualizador") sem alterar o valor `perfil`. A decisão visual final deve seguir a Edna.
- **Referências `TenantAdmin` fora do header (não remover nesta tarefa visual):** `types/index.ts:5` (contrato), `pages/Tenant/Usuarios.tsx:99,100,181` (gestão/permissões), `pages/Admin/AdminUsuarios.tsx:183` e `pages/Admin/CadastrarEmpresaWizard.tsx:82,527,807` (admin). Essas referências são funcionais/administrativas.

## 3. Diagnóstico por seção

### 3.1 Seção 3 — Produtos (Preço anterior)
**Arquivo:** `pages/Tenant/Produtos.tsx`

| Ponto | Situação atual | Impacto |
|---|---|---|
| Listagem | Tabela desktop com colunas Código, Descrição, Nível, Estoque Atual, Estoque Mín., Consumo 90d, Sugestão, Último Custo, Preço Venda. Sem coluna "Preço anterior". | Não atende requisito de exibir preço anterior. |
| Tipo/API | `Produto` em `types/index.ts` tem `custoAtual`, `ultimoCusto`, `ultimaCompraEm`, `precoVenda`; **não há `precoAnterior`/histórico imediato**. | Depende de contrato backend ou regra clara (ex.: usar `ultimoCusto`/histórico). Não inventar campo. |
| Cadastro | Modal "Novo Produto" possui `precoVenda` e `custoAtual`; sem preço anterior. | Campo novo só se fizer sentido de negócio; geralmente preço anterior é derivado. |
| Edição | Não existe tela/modal de edição completa do produto; só edição inline de estoque mínimo (`PUT /produtos/{id}/estoque-minimo`). | "Edição" da seção precisa ser esclarecida: criar fluxo de edição ou incluir campo no contexto existente. |
| Formatação BRL | Usa `toFixed(2).replace('.', ',')` e `toLocaleString('pt-BR')` de forma espalhada. | Padronizar com utilitário `formatCurrencyBRL`. |
| Mobile | Sem `mobile-card-view`; usa `table-container` com rolagem horizontal. Paginação tem muitos botões e pode apertar em 320-390px. | Mobile funcional por scroll, mas abaixo do padrão de cards já usado em Pedidos/Cotações. |

**Plano:** aguardar definição do campo fonte de "preço anterior" (Tony/Spock). Depois: adicionar coluna/label no desktop e card mobile; exibir "—" quando ausente; formatar BRL centralizado; criar/ajustar edição somente se endpoint existir; adicionar testes de renderização/formatação.

### 3.2 Seção 6.1 — Pedido de compra
**Arquivo:** `pages/Tenant/Pedidos.tsx`

| Ponto | Situação atual | Risco/responsividade |
|---|---|---|
| Listagem | Tem `desktop-table-view` e `mobile-card-view` — bom padrão. | Cards mobile já existem; revisar 320px para grid 1fr e botões empilhados. |
| Filtros | Botões de status em `horizontal-tabs-scroll`; busca com `minWidth: 240px`. | Em 320px, `minWidth: 240px` pode forçar overflow no container com padding; usar `min-width: 0`/`width: 100%`. |
| Modal detalhe | Usa `modal-overlay` + `modal-content-responsive modal-responsive-card`; contém tabela de itens com `table-container` e grids `repeat(auto-fit, minmax(280px, 1fr))`. | Tabela de itens no modal precisa de card mobile ou scroll seguro; `minmax(280px)` pode estourar em 320px (padding + borda). |
| Impressão/PDF | Botão abre `${api.getBaseUrl()}/pedidos/${id}/pdf` em nova aba. | Não há template de impressão frontend; se a seção exigir layout de impressão no app, precisa componente/rota de print. Confirmar escopo com Hermione. |
| Ações | Copiar link, PDF, Acompanhar; modal tem copiar/PDF/Fechar. | Touch targets ok na maior parte; validar wrap em 320px. |

**Plano:** ajustar min-widths e grids para 320px; criar cards mobile para itens do pedido dentro do modal ou tabela com scroll + cabeçalho compacto; revisar impressão conforme especificação (PDF backend existente vs. layout print CSS/frontend).

### 3.3 Seção 6.2 — Nova cotação de serviços
**Arquivo:** `pages/Tenant/NovaCotacaoServico.tsx`

| Ponto | Situação atual | Risco/responsividade |
|---|---|---|
| Estrutura | Formulário longo com cards e `gridTemplateColumns: repeat(auto-fit, minmax(...))` em várias seções. | Muitos `minmax(260/220/280px)` podem causar overflow em 320px. |
| Cabeçalho | Header com título e ações em flex sem classe responsiva. | Em 320px botões Cancelar/Criar podem esmagar título. |
| Campos com `span` | Usa `gridColumn: 'span 2'`/`span 3` em vários blocos. | Spans fixos quebram em 1 coluna; precisam virar `span 1`/auto no mobile. |
| Atividades | Cada atividade é card com grid interno e campos `span 2/3`. | Área crítica para 320-390px. |
| Fornecedores | Grid `minmax(280px, 1fr)`, `maxHeight: 240px`. | `280px` estoura em 320px com padding do card. |
| Acessibilidade/UX | Usa `className="label"`/`input`, mas sem classes responsivas específicas da página. | Validar contraste/foco após Design System da Edna. |

**Plano:** criar classes responsivas de formulário (ou usar utilitários) para colapsar spans e minmax em <=768/640; empilhar header/actions; transformar atividade em layout vertical mobile; reduzir minmax para `min(100%, Xpx)`.

### 3.4 Seção 7 — Responsividade completa (11 resoluções)
**Resoluções alvo:** 320, 360, 390, 430, 768, 1024, 1280, 1366, 1440, 1600, 1920.

**Base existente (`styles/theme.css`):** já possui `desktop-table-view/mobile-card-view`, `modal-overlay/modal-responsive-card`, `two-col-responsive`, `kpi-grid-responsive`, `horizontal-tabs-scroll`, `form-grid-responsive-*`, drawer mobile em 1024px e ajustes 768/640. Bom ponto de partida; falta cobertura consistente nas páginas de serviços e em alguns grids inline.

| Arquivo | Estado atual | Principais problemas |
|---|---|---|
| `NovaCotacao.tsx` | Bom: `two-col-responsive`, desktop/mobile para itens e modal de produtos, `form-grid-responsive-2`. | `maxWidth: 900px` no sucesso ok; modal produto e tabela podem precisar ajustes 320px; revisar inputs largos e botões. |
| `CotacoesEmAndamento.tsx` | Bom: desktop table + mobile cards, paginação, filtros com scroll. | Paginação com muitos botões pode quebrar em 320px; `minWidth: 240px` na busca. |
| `ComparacaoCotacao.tsx` | Parcial: desktop table + mobile cards para matriz; KPI grid inline `repeat(auto-fit, minmax(220px,1fr))`. | Matriz desktop tem scroll horizontal pesado; header/actions e botão "Aplicar Esta Recomendação" precisam empilhar; modal ok; cards fornecedor `minmax(260px)`. |
| `Pedidos.tsx` | Bom: desktop/mobile, modal responsivo, paginação. | `minmax(280px,1fr)` em resumo/modal pode estourar 320px; tabela de itens do modal só desktop/scroll. |
| `Historico.tsx` | Fraco para mobile: muitas tabelas sem `mobile-card-view`; abas inline com wrap simples. | Abas devem virar scroll horizontal; tabelas em compras/comparativo/evolução/ranking precisam cards mobile ou estratégia de scroll consistente; grids/filtros com min widths. |
| `CotacoesServicoLista.tsx` | Sem mobile card view; tabela ampla; header com ações lado a lado. | Crítico em 320-768px: tabela com 7 colunas sem alternativa mobile; filtros e botões precisam empilhar. |
| `NovaCotacaoServico.tsx` | Sem classes responsivas dedicadas; muitos grids inline com spans. | Crítico em 320-430px. |
| `CotacaoServicoDetalhe.tsx` | Sem mobile card view; grids `2fr 1fr` e `1fr 1fr`; tabela de atividades; lista fornecedores com ações. | Crítico: layout duas colunas fixas, tabela atividades, botões/copiar/link em linha podem overflow. |
| `ComparacaoServico.tsx` | Grid `repeat(${data.propostas.length}, minmax(320px, 1fr))`. | Crítico: `minmax(320px)` quebra em viewport 320px; precisa `minmax(min(100%,320px),1fr)` ou carrossel/stack. |
| `OrdensServicoLista.tsx` | Tabela sem mobile card view; filtros simples. | Crítico em mobile; tabela larga. |
| `Dashboard.tsx` | Usa `grid-cols-4` e `grid-cols-2`. | `grid-cols-4` já colapsa em 768px pelo CSS, mas 1024px mantém 4 colunas apertadas; avaliar 2 colunas em tablet. Cards KPI simples ok. |
| `AppLayout.tsx` | Drawer mobile em 1024px; header sticky. | Bom base. Verificar largura 280px drawer em 320px (ok, sobra 40px); header com badges pode ficar apertado; conteúdo com `maxWidth: 1400px` ok. |

**Estratégia global:**
1. **Não reconstruir o que já funciona.** Reusar padrões existentes: `desktop-table-view/mobile-card-view`, `table-container`, `modal-responsive-card`, `horizontal-tabs-scroll`, `kpi-grid-responsive`.
2. **Criar utilitários mínimos faltantes** no `theme.css` (após Edna): ex. `.stack-on-mobile`, `.grid-responsive-auto`, `.minw-0`, `.actions-wrap`, `.form-span-all-mobile`, ajustes para 320px.
3. **Regra 320px:** evitar `min-width` fixo > 280px em conteúdo; usar `minmax(min(100%, Xpx), 1fr)`; permitir `flex-wrap`; botões com largura total quando necessário.
4. **Tabelas complexas:** onde já existe padrão de cards, replicar. Em comparações matrizes, manter scroll horizontal com indicador visual e/ou cards por item (ComparacaoCotacao já tem).
5. **Validação por breakpoints:** checklist manual/visual em 320/360/390/430/768/1024/1280/1366/1440/1600/1920; sem overflow horizontal; toque >= 42px.

### 3.5 Seção 8 — Botão "Aplicar esta recomendação"
**Arquivo:** `pages/Tenant/ComparacaoCotacao.tsx`

- **Local atual:** linhas 242-246, dentro do card de recomendação inteligente.
- **Comportamento atual:** chama `aplicarRecomendacao()` (linhas 62-66) que copia `comparativo.recomendacao.escolhas` para `escolhas`.
- **Observações:**
  - Botão já existe e funciona para estado local.
  - Falta feedback visual claro pós-aplicação (ex.: toast/badge "Recomendação aplicada", destaque temporário).
  - Em mobile, o botão fica ao lado do texto; precisa empilhar e ocupar largura adequada.
  - Deve respeitar estado desabilitado quando cotação aprovada/cancelada ou sem recomendação.
  - Confirmar com Hermione/Tony se "Aplicar" também deve persistir escolha no backend ou apenas preencher seleção antes da aprovação.

**Plano:** manter lógica; adicionar estado `recomendacaoAplicada`; feedback não intrusivo; acessibilidade (`aria-live`/mensagem); mobile full-width abaixo de 640px; não alterar payload de aprovação.

### 3.6 Seção 4 — Landing page
**Diretório:** `NEXO-COMPRAS/landing-page/`

| Arquivo | Situação | Observações |
|---|---|---|
| `index.html` | Página estática com seções hero, problema, benefícios, recursos, comparação, integração, demonstração visual, segmentos, FAQ, formulário e footer. | Conteúdo maioritariamente alinhado; revisar claims conforme regras comerciais. Possui 4 CTAs principais visíveis (header, hero x2, seção recursos/consultor/form). Validar contagem final com Edna/Hermione. |
| `styles.css` | Responsivo básico com breakpoints 1024, 760, 600, 480, 390, 359. | Faltam breakpoints/ajustes explícitos para 320, 360, 430, 1280, 1366, 1440, 1600, 1920; CSS minificado em linha dificulta manutenção. |
| `script.js` | Menu mobile, máscara WhatsApp, validação, envio opcional por `window.NEXO_LEAD_ENDPOINT`. | Bom: sem endpoint configurado não envia dados. Falta acessibilidade extra e estados de erro por campo mais claros. |
| `config.js` | `window.NEXO_LEAD_ENDPOINT = ""`. | Correto para ambiente sem captação aprovada. |
| `README.md` | Instruções básicas. | Atualizar após mudanças. |
| `assets/logo-comercial.svg` | Logo presente. | Verificar versões/tamanhos exigidos pela Edna. |

**Riscos:** formulário promete "demonstração personalizada" mas captação está desativada; manter mensagem clara. Não coletar dados sem endpoint/aviso aprovado. Evitar capturas com dados reais de clientes.

**Plano:** aguardar Design System/copy da Edna; depois refatorar CSS para tokens e breakpoints definidos; garantir 12 seções/4 CTAs conforme especificação final; validar contraste, foco, semântica, imagens otimizadas e responsividade nas 11 resoluções.

## 4. Mapa de componentes compartilhados

| Componente/padrão | Uso atual | Ação V2 |
|---|---|---|
| `AppLayout` | Shell, sidebar, header, nav. | Alteração visual pontual do perfil; revisar header mobile/badges. |
| `styles/theme.css` | Tokens, botões, cards, tabelas, modal, breakpoints. | Estender utilitários responsivos sem quebrar classes existentes. |
| `desktop-table-view` / `mobile-card-view` | Pedidos, Cotações, Nova Cotação, ComparacaoCotacao. | Replicar em CotacoesServicoLista, OrdensServicoLista, Historico, CotacaoServicoDetalhe/atividades conforme viável. |
| `modal-overlay` / `modal-content-responsive` / `modal-responsive-card` | Vários modais. | Padronizar todos os modais (incluindo ComparacaoServico modal inline fixo). |
| `table-container` | Quase todas as tabelas. | Manter; adicionar fallback card onde tabela for crítica. |
| `kpi-grid-responsive` / `two-col-responsive` | Algumas páginas. | Adotar onde houver grids inline equivalentes. |
| `horizontal-tabs-scroll` | Pedidos, CotacoesEmAndamento. | Adotar em Historico e filtros longos. |
| Formatação BRL/data | Implementada inline com `toFixed/toLocaleString`. | Extrair helpers em `utils/format.ts` (ou equivalente) sem mudar comportamento. |
| `api.getBaseUrl()` / links PDF | Pedidos, Ordens, Serviços. | Reusar; sem alterar backend. |

## 5. Plano de implementação por etapas (após liberações)

### Etapa 0 — Pré-requisitos (bloqueante)
1. Receber Design System da Edna (tokens, tipografia, espaçamentos, componentes, estados, mobile).
2. Receber diagnóstico/contrato backend do Tony/Spock: campo para "Preço anterior" em Produtos; qualquer endpoint necessário para edição de produto; confirmação sobre persistência de "Aplicar recomendação"; contrato de impressão/pedido se houver mudança.
3. Receber especificação final Hermione para critérios de aceite CA-12/landing e comportamento de Pedido de Compra.

### Etapa 1 — Fundação responsiva e utilitários
1. Criar utilitários de formatação (`formatCurrencyBRL`, `formatDateBR`, `formatNumberBR`).
2. Estender `theme.css` com utilitários responsivos mínimos, focados em 320px e grid inline seguro.
3. Validar que classes novas não afetam páginas existentes (smoke visual).

### Etapa 2 — Header/Layout e Seção 9
1. `AppLayout.tsx`: remover exibição visual do `TenantAdmin`/perfil técnico no cabeçalho (linha 318), mantendo nome/e-mail/avatar.
2. Confirmar que `user.perfil` continua usado para navegação/guards.
3. Revisar responsividade do header em 320-430px (badges, CNPJ, avatar).

### Etapa 3 — Produtos (Seção 3)
1. Atualizar tipo `Produto` somente conforme contrato backend.
2. Exibir "Preço anterior" na tabela desktop e card mobile.
3. Ajustar cadastro/edição conforme escopo real aprovado.
4. Padronizar BRL e estado vazio/indisponível.
5. Adicionar view mobile por cards.

### Etapa 4 — Pedidos (Seção 6.1)
1. Corrigir minmax/min-width para 320px.
2. Melhorar modal de detalhes: itens em cards mobile ou tabela segura.
3. Revisar impressão/PDF conforme especificação.
4. Garantir ações touch-friendly.

### Etapa 5 — Nova Cotação de Serviço (Seção 6.2)
1. Refatorar grids inline para classes responsivas; remover dependência de `span 2/3` no mobile.
2. Empilhar header e rodapé de ações.
3. Ajustar cards de atividade, local, requisitos, critérios e fornecedores para 320px.
4. Manter validações e payload.

### Etapa 6 — Responsividade páginas restantes (Seção 7)
1. **Serviços:** CotacoesServicoLista, CotacaoServicoDetalhe, ComparacaoServico, OrdensServicoLista — adicionar mobile cards, corrigir grids e overflow.
2. **Compras/Análise:** NovaCotacao, CotacoesEmAndamento, ComparacaoCotacao, Historico, Dashboard — ajustes finos de 320px, paginação, abas, matrizes.
3. **Cross-cutting:** modais, filtros, botões, tabelas, formulários, sem overflow horizontal.

### Etapa 7 — Comparação de cotação (Seção 8)
1. Melhorar UX do botão "Aplicar esta recomendação": estado aplicado, feedback, acessibilidade, mobile.
2. Garantir que a seleção aplicada seja visível na matriz.

### Etapa 8 — Landing page (Seção 4)
1. Aplicar Design System/identidade da Edna.
2. Revisar 12 seções, 4 CTAs, formulário LGPD, copy e provas visuais.
3. Responsividade 320-1920, acessibilidade, performance, assets otimizados.
4. Atualizar README/configuração de captação.

### Etapa 9 — Validação
1. `npm run build` em `NEXO-COMPRAS/frontend`.
2. Smoke test manual nas 11 resoluções (DevTools) para páginas-alvo.
3. Verificar console/erros de layout e overflow horizontal.
4. Checklist de acessibilidade básica: foco, contraste, labels, alvo de toque.
5. Não executar commit/push/deploy.

## 6. Critérios de aceite por entrega

- Sem overflow horizontal nas 11 resoluções alvo.
- Ações principais visíveis e utilizáveis em 320px.
- Tabelas críticas com alternativa mobile (cards) ou scroll horizontal controlado.
- Nenhuma mudança em roles, JWT, permissões, backend ou banco.
- `TenantAdmin` não aparece no cabeçalho; lógica de autorização intacta.
- BRL formatado como `R$ 1.234,56`.
- Build frontend passa.

## 7. Riscos e pendências

| Risco/pendência | Tipo | Mitigação |
|---|---|---|
| "Preço anterior" sem campo backend definido | Bloqueante seção 3 | Aguardar contrato Tony/Spock; não inferir dado incorreto. |
| Edição completa de produto pode não existir | Escopo | Confirmar se é criação de fluxo ou apenas campo no modal atual. |
| ComparacaoServico com muitos fornecedores | Layout | Usar scroll horizontal/cards empilhados; minmax seguro. |
| Tabelas de serviço sem padrão mobile | Esforço | Reaproveitar componente/padrão de card já usado em Pedidos. |
| Landing com captação desativada | Comercial/LGPD | Manter endpoint vazio até aprovação; mensagem clara. |
| Design System Edna pendente | Bloqueante visual | Não iniciar implementação visual final antes da entrega. |

## 8. Estimativa de esforço (frontend)

- Etapa 1: 0,5 dia
- Etapa 2: 0,25 dia
- Etapa 3: 0,5–1 dia (depende backend)
- Etapa 4: 0,5 dia
- Etapa 5: 0,75 dia
- Etapa 6: 1,5–2 dias
- Etapa 7: 0,25 dia
- Etapa 8: 1–1,5 dia (depende Edna/copy)
- Etapa 9: 0,5 dia

**Total estimado:** 5,75–7,25 dias úteis de frontend, após pré-requisitos.

## 9. Confirmação de conformidade

- Nenhum arquivo de código-fonte foi editado nesta etapa.
- Nenhum commit/push/deploy foi realizado.
- Este plano foi salvo em `DOCUMENTACAO/UPGRADES_V2_SHURI_FRONTEND_PLANO.md`.
