# Relatório D — Produto e Monetização (Nick Fury)

**Missão dos 12 Agentes — Item 14 | NEXO-COMPRAS**
**Data:** 28/11/2026
**Status:** propostas definidas e landing page construída; preços existentes, cobranças e banco **não alterados**.

## Objetivo
Definir planos, precificação, argumentos comerciais, estrutura da landing page e plano de captação/conversão.

## Agentes envolvidos
Bruce Wayne (Financeiro), Hermione Granger (Produto), Shuri (Frontend), Edna Moda (UI/UX), Saul Goodman (Marketing), Spock (Banco), Hank Pym (DevOps).

## 1. Proposta de planos
Fonte: [`RELATORIO_BRUCE_MONETIZACAO_E_PLANOS.md`](RELATORIO_BRUCE_MONETIZACAO_E_PLANOS.md) (18.186 bytes). Estado atual no código: Inicial R$99 / Profissional R$199 / Empresarial R$399, anual 10x, trial de 14 dias — **observado, não alterado**.

| Plano proposto | Cliente-alvo | Mensal sugerido | Anual sugerido | Setup sugerido |
|---|---|---:|---:|---:|
| Essencial | Pequenas empresas | R$199 | R$1.990 | R$990 |
| Crescimento | Empresas em crescimento | R$499 | R$4.990 | R$2.490 |
| Multiunidades | Múltiplas filiais | R$999 | R$9.990 | R$5.900 |
| Alto Volume | Alto volume de compras | R$2.490 | R$24.900 | R$12.900 |

## 2. Precificação sugerida
- Anual sugerido = 10 mensalidades (dois meses de desconto).
- Margens ilustrativas (Essencial 51%, Crescimento 44%, Multiunidades 43%, Alto Volume 55%) são **simulações com premissas**, não dados observados; devem ser recalculadas com custos reais, impostos, gateway, churn e atendimento.
- **Conflito documentado:** o motor de precificação dinâmica usa faixa de R$50–R$250, enquanto o plano Empresarial semeado é R$399. A proposta ainda não foi unificada no código.
- Limites por plano (usuários, filiais, cotações/mês, produtos e sincronizadores SINc) estão detalhados no relatório do Bruce.

## 3. Argumentos comerciais
1. Substituir planilhas e mensagens dispersas por um processo rastreável de compras.
2. Comparar propostas e demonstrar economia realizada com indicadores.
3. Histórico de fornecedores, pedidos e ordens de serviço em um só lugar.
4. Para multiunidades: consolidação com governança por filial e autonomia operacional.
5. Para alto volume: continuidade, rastreabilidade e tratamento de picos de compras.

## 4. Estrutura da landing page
- Projeto independente em `NEXO-COMPRAS/landing-page/`, verificado no disco: `index.html` (12.101 bytes), `styles.css` (10.634 bytes), `script.js` (3.409 bytes), `config.js`, `terms.html`, `privacy.html`, `README.md` e o logo comercial SVG.
- **12 blocos responsivos, 4 CTAs, WhatsApp informado e formulário de 7 campos validado, mantido sem envio** por decisão do usuário.
- Requisitos de conversão (`CA-12.1`–`CA-12.5`) em [`RELATORIO_HERMIONE_PRODUTO_E_FLUXOS.md`](RELATORIO_HERMIONE_PRODUTO_E_FLUXOS.md) (32.531 bytes); diretrizes visuais em [`RELATORIO_EDNA_UX_E_IDENTIDADE_COMERCIAL.md`](RELATORIO_EDNA_UX_E_IDENTIDADE_COMERCIAL.md).
- `npm run build` do frontend passou (✓ 2,59 s; avisos de bundle >500 kB e `use client`); landingpage sem build próprio, `node --check script.js` OK conforme a Shuri.

## 5. Plano de captação e conversão
- **Captação:** base de 100 empresas reais em Recife/RMR (`BASE_PROSPECCAO_RECIFE_RMR.csv`) com 48 Lead A, 47 Lead B e 5 Lead C; Instagram com calendário de 30 dias; prospecção em 4 canais (Relatório C).
- **Conversão:** funil de 9 etapas com 10 indicadores do Saul; demonstração por segmento priorizado (Distribuidoras, Supermercados, Padarias); proposta por porte do Bruce.
- **Publicação:** subdomínio isolado proposto por Hank Pym, sem alterar DNS e sem deploy sem autorização.

## Problemas encontrados
1. Nenhum preço existente foi alterado; a proposta depende da sua aprovação.
2. Falta a identidade/controlador LGPD para fechar `terms.html` e `privacy.html` antes da publicação.
3. Landing page não tem captura-real do portal (a conta exibe dados de tenant) nem integração com formulário de envio — decisão de não enviar foi preservada.

## Próximas etapas
1. Aprovar ou ajustar os 4 planos e unificar a faixa do motor de precificação com a tabela de planos.
2. Informar identidade/controlador LGPD e validar os textos legal e de privacidade.
3. Rodar a bateria de testes com banco e autorizar a publicação em subdomínio isolado.

**Termos:** setup = cobrança única de implantação; SINc = sincronizador com ERP/Firebird; CTA = chamada para ação; opt-in = consentimento de contato.

**Não verificado:** cobrança real, integração do formulário, publicação e conversão efetiva. **Gravado nesta tarefa:** apenas este relatório em `DOCUMENTACAO/`.
