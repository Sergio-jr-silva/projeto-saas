================================================================================
NEXO COMPRAS — BANCO DE DADOS DE EXEMPLO (FIREBIRD)
Arquivo: BM.FDB
================================================================================

1. DESCRIÇÃO
Este arquivo (BM.FDB) é uma base de dados Firebird real pré-populada com produtos,
fornecedores, estoque e histórico de movimentações para homologação de ponta a ponta
do Sincronizador Local (SINc) e da plataforma Nexo Compras.

2. PARÂMETROS DE CONEXÃO PADRÃO
- Gerenciador (SGBD): Firebird SQL Server (versões 2.5, 3.0, 4.0 ou 5.0)
- Host Padrão: 127.0.0.1 (ou localhost)
- Porta Padrão: 3050
- Usuário Padrão: SYSDBA
- Senha Padrão: masterkey
- Dialeto SQL: 3
- Charset: NONE (ou WIN1252 / ISO-8859-1)

3. ESTRUTURA E TABELAS RECONHECIDAS
O motor de introspecção do SINc detecta automaticamente as seguintes entidades nesta base:
- Produtos: Tabela PRODUTO (Campos: CODIGO, DESCRICAO, UNIDADE, CODIGOBARRAS, PRECOVENDA, PRECOCUSTO, etc.)
- Estoque: Tabela ESTOQUE / PRODUTO (Campos: CODIGO, QUANTIDADE, ESTOQUEMINIMO, ESTOQUEMAXIMO, etc.)
- Fornecedores: Tabela FORNECEDOR / CLIENTES (Campos: CODIGO, RAZAO, FANTASIA, CNPJ, TELEFONE, EMAIL, etc.)

4. COMO UTILIZAR NO SINc (PASSO A PASSO)
a) Certifique-se de que o serviço do Firebird esteja em execução na máquina de teste (porta 3050).
b) Copie o arquivo BM.FDB para um caminho de fácil acesso (ex.: C:\NEXO_COMPRAS_QA\BANCO_EXEMPLO\BM.FDB).
c) No SINc, abra a aba "Banco de Dados ERP":
   - Tipo de Banco: Firebird
   - Host: 127.0.0.1
   - Porta: 3050
   - Caminho da Base: C:\NEXO_COMPRAS_QA\BANCO_EXEMPLO\BM.FDB
   - Usuário: SYSDBA
   - Senha: masterkey
   - Charset: NONE
   - Dialeto: 3
d) Clique no botão "Testar Conexão". A mensagem "Conexão estabelecida com sucesso!" deve ser exibida.
e) Salve as configurações e clique em "Sincronizar" para enviar os dados para a plataforma Web.
================================================================================

