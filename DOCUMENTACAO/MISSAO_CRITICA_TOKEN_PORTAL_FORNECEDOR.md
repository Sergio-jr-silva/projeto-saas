# CORREÇÃO CRÍTICA — TOKEN E LINK DO PORTAL DO FORNECEDOR
## NEXO COMPRAS | COTAÇÕES DE SERVIÇOS

**Coordenador:** Nick Fury  
**Agentes responsáveis:** Tony Stark, Shuri, Spock, Elliot Alderson, Hank Pym e Temperance Brennan.

## 1. PROBLEMA IDENTIFICADO

O link enviado ao fornecedor não está funcionando e o sistema também não está gerando corretamente o token de acesso.

URL de exemplo que apresenta o problema:

http://nexo-api-production-af6c3e51.up.railway.app/portal-servico/f957b14371e11c571909cb69948588b0f37babbf8250c11be5bffd86625d7b40

Investigar a geração do token, armazenamento, criação do link, envio ao fornecedor e validação do acesso.

Não corrigir apenas a URL de exemplo. Corrigir a implementação para todas as cotações de serviços.

## 2. AGENTE TONY STARK — BACKEND E GERAÇÃO DO TOKEN

Auditar todo o fluxo responsável por gerar tokens de acesso ao portal de serviços.

Verificar:

- Serviço de geração de token.
- Endpoint de criação do portal.
- Endpoint de consulta do portal.
- Persistência do token no PostgreSQL.
- Relacionamento entre token, cotação e fornecedor.
- Expiração do token.
- Validação do token.
- Tratamento de tokens duplicados.
- Tratamento de erros.
- Transações e concorrência.

### Comportamento obrigatório

Quando o usuário solicitar o envio de uma cotação para um fornecedor:

1. Verificar se a cotação existe.
2. Verificar se está vinculada à empresa correta.
3. Verificar se o fornecedor pertence à cotação.
4. Gerar um token criptograficamente seguro, utilizando gerador apropriado para tokens de acesso.
5. Persistir o token ou seu hash, conforme a arquitetura de segurança adotada.
6. Vincular o token à cotação, ao fornecedor e ao tenant.
7. Gerar uma URL pública válida.
8. Retornar a URL ao frontend.
9. Registrar o evento no histórico.

Não gerar tokens previsíveis com GUID simples, timestamp, CNPJ ou identificadores sequenciais.

O token deve ter entropia suficiente e não pode ser reutilizado indevidamente por outro fornecedor ou empresa.

## 3. AGENTE SHURI — FRONTEND E ENVIO DO LINK

Auditar o botão de envio ao fornecedor nas cotações de serviços.

Verificar:

- Evento onClick.
- Função de geração do link.
- Comunicação com a API.
- Resposta do endpoint.
- Estado de carregamento.
- Tratamento de falhas.
- Atualização da interface.
- Cópia do link.
- Compartilhamento pelo WhatsApp ou outro canal já integrado.

### Comportamento esperado

Ao clicar em enviar:

1. A interface solicita a geração do acesso à API.
2. Aguarda a confirmação do backend.
3. Recebe a URL efetivamente gerada.
4. Apresenta o link ao usuário.
5. Disponibiliza botão para copiar.
6. Disponibiliza a opção de compartilhar pelo canal integrado.
7. Apresenta confirmação somente quando a operação for concluída.

Não exibir link fictício ou construído localmente sem confirmação da API.

Se houver erro, apresentar mensagem específica.

## 4. AGENTE SPOCK — BANCO DE DADOS

Auditar a estrutura PostgreSQL relacionada ao portal do fornecedor.

Verificar:

- Tabelas de tokens.
- Tabelas de cotações de serviços.
- Relacionamento com fornecedores.
- Relacionamento com empresas.
- Campos de validade.
- Status de utilização.
- Índices e restrições de unicidade.
- Migrations existentes.

Garantir que o token esteja associado corretamente a:

- TenantId.
- Cotação de serviço.
- Fornecedor.
- Data de criação.
- Data de expiração, quando aplicável.
- Status do acesso.

Não apagar tokens, cotações ou históricos existentes sem análise e autorização.

Se for necessária uma migration, torná-la compatível com os dados existentes e não destrutiva.

## 5. AGENTE ELLIOT ALDERSON — SEGURANÇA

Realizar auditoria de segurança do portal público.

O fornecedor deve conseguir acessar somente a cotação para a qual recebeu autorização.

Garantir:

- Token imprevisível.
- Validação no backend.
- Isolamento por empresa.
- Associação correta entre fornecedor e cotação.
- Proteção contra IDOR.
- Proteção contra enumeração de tokens.
- Rate limiting.
- Expiração configurável.
- Revogação de acesso.
- Logs sem exposição desnecessária do token.
- HTTPS obrigatório em produção.

Nunca confiar apenas no identificador da cotação ou do fornecedor enviado pelo navegador.

O token deve funcionar como credencial de acesso restrita àquela cotação e àquele fornecedor.

## 6. AGENTE HANK PYM — RAILWAY E PRODUÇÃO

Investigar a publicação atual no Railway.

Verificar:

- URL pública da API.
- Configuração de domínio.
- Variáveis de ambiente.
- Porta e roteamento.
- HTTPS.
- Logs de execução.
- Disponibilidade dos endpoints.
- Conexão PostgreSQL.
- Healthcheck.
- Configuração CORS, quando aplicável.

### Correção de domínio

O link de produção não deve depender de uma URL HTTP insegura.

Utilizar HTTPS e, preferencialmente, um domínio público estável configurado para a API.

Verificar se o frontend e backend utilizam a mesma configuração de URL pública.

Não colocar URLs de desenvolvimento ou localhost em links enviados aos fornecedores.

Não inventar registros DNS. Apresentar os registros necessários para configuração caso seja preciso alterar o domínio.

## 7. PORTAL DO FORNECEDOR — FUNCIONAMENTO ESPERADO

Ao abrir o link recebido, o fornecedor deve encontrar uma página pública e profissional.

A página deve:

- Validar o token.
- Identificar a cotação autorizada.
- Exibir informações permitidas da solicitação.
- Exibir os produtos ou serviços solicitados.
- Permitir inserir preços e condições comerciais.
- Permitir informar prazo de entrega ou execução.
- Permitir enviar a proposta.
- Confirmar o recebimento da resposta.

O fornecedor não deve precisar acessar o painel administrativo do Nexo Compras.

Não permitir visualizar outras cotações, fornecedores ou dados internos da empresa.

Se o token estiver inválido, expirado ou revogado, apresentar uma página explicativa e profissional.

## 8. AGENTE TEMPERANCE BRENNAN — TESTES

Executar testes reais em ambiente de homologação.

### Teste 1 — Geração
- Criar uma cotação de serviço.
- Selecionar um fornecedor.
- Solicitar geração do link.
- Confirmar geração do token.
- Confirmar persistência no banco.

### Teste 2 — Acesso público
- Abrir o link em janela anônima.
- Confirmar que o portal carrega sem login.
- Confirmar que somente a cotação autorizada aparece.

### Teste 3 — Resposta
- Informar preços.
- Informar condições.
- Enviar proposta.
- Confirmar persistência.
- Confirmar atualização da cotação no painel do cliente.

### Teste 4 — Segurança
- Tentar acessar com token inválido.
- Tentar acessar com token revogado.
- Tentar acessar com token expirado.
- Tentar alterar identificadores na URL.
- Tentar utilizar token de outro fornecedor.
- Confirmar que nenhuma informação de outra empresa é exposta.

### Teste 5 — Regressão
- Testar mais de um fornecedor na mesma cotação.
- Confirmar que cada fornecedor possui acesso próprio.
- Confirmar que gerar novo link não invalida indevidamente outros fornecedores.
- Confirmar que o envio duplicado não cria registros inconsistentes.

Não enviar solicitações reais para fornecedores durante os testes sem autorização.

## 9. NICK FURY — COORDENAÇÃO

Distribuir as tarefas entre os agentes, evitar alterações conflitantes e exigir revisão de código.

Ordem de execução:

1. Tony Stark e Spock investigam geração e persistência.
2. Shuri investiga frontend e fluxo de envio.
3. Elliot Alderson revisa segurança.
4. Hank Pym audita infraestrutura.
5. Os responsáveis implementam as correções.
6. Temperance Brennan executa testes.
7. Nick Fury consolida e aprova a entrega.

## 10. ENTREGA OBRIGATÓRIA

Apresentar relatório com:

- Causa raiz da falha.
- Arquivos alterados.
- Endpoints corrigidos.
- Fluxo de geração do token.
- Estrutura de persistência.
- Exemplo de link válido, somente de homologação.
- Testes realizados.
- Resultado do acesso público.
- Resultado do envio da proposta.
- Resultado da auditoria de segurança.
- Situação do deploy Railway.
- Pendências restantes.

### REGRAS

- Não apagar dados reais.
- Não resetar o PostgreSQL.
- Não quebrar outras funcionalidades.
- Não alterar regras comerciais das cotações.
- Não publicar alterações sem testes.
- Não afirmar que o problema foi resolvido sem testar o link em janela anônima.

**RESULTADO FINAL:** o cliente deve conseguir gerar um link seguro para cada fornecedor, compartilhar esse link e receber propostas pelo portal público, com os dados corretamente vinculados à cotação, fornecedor e empresa correspondente.