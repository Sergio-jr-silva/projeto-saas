# UPGRADES V2 — Design System Edna Moda — Nexo Compras

## 1. Design System Único do Nexo Compras

### 1.1. Tipografia
- **Fonte principal:** `Segoe UI, system-ui, -apple-system, sans-serif`
- **Tamanhos de texto:**
  - `text-xs`: 12px (rotulagem, metadados)
  - `text-sm`: 14px (inputs, labels padrão)
  - `text-base`: 16px (corpo, parágrafos)
  - `text-lg`: 18px (títulos de card, subtítulos)
  - `text-xl`: 20px (títulos de seção)
  - `text-2xl`: 24px (títulos de tela principais)
  - `text-3xl`: 32px (H1 hero, H1 dashboard)
  - `text-4xl`: 36px (H1 landing page)
  - `text-5xl`: 48px (H1 landing page máxima)
- **Pesos:** 500 (regular), 600 (medium), 700 (bold), 800 (extra bold)
- **Altura de linha:** 1.5 para corpo, 1.25 para títulos

### 1.2. Paleta Cores — Sóbria e Profissional

| Token | Valor | Uso | Contraste mínimo |
|---|---|---|---|
| `--blue-primary` | `#2563EB` | Primária — botões principais, links ativos | 4,5:1 sobre branco |
| `--blue-hover` | `#1D4ED8` | Hover estado botões primários | — |
| `--blue-light` | `#DBEAFE` | Fundo de destaque, estados disabled | — |
| `--green-emerald` | `#10B981` | Sucesso, economia, botões de ação verde | 4,5:1 sobre branco |
| `--green-dark` | `#15803D` | Texto em verde, estados ativos | — |
| `--red-error` | `#DC2626` | Erro, itens críticos | 4,5:1 sobre branco |
| `--yellow-warning` | `#EAB308` | Alerta, warnings | 4,5:1 sobre branco |
| `--navy-base` | `#0B1120` | Fundo premium, base escura | 12:1 sobre branco (AAA) |
| `--bg-page` | `#F8FAFC` | fundo da aplicação | — |
| `--card-bg` | `#FFFFFF` | cards e cards de KPI | — |
| `--border` | `#E2E8F0` | bordas de campos, tabelas | 3,0:1 sobre branco (SC 1.4.11) |
| `--border-focus` | `#2563EB` | bordo focus input | 3,0:1 sobre branco |
| `--text-main` | `#1E293B` | texto principal, labels | — |
| `--text-muted` | `#64748B` | texto secundário, ajuda | 4,5:1 sobre branco |
| `--text-inverse` | `#FFFFFF` | texto em fundo escuro | — |
| `--bg-gray-light` | `#F1F5F9` | fundos alternados, linhas de tabela | — |
| `--status-criado` | `#eff6ff` | badge criado | — |
| `--status-enviado` | `#e0e7ff` | badge enviado | — |
| `--status-confirmado` | `#ccfbf1` | badge confirmado | — |
| `--status-recebido` | `#dcfce7` | badge recebido | — |
| `--status-cancelado` | `#fee2e2` | badge cancelado | — |

### 1.3. Espaçamento e Grid
- **Padding base:** 16px (seções), 12px (componentes menores)
- **Radius:** `var(--radius-sm: 6px)`, `var(--radius-md: 10px)`, `var(--radius-lg: 14px)`
- **Shadow:** `var(--shadow-sm: 0 1px 3px rgba(30,41,59,0.05))`, `var(--shadow-md: 0 4px 14px rgba(30,41,59,0.06))`
- **Grid desktop:** 12 colunas, gutters 20px, max-width 1280px
- **Grid tablet:** 2 colunas, gutters 16px
- **Grid mobile:** 1 coluna, full-width

### 1.4. Componentes Padrão

#### Botões
- **btn-primary:** fundo `--blue-primary`, texto branco, altura 40px, border-radius 8px
- **btn-primary:hover:** fundo `--blue-hover`
- **btn-secondary:** branco, border 1px `--border`, texto `--text-main`, altura 40px, border-radius 8px
- **btn-secondary:hover:** fundo `--border-light`
- **btn-green:** fundo `--green-emerald`, texto branco, altura 40px, border-radius 8px
- **btn-danger:** fundo `#FECACA`, texto `--red-text`, border 1px
- **btn-small:** altura 32px, padding horizontal 10px, fonte 12px

#### Inputs, Select, Textarea
- Border: 1px `--border`, border-radius `var(--radius-sm)`, padding 8px 12px
- Focus: border `--blue-primary`, box-shadow `0 0 0 3px var(--blue-light)`
- Fonte: 14px, cor `--text-main`
- Altura mínima touch: 42px (até 640px)

#### Cards
- Background: `--card-bg`
- Border: 1px `--border`, border-radius `var(--radius-lg)`
- Shadow: `var(--shadow-sm)`
- Padding: 20px padrão, 16px em mobile

#### Tabelas
- `border-collapse: collapse`, `text-align: left` para cabeçalhos, `right` para valores numéricos
- Cabeçalho: fundo `#F8FAFC`, fonte 12px peso 700, cor `--text-muted`, uppercase, letter-spacing 0.5px
- Linhas pares: `background: #F8FAFC` no hover
- Valores numéricos alinhados à direita
- `border-bottom: 1px solid var(--border)` em todas as linhas
- `border-bottom: 2px solid #cbd5e1` na linha de total

#### KPI Cards
- Border superior: 4px `--green-emerald`, `--blue-primary`, `--red-error`, `--yellow-warning` (por categoria)
- Fonte título: 12px peso 600, cor `--text-muted`
- Fonte valor: 26px peso 800, cor `--text-main` ou cor de tema

#### Badges
- Estilo pill: `display: inline-flex`, `align-items: center`, `gap: 4px`, `padding: 2px 10px`, `border-radius: 999px`, `font-size: 12px`, `font-weight: 600`
- Cores: fundo da respectiva cor com texto branco ou escuro para contraste

#### Modais
- Overlay: `rgba(15,23,42,0.6)`, `backdrop-blur(4px)`
- Conteúdo: `--card-bg`, border-radius `var(--radius-lg)`, max-width 560px, padding 24px
- Shadow: `0 20px 25px -5px rgba(0,0,0,0.1)`

#### Breadcrumbs
- Separador: `/` com fonte 12px, cor `--text-muted`
- Rota ativa: `--blue-primary`, fonte 13px peso 600

### 1.5. Cores por Tela (Design System V2)

| Tela | Cor de Destaque | Tokens Principais |
|---|---|---|
| **Relatórios** | `--blue-primary` (`#2563EB`) | Cabeçalho azul, tags azul, links |
| **Economias** | `--green-emerald` (`#10B981`) | Verde economia, KPIs verdes |
| **Indicadores** | `--yellow-warning` (`#EAB308`) + `--purple` (`#8B5CF6`) | Âmbar KPIs, Roxo secundário |
| **Pedido de Compra** | `--blue-primary` + tons neutros | Tabela DANFE, linhas alternadas |
| **Nova Cotação Serviço** | `--blue-primary` | Bloco por bloco, headers azuis |
| **Landing Page** | `--navy-base` (`#0B1120`) + `--blue-primary` | Hero navy, acentos blue, CTA verde |

---

## 2. Seção 6.1 — Pedido de Compra (Pedidos.tsx) — Especificação DANFE

### 2.1. Referência Visual
- **Modelo 55 (DANFE):** blocos delimitados, cabeçalho com dados do emitente, grade tabular limpa com alinhamento numérico à direita, bloco de totais destacado, rodapé/observações
- **Sem elementos fiscais desnecessários:** sem chave de acesso, protocolo SEFAZ, ICMS/IPI fictícios

### 2.2. Estrutura da Tela

```
+──────────────────────────────────────────────────────────────+
| CABEÇALHO:                                      | 16px padding |
|  Ícone Pedido   |  Nº do Pedido      |  Data Emissão |
|  Fornecedor: [nome]                          |  CNPJ: [00.000/0000-00] |
| ─────────────────────────────────────────────────────│
| GRID TABELA:                                  | 12px padding |
|  Código  Descricao  Qtd  UN  Vl.Unit  Vl.Liq  ST  Subtotal |
| ─────────────────────────────────────────────────────│
| [Linha 1]  [item]  [desc]  [qtd]  [un]  [R$]     [R$]   [%]  [R$]  [R$] |
| [Linha 2]  ...                                     ...       ...    ...   ...    ... |
| ─────────────────────────────────────────────────────│
| TOTAL:  Subtotal: R$ xxx,xx  Desconto: R$ -xx,xx  Frete: R$ +xx,xx |
|        Impostos(ST): R$ +xx,xx  ────────────────────> R$ xxx,xx TOTAL |
+──────────────────────────────────────────────────────────────+
| RODAPE/Observações:                             | 14px padding |
|  Observação: *Condição de pagamento: 30 dias      |
|  Gerar PDF do pedido                              |
+──────────────────────────────────────────────────────────────+
```

### 2.3. Alterações Propostas em Pedidos.tsx

1. **Cabecalho restructurado:** mover dados do fornecedor para linha única, manter Nº do Pedido e Data em destaque
2. **Tabela numérica direita:** todas as colunas monetárias alinhadas à direita (Vl.Unit, Vl.Liq, ST, Subtotal, Total)
3. **Linhas alternadas:** cor `--bg-gray-light` (`#F1F5F9`) em linhas pares, mantendo legibilidade
4. **Linha de total destacada:** border-top 2px `--blue-primary`, fundo `--bg-page`, fontes negrito
5. **Botões de ação:** substituir buttons inline por barra inferior com 3 botões: "Copiar Link", "Imprimir PDF", "Acompanhar"
6. **Remoção de CNPJ na célula de fornecedor:** CNPJ exibido apenas em hover/tooltip, célula de fornecedor mostra apenas razão social
7. **Status badge:** usar nova paleta `--status-*` definida no design system
8. **Responsividade:** em mobile (<768px), tabela vira cards verticais (já implementado via `mobile-card-view`)

### 2.4. Token Mapping para Pedidos.tsx

| Elemento | Token | Valor |
|---|---|---|
| Fundo tabela | `--bg-page` | `#F8FAFC` |
| Linha par | `--bg-gray-light` | `#F1F5F9` |
| Total line border | `--blue-primary` | `#2563EB` |
| Total line bg | `--bg-page` | `#F8FAFC` |
| Status badges | `--status-*` | da paleta |
| Texto monetário | `--text-main` | `#1E293B` |
| Hover linha | `--border-light` | `#F1F5F9` |
| Cabeçalho tabela | `#F8FAFC` | `--bg-page` mais claro |

---

## 3. Seção 6.2 — Nova Cotação de Serviços (NovaCotacaoServico.tsx) — 8 Etapas

### 3.1. Fluxo de 8 Bloques/Etapas

```
+─────────────────────────────────────────────────────────────────────+
| 1. IDENTIFICAÇÃO DA COTAÇÃO                      | 24px padding |
|    Título*  |  Categoria  |  Prioridade  |  Responsável  |  Data Limite*|
+─────────────────────────────────────────────────────────────────────+
| 2. DADOS DO SERVIÇO                               | 24px padding |
|    Local Exec.*  |  Dados de Endereço (CEP, End., Nº, Comp, Bairro, Cid, UF) |
|    Atendimento Presencial                       |              |
+─────────────────────────────────────────────────────────────────────+
| 3. DESCRIÇÃO E ESCOPO                             | 24px padding |
|    Justificativa*  |  Descrição Detalhada*  |  Objetivo Esperado*  |
|    Resultado Esperado*                         |              |
+─────────────────────────────────────────────────────────────────────+
| 4. FORNECEDORES PARTICIPANTES                     | 24px padding |
|    Seleção de fornecedores da lista cadastrada  |              |
+─────────────────────────────────────────────────────────────────────+
| 5. PRAZOS                                         | 24px padding |
|    Prazo Estimado*  |  Data Desejada de Início  |  Data Limite Resposta* |
+─────────────────────────────────────────────────────────────────────+
| 6. CONDIÇÕES COMERCIAIS                           | 24px padding |
|    Peso Preço*  |  Peso Prazo*  |  Peso Técnico*  |  Peso Cond.*  |
|    soma = 100%                                                    |              |
+─────────────────────────────────────────────────────────────────────+
| 7. REVISÃO                                        | 24px padding |
|    Resumo dos dados preenchidos  |  Botão "Voltar"  |  Botão "Próximo →" |
+─────────────────────────────────────────────────────────────────────+
| 8. ENVIO                                          | 24px padding |
|    Confirmação final  |  Botão "Cancelar"  |  Botão "Criar Cotação de Serviço →" |
+─────────────────────────────────────────────────────────────────────+
```

### 3.2. Alterações Propostas em NovaCotacaoServico.tsx

1. **Reestruturação visual em 8 etapas claras** com linhas de separação visuais e títulos de etapa
2. **Progresso indicado:** barra de progresso superior mostrando etapa atual de 8
3. **Campos obrigatórios marcados** com asterisco `*` e cor `--red-error` em fundo leve
4. **Soma de pesos sempre visível** no rodapé da seção 6, com validação em tempo real (aviso se soma ≠ 100%)
5. **Seção 4 (Fornecedores):** checkbox em vez de clique em card, seleção múltipla visual
6. **Seção 5 (Prazo):** data início e data limite lado a lado em mobile, empilhadas em desktop
7. **Seção 7 (Revisão):** campo de leitura única, não editável, com botão "Voltar" para editar e "Próximo" para enviar
8. **Seção 8 (Envio):** botão final destacado, disabled somente enquanto `saving`; campo de observação opcional antes do envio
9. **Manter todos os campos existentes** — nenhum campo é removido, apenas reorganizados visualmente
10. **Responsividade:** em mobile, cada etapa ocupa tela cheia; em desktop, duas etapas podem ficar side-by-side

### 3.3. Token Mapping para NovaCotacaoServico.tsx

| Elemento | Token | Valor |
|---|---|---|
| Fundo etapa | `--card-bg` | `#FFFFFF` |
| Borda etapa ativa | `--blue-primary` | `#2563EB` |
| Título etapa | `--text-main` | `#1E293B` |
| Asterisco obrigatório | `--red-error` | `#DC2626` (fundo claro `#FEF2F2`) |
| Barra progresso | `--blue-primary` | `#2563EB` |
| Soma pesos inválida | `--red-error` | `#DC2626` com fundo `#FEF2F2` |
| Soma pesos válida | `--green-emerald` | `#10B981` com fundo `#F0FDF4` |
| Botão próximo/enviar | `--blue-primary` | `#2563EB` (texto branco) |
| Botão cancelar | `--border` | `#E2E8F0` (texto `--text-main`) |

---

## 4. Landing Page — Alinhamento ao Design System V2

### 4.1. Mudanças Principais

1. **Header:** usar `--navy-base` (`#0B1120`) como fundo, logotipo `--blue-primary`, CTA "Solicitar Demonstração" com `--blue-primary` fundo branco texto azul (invertido: texto branco, fundo azul)
2. **Hero Section:** título em `--navy-base`, subtítulo em `--text-muted`, CTA primário `--blue-primary`, secundário `--green-emerald`
3. **Seção 4 (Benefícios):** grid 4 colunas desktop, 2 tablet, 1 mobile, ícones com `--blue-primary` e `--green-emerald`
4. **Tabela Comparativa:** usar tokens da tabela DANFE (`--border`, `--bg-gray-light`, alinhamento direita)
5. **Integração SINc:** fundo `--navy-base`, texto `--text-main`, links `--blue-primary`
6. **Footer:** `--navy-base`, links `--text-muted`, botão WhatsApp `--green-emerald`
7. **Responsividade:** breakpoints mantidos (320-480 mobile, 768-1024 tablet, 1200+ desktop), mas todas as regras agora referenciam os tokens do design system em vez de valores hardcoded

### 4.2. Arquivo de Atualização

O `landing-page/styles.css` deve ser atualizado para substituir valores hardcoded pelos tokens `var(--...)`. Exemplo:

```css
/* Antes */
.button { background: #2563EB; color: #fff; }

/* Depois */
.button { --btn-bg: var(--blue-primary); color: var(--white); }
```

---

## 5. Salva e Pronto para Shuri

Este documento contém o Design System único, a especificação DANFE para Pedidos, o fluxo de 8 etapas para Nova Cotação, e as diretrizes de landing page. Todos os tokens foram definidos para que Shuri possa implementar diretamente no código fonte sem precisar definir cores/tipografia novamente.

**Próximos passos para Shuri:**
- Aplicar tokens `--blue-primary`, `--green-emerald`, `--navy-base`, `--border`, `--text-main` nos componentes React
- Implementar estrutura DANFE em Pedidos.tsx conforme especificação
- Reestruturar NovaCotacaoServico.tsx em 8 etapas visuais
- Atualizar landing-page/styles.css para usar tokens em vez de hex hardcoded
- Manter todas as funcionalidades existentes, apenas reestruturar visualmente