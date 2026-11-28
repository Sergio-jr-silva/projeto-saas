# Relatório Bruce — Monetização e Planos do Nexo Compras

**Parte 4 — Item 11 / Relatório D**  
**Data:** 28/11/2026  
**Status:** proposta para aprovação; nenhuma cobrança, preço existente, banco ou código foi alterado.

## Resumo executivo

O Nexo Compras já contém a base técnica para vender por assinatura: planos, ciclo mensal/anual, trial de 14 dias, limites de usuários/filiais/cotações, módulos e sincronizadores SINc. A tabela atualmente semeada no código é:

| Plano atual no código | Mensal | Anual atual | Usuários | Filiais | Cotações/mês |
|---|---:|---:|---:|---:|---:|
| Inicial | R$ 99 | R$ 990 | 2 | 1 | 100 |
| Profissional | R$ 199 | R$ 1.990 | 5 | 3 | 500 |
| Empresarial | R$ 399 | R$ 3.990 | 15 | 10 | 9.999 |

Esses valores são **estado observado**, não recomendação nem alteração aprovada. A proposta comercial para validação é ampliar para quatro portes e subir a ancoragem de valor:

| Plano proposto | Cliente-alvo | Mensal sugerido | Anual sugerido* | Setup sugerido | Margem de contribuição ilustrativa** |
|---|---|---:|---:|---:|---:|
| Essencial | Pequenas empresas | R$ 199 | R$ 1.990 | R$ 990 | 51% |
| Crescimento | Empresas em crescimento | R$ 499 | R$ 4.990 | R$ 2.490 | 44% |
| Multiunidades | Empresas com múltiplas filiais | R$ 999 | R$ 9.990 | R$ 5.900 | 43% |
| Alto Volume | Empresas com alto volume de compras | R$ 2.490 | R$ 24.900 | R$ 12.900 | 55% |

\* Anual sugerido = 10 mensalidades, equivalente a dois meses de desconto.  
\** Margem não é dado observado: é uma simulação com as premissas da seção 7. Deve ser recalculada com custos reais, impostos, gateway, churn e atendimento medidos.

## 1. Diagnóstico do modelo atual

### 1.1 O que foi lido

- `backend/Data/DbInitializer.cs`: semeia Inicial, Profissional e Empresarial; anual é 10 vezes o mensal; trial de 14 dias.
- `backend/Services/AssinaturaService.cs`: checkout aceita Mensal/Anual; anual usa 365 dias e 10 vezes o mensal; limites efetivos vêm do tenant ou do plano para usuários, filiais e cotações.
- `backend/Services/PrecificacaoService.cs`: calcula adicionais por produtos, filiais, usuários, sincronizadores SINc, volume e módulo; arredonda a duas casas; faixa comercial é Essencial/Comercial/Corporativo/Enterprise.

### 1.2 Pontos comerciais a resolver antes de publicar

1. A precificação dinâmica atualmente usa faixa de mensalidade mínima/máxima de **R$ 50 a R$ 250**, enquanto o plano Empresarial semeado é R$399. A tabela de planos e o motor dinâmico não formam uma arquitetura de preços única.
2. O motor trata `Acima de 8.000 produtos`, `Acima de 6 filiais`, `Acima de 10 usuários` e `4 ou mais sincronizadores` como faixas adicionais, mas a proposta comercial deve transformar essas faixas em limites e excedentes compreensíveis ao comprador.
3. Cotações são limitadas no mês; a proposta deve definir o que conta como operação, incluindo cotações de produtos e serviços, canceladas, duplicadas e reprocessadas.
4. SINc/ERP deve ter escopo comercial: quantidade de conectores, frequência, direção da sincronização, suporte e responsabilidade sobre credenciais.
5. A aplicação permite ajuste/manual e desconto pelo Administrador Geral. Todo desconto deve preservar justificativa, validade e aprovação para não destruir margem.

Nenhum desses pontos foi corrigido no código ou banco neste trabalho.

## 2. Estrutura sugerida de planos

O preço deve combinar valor capturado e capacidade consumida, evitando cobrar cada pequeno usuário de modo imprevisível. A mensalidade inclui a plataforma; setup e integrações capturam o trabalho não recorrente.

### 2.1 Essencial — pequenas empresas

- **Preço:** R$199/mês ou R$1.990/ano; setup R$990.
- **Limites:** até 3 usuários, 1 filial, 150 cotações/mês, até 500 produtos cadastrados, 1 sincronizador SINc, 1 integração ERP padrão.
- **Inclui:** cadastro de fornecedores/produtos, cotações de compras, pedidos, comparação de propostas, relatórios básicos, portal de fornecedor quando disponível, permissões básicas e suporte em horário comercial por canal assíncrono.
- **Não inclui:** customização de ERP, múltiplas filiais, SLA prioritário, relatórios sob medida ou alto volume de importações.
- **Objetivo de venda:** substituir planilhas e mensagens dispersas por um processo rastreável para uma unidade.

### 2.2 Crescimento — empresas em expansão

- **Preço:** R$499/mês ou R$4.990/ano; setup R$2.490.
- **Limites:** até 8 usuários, 3 filiais, 600 cotações/mês, até 3.000 produtos, 2 sincronizadores SINc, 1 integração ERP padrão.
- **Inclui:** tudo do Essencial, relatórios avançados, indicadores de economia, regras de aprovação, importação estruturada, permissões por filial e suporte prioritário em horário comercial.
- **Diferencial:** visão consolidada e padronização de compras enquanto a empresa cresce.
- **Excedentes:** ampliar usuários/filiais por add-on aprovado ou migrar para Multiunidades; não vender “ilimitado” sem medir custo.

### 2.3 Multiunidades — empresas com múltiplas filiais

- **Preço:** R$999/mês ou R$9.990/ano; setup R$5.900.
- **Limites:** até 20 usuários, 10 filiais, 2.000 cotações/mês, até 8.000 produtos, 5 sincronizadores SINc, até 2 integrações ERP padrão.
- **Inclui:** tudo do Crescimento, compras centralizadas e por filial, consolidação de fornecedores, regras por unidade, relatórios comparativos, trilha de auditoria, treinamento de administradores e suporte prioritário.
- **Diferencial:** economias de escala e governança sem perder autonomia operacional das filiais.
- **Setup:** mapeamento inicial de filiais, usuários, catálogo, permissões, treinamento e validação de uma carga piloto.

### 2.4 Alto Volume — operações intensivas

- **Preço:** R$2.490/mês ou R$24.900/ano; setup R$12.900.
- **Limites de referência:** até 50 usuários, 30 filiais, 10.000 cotações/mês, mais de 8.000 produtos, até 10 sincronizadores SINc e 3 integrações ERP; acima disso, proposta sob medida.
- **Inclui:** tudo do Multiunidades, maior janela de processamento, acompanhamento de implantação, revisão mensal de uso, suporte com SLA contratado, ambiente/worker dimensionado conforme carga e governança executiva.
- **Diferencial:** continuidade operacional, rastreabilidade e capacidade de processar picos de compras.
- **Proteção de margem:** uso acima dos limites deve acionar revisão de arquitetura/preço, não simplesmente permanecer ilimitado.

## 3. Funcionalidades e limites comerciais

| Dimensão | Essencial | Crescimento | Multiunidades | Alto Volume |
|---|---:|---:|---:|---:|
| Usuários incluídos | 3 | 8 | 20 | 50 |
| Filiais incluídas | 1 | 3 | 10 | 30 |
| Cotações/mês | 150 | 600 | 2.000 | 10.000 |
| Produtos de referência | 500 | 3.000 | 8.000 | >8.000 |
| Sincronizadores SINc | 1 | 2 | 5 | 10 |
| Integrações ERP padrão | 1 | 1 | 2 | 3 |
| Módulo de compras/cotações | ✓ | ✓ | ✓ | ✓ |
| Relatórios básicos | ✓ | ✓ | ✓ | ✓ |
| Relatórios avançados/economias | — | ✓ | ✓ | ✓ |
| Governança por filial | — | ✓ | ✓ | ✓ |
| Portal de fornecedor | ✓ | ✓ | ✓ | ✓ |
| SLA dedicado | — | — | Opcional | Incluído por contrato |
| Treinamento | Guiado | Remoto | Estruturado | Estruturado + acompanhamento |

Os limites são proposta comercial, não alteração dos limites existentes. Devem ser aprovados e depois traduzidos para uma versão de tabela de preços, planos e regras de uso.

### 3.1 Add-ons sugeridos

Somente após medir o custo e aprovar a política:

- usuário adicional: faixa de preço a validar por custo de suporte e valor de aprovação;
- filial adicional: preço por unidade ou pacote, com revisão de suporte e dados;
- sincronizador SINc adicional: preço por agente/frequência, nunca apenas por “botão”; 
- integração ERP customizada: setup sob proposta, com manutenção separada;
- pacote de cotações excedentes: preferível a bloquear um processo crítico, desde que não incentive abuso;
- suporte/SLA premium: mensalidade adicional ou inclusão apenas no Alto Volume.

## 4. Justificativa de preço e ROI do cliente

O argumento não deve ser “quantas telas existem”, mas quanto tempo e desperdício o cliente evita. O vendedor deve medir, antes/depois:

```text
economia_mensal = (horas_antes − horas_depois) × custo_hora_da_equipe
                  + economia_de_compra_observada
                  − custo_incremental_de_operar_o_Nexo
```

O limite racional do preço é uma fração da economia comprovada, deixando benefício líquido para o cliente. Sem dados do cliente, usar uma demonstração de economia em faixa, nunca promessa de percentual.

Ficha de valor para cada oportunidade:

| Dado | Medição necessária |
|---|---|
| Cotações/mês | contagem real dos últimos 3 meses |
| Horas por cotação | amostra cronometrada antes do piloto |
| Pessoas envolvidas | compras, gestores, financeiro e filiais |
| Economia por negociação | diferença entre referência/menor proposta e compra final, com cuidado para não atribuir causalidade indevida |
| Retrabalho | pedidos corrigidos, duplicidades, aprovações fora do prazo |
| Custo atual | planilha, ERP, e-mail, integração, equipe e terceirização |
| Resultado do piloto | horas, prazo, economia e erros comparáveis |

### 4.1 Exemplo de ancoragem sem promessa

Se o cliente medir `H` horas economizadas por mês e atribuir custo carregado `R` por hora, o teto de valor econômico mensal antes de considerar economia de preço é `H × R`. O preço sugerido deve ser negociado somente depois de medir `H` e `R`; o exemplo não fornece valores e não deve ser apresentado como resultado garantido.

## 5. Implantação, setup e suporte

### 5.1 O setup cobre

- descoberta do processo e responsáveis;
- cadastro/importação inicial de filiais, usuários, fornecedores e produtos;
- configuração de permissões e regras de aprovação;
- mapeamento da integração ERP/SINc dentro do escopo;
- treinamento de administradores;
- piloto com amostra e aceite;
- documentação de operação e critérios de escalonamento.

Fora do setup padrão: saneamento amplo de dados, desenvolvimento de conector proprietário, alterações no ERP do cliente, migração histórica não prevista e suporte presencial. Esses itens devem ter orçamento e aceite próprios.

### 5.2 Atendimento estimado

Premissas internas de planejamento — **estimativas, não custos observados**:

| Plano | Horas de suporte/CS por mês | Horas de setup | Custo-hora carregado usado na simulação |
|---|---:|---:|---:|
| Essencial | 1 h | 4 h | R$80/h |
| Crescimento | 3 h | 12 h | R$80/h |
| Multiunidades | 6 h | 24 h | R$80/h |
| Alto Volume | 12 h | 50 h | R$80/h |

Essas horas devem ser substituídas por tickets, reuniões e implantações reais. O custo de atendimento mensal é `horas_suporte × custo_hora`; o custo de setup é `horas_setup × custo_hora`, acrescido de custos de viagem ou consultoria quando houver.

## 6. Infraestrutura estimada

### 6.1 Preços públicos de referência

Railway publica cobrança por assinatura mais uso. Na consulta de 28/11/2026, a documentação mostrava Free com US$1 de créditos de uso, Hobby com mínimo de US$5/mês e Pro com mínimo de US$20/mês; os recursos publicados incluíam US$10/GB-mês de RAM, US$20/vCPU-mês, US$0,15/GB-mês de volume e US$0,05/GB de egress. O valor efetivo depende de uptime, memória, CPU, armazenamento, tráfego e número de serviços. [Fonte oficial Railway](https://docs.railway.com/pricing)

Alternativa consultada: Render publica plano Hobby de workspace a US$0/mês mais compute e Pro a US$25/mês mais compute; PostgreSQL gerenciado e serviços têm tabelas próprias. [Fonte oficial Render](https://render.com/pricing)

Esses valores são referências de infraestrutura, não autorização para contratar. A região, impostos, backups, observabilidade, domínio, e-mail transacional e gateway não estão incluídos automaticamente.

### 6.2 Modelo de custo por cliente

Para orçar sem falsa precisão, separar:

```text
C_infra_total = C_base_plataforma + C_postgres + C_workers_SINc
                + C_backup + C_logs + C_egress + C_monitoramento
C_infra_por_cliente = C_infra_total / clientes_ativos
```

Premissas de capacidade a medir:

- API/web: CPU e RAM em pico de cotação, relatório e importação;
- PostgreSQL: tamanho dos dados por tenant, índices, retenção e conexões;
- SINc: número de sincronizadores, frequência, registros processados e duração;
- suporte: logs e retenção necessários para investigar incidentes;
- alta disponibilidade: réplica, backup e RPO/RTO, quando vendidos.

Alocação interna inicial para simular margem — **estimativa de gestão, não preço Railway** — pode ser feita por tenant e revisada mensalmente. Use a planilha de custos real para substituir a alocação; clientes de Alto Volume não devem subsidiar-se por uma média de baixa utilização.

## 7. Margem de contribuição estimada

### 7.1 Premissas da simulação

Para produzir uma primeira referência comparável, usei:

- custo-hora carregado de suporte/CS: **R$80/h**, hipótese interna;
- câmbio orçamentário: **R$6 por US$1**, apenas para converter referências públicas de infraestrutura, não cotação;
- alocação variável de infraestrutura por cliente/mês: Essencial US$3, Crescimento US$7, Multiunidades US$15, Alto Volume US$25;
- custos não incluídos: impostos, gateway, inadimplência, vendas, desenvolvimento de produto, plantão, suporte presencial e custo financeiro;
- margem de contribuição = `(receita mensal − suporte − infraestrutura alocada) / receita mensal`.

### 7.2 Resultado ilustrativo

| Plano | Receita mensal | Infra alocada | Suporte | Custo variável estimado | Contribuição | Margem |
|---|---:|---:|---:|---:|---:|---:|
| Essencial | R$199 | R$18 | R$80 | R$98 | R$101 | 51% |
| Crescimento | R$499 | R$42 | R$240 | R$282 | R$217 | 44% |
| Multiunidades | R$999 | R$90 | R$480 | R$570 | R$429 | 43% |
| Alto Volume | R$2.490 | R$150 | R$960 | R$1.110 | R$1.380 | 55% |

Não são margens contábeis nem previsão. Recalcular incluindo impostos do regime da empresa, taxas do meio de pagamento, churn, CAC amortizado, descontos, suporte real, disponibilidade, backup e custo de desenvolvimento. O setup deve ser avaliado separadamente:

```text
margem_setup = (setup_cobrado − horas_setup × custo_hora − custos_diretos_setup)
                / setup_cobrado
```

### 7.3 Meta de gestão

Não conceder desconto que leve a contribuição recorrente abaixo do piso aprovado pela direção. Uma regra operacional possível é exigir justificativa para desconto que reduza a margem projetada abaixo de 40%, mas esse piso é recomendação de governança, não regra existente no sistema.

## 8. Estratégia de demonstração, prova de valor e conversão

### Etapa 1 — qualificação

Perguntar volume mensal de cotações, número de filiais, ERP/SINc, tempo por cotação, usuários e principal gargalo. Classificar o prospect em uma das quatro faixas; não cotar Alto Volume sem entender picos e integração.

### Etapa 2 — demonstração orientada a processo

Mostrar em 20–30 minutos: cadastro de fornecedores, criação de cotação, comparação de respostas, aprovação, pedido, relatório de economia e visão por filial. Usar dados fictícios ou autorizados e deixar claro o que é protótipo, integração disponível e item sob implantação.

### Etapa 3 — piloto de prova de valor

Executar 14 dias, alinhado ao trial já presente no código, com uma unidade, uma categoria de compras e um responsável. Medir baseline antes do piloto e resultado depois. O piloto deve ter critérios de sucesso escritos: tempo por cotação, prazo de aprovação, cobertura de fornecedores, erros e economia observada.

### Etapa 4 — proposta e conversão

Entregar proposta com plano, limites, setup, integrações, SLA, responsabilidades, preço mensal/anual, validade e critério de expansão. O vendedor deve mostrar o cálculo de valor do próprio cliente, não uma economia genérica.

### Etapa 5 — expansão

Após 30/60/90 dias, revisar uso real: usuários, filiais, cotações, sincronizações, relatórios usados, tickets e economia. Expandir por filial, volume ou módulo apenas quando houver evidência de valor e capacidade operacional.

### Funil e indicadores

Medir leads → demonstrações → pilotos → clientes pagos → retenção em 90 dias. Indicadores econômicos: CAC, taxa de conversão, ticket médio, MRR, churn, margem de contribuição, payback do setup e horas de suporte por cliente.

## 9. Recomendação final para aprovação

1. Manter a tabela atual sem alterações até aprovação formal.
2. Aprovar a pesquisa dos quatro pacotes propostos, com preços tratados como hipótese comercial.
3. Unificar, em decisão posterior, o motor de precificação dinâmica com a tabela de planos; hoje o teto R$250 conflita com Empresarial R$399.
4. Medir custos reais de Railway/PostgreSQL/SINc e atendimento com um piloto antes de confirmar margens.
5. Criar uma política de desconto, setup, excedente e revisão anual.
6. Não prometer integração ERP/SINc, SLA ou volume “ilimitado” sem escopo técnico e custo aprovados.

## Fontes e rastreabilidade

- Especificação: `DOCUMENTACAO/MISSAO_12_AGENTES_NEXO_COMPRAS.md`, Item 11 e Relatório D.
- Código lido: `NEXO-COMPRAS/backend/Services/PrecificacaoService.cs`, `AssinaturaService.cs` e `Data/DbInitializer.cs`.
- [Railway — pricing e recursos](https://docs.railway.com/pricing)
- [Railway — pricing pública](https://railway.com/pricing)
- [Render — pricing](https://render.com/pricing)

**Limitação:** não foram fornecidos custos reais de atendimento, clientes ativos, volume de uso, impostos, gateway, churn, CAC, dados de Railway ou contrato de suporte. As margens e custos internos acima são premissas de simulação e devem ser substituídos por medições antes de contratação ou publicação.
