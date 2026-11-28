# MANUAL DE EXECUÇÃO E HOMOLOGAÇÃO — NEXO COMPRAS (QA)

Bem-vindo ao pacote oficial de homologação e testes do **Nexo Compras**. Este guia foi estruturado para que você execute os testes de forma rápida, segura e padronizada.

---

## 1. Estrutura do Pacote de Entrega

O diretório de homologação contém as seguintes pastas e artefatos:

```text
NEXO_COMPRAS_QA/
├── SINc/                      # Sincronizador Desktop x64 compilado (Auto-contido)
│   ├── SINc.exe               # Executável único (Single-File, sem necessidade de .NET Runtime)
│   ├── appsettings.json       # Arquivo de configuração padrão do agente
│   └── app.ico                # Ícone oficial da aplicação
├── BANCO_EXEMPLO/             # Base de dados Firebird pré-populada para homologação
│   ├── BM.FDB                 # Base real com produtos, fornecedores e estoque
│   └── README_BANCO.txt       # Instruções e parâmetros da base Firebird
├── FRONTEND/                  # Interface Web da plataforma Nexo Compras
│   └── dist/                  # Pacote compilado para produção (HTML, CSS, JS)
├── BACKEND/                   # API Central da plataforma Nexo Compras
│   └── Publicacao/            # Publicação ASP.NET Core 9.0 pronta para execução
├── DOCUMENTACAO/              # Manuais e matrizes de validação
│   ├── INSTRUCOES_QA.md       # Este guia detalhado
│   ├── CREDENCIAIS_TESTE.txt  # Usuários padrão, senhas e parâmetros de conexão
│   ├── CASOS_DE_TESTE.md      # Matriz de testes funcionais
│   └── DEPENDENCIAS.md        # Requisitos de infraestrutura e portas
└── RELATORIO_BUILD.md         # Certificado de compilação e reset de dados
```

---

## 2. Passo 1: Inicializando os Serviços Centrais

### 2.1. Banco de Dados PostgreSQL
Certifique-se de que o serviço do PostgreSQL está ativo na porta configurada em `BACKEND/Publicacao/appsettings.json` (porta `5433` ou `5432`).
- As migrações do banco já estão aplicadas.
- O banco encontra-se no estado **limpo (pristine zero)**, contendo apenas o Super Administrador (`admin@nexocompras.com.br`) e os planos de assinatura.

### 2.2. Executando o Backend (API)
Abra um terminal (PowerShell ou Prompt de Comando) e navegue até a pasta de publicação:

```powershell
cd NEXO_COMPRAS_QA\BACKEND\Publicacao
.\Nexo.Api.exe
```

A API iniciará ouvindo por padrão em `http://localhost:5000`. Você verá as mensagens de inicialização do ASP.NET Core e Swagger.

### 2.3. Executando o Frontend Web
Você pode servir a pasta `NEXO_COMPRAS_QA\FRONTEND\dist` usando qualquer servidor HTTP. Exemplos:

- **Via Node.js (npx serve):**
  ```powershell
  npx serve -s NEXO_COMPRAS_QA\FRONTEND\dist -l 5173
  ```
- **Via Python:**
  ```powershell
  python -m http.server 5173 -d NEXO_COMPRAS_QA\FRONTEND\dist
  ```
- **Ou via ambiente de desenvolvimento Vite:**
  ```powershell
  cd NEXO-COMPRAS\frontend
  npm run dev
  ```

Abra o navegador em `http://localhost:5173`.

---

## 3. Passo 2: Acesso Administrativo e Cadastro da Primeira Empresa

1. Acesse `http://localhost:5173/admin` (ou clique no link de administração no rodapé).
2. Autentique-se com o Super Administrador:
   - **E-mail:** `admin@nexocompras.com.br`
   - **Senha:** `Admin@Nexo2026!`
3. Clique em **"🏢 Cadastrar Empresa"**:
   - **Razão Social:** `Supermercado Central de Testes Ltda`
   - **Nome Fantasia:** `Supermercado Central QA`
   - **CNPJ:** `12.345.678/0001-90`
   - **E-mail do Administrador:** `gestor@supermercadoqa.com.br`
   - **Senha:** `User@Nexo2026!`
4. Na listagem de empresas, clique na empresa recém-criada e adicione uma **Filial**:
   - **Nome da Filial:** `Matriz - Loja 01`
   - **Código ERP:** `01`
   - **CNPJ:** `12.345.678/0001-90`
5. Na linha da Filial, clique no botão **"🔑 Gerar Token do SINc"**.
6. Copie o **Token de Integração** gerado (ele será usado no SINc).

---

## 4. Passo 3: Executando e Ativando o SINc (Sincronizador Local)

1. Navegue até a pasta `NEXO_COMPRAS_QA\SINc`.
2. Dê um duplo-clique no executável `SINc.exe`.
   - **Nota:** O SINc é um binário único e autossuficiente (Single-File). Ele não exige que o .NET Runtime esteja instalado na máquina.
3. Ao abrir, a interface do SINc mostrará:
   - Status da Conexão com a Nuvem: Conectado à API (`http://localhost:5000`).
   - Empresa Vinculada: `Não vinculada (informe o Token da Filial)`.
4. Clique no botão de engrenagem **"Configurações"** no canto superior direito:
   - Na aba **"🏢 Identificação & Token"**:
     - Cole o **Token de Integração** obtido no passo anterior.
     - Digite o **CNPJ-Base** (os 8 primeiros dígitos: `12345678`).
     - Clique em **"🔑 Validar Token e Conectar"**.
     - Uma mensagem de confirmação indicará que a empresa e filial foram vinculadas com sucesso e as credenciais foram salvas e criptografadas localmente com DPAPI.
   - Na aba **"🗄️ Banco de Dados ERP"**:
     - Selecione **Firebird**.
     - Host: `127.0.0.1` | Porta: `3050`.
     - Caminho do Banco: Indique o caminho completo para o arquivo `BM.FDB` (exemplo: `C:\NEXO_COMPRAS_QA\BANCO_EXEMPLO\BM.FDB`).
     - Usuário: `SYSDBA` | Senha: `masterkey`.
     - Charset: `NONE` | Dialeto: `3`.
     - Clique em **"Testar Conexão"**. Ao confirmar sucesso, clique em **"Salvar Configurações"**.
5. Na tela principal do SINc, clique no botão azul **"🔄 Sincronizar"**:
   - O SINc executará a introspecção de esquema, extrairá os produtos, estoque e fornecedores da base `BM.FDB` e os enviará em lotes para a API do Nexo Compras.
   - O log de atividades exibirá cada etapa com data/hora em verde (`SUCCESS`).

---

## 5. Passo 4: Validando Produtos, Fornecedores e Cotações no Painel Web

1. Saia do Painel Admin e faça login no Painel do Cliente com as credenciais da empresa criada:
   - **E-mail:** `gestor@supermercadoqa.com.br`
   - **Senha:** `User@Nexo2026!`
2. **Produtos & Estoque:**
   - Acesse o menu **"Produtos & Estoque"**.
   - Verifique a lista de produtos sincronizados.
   - Utilize a **paginação numérica inferior (1, 2, 3 ... Última)** e os filtros de busca para navegar pelos milhares de itens importados.
3. **Criação de Cotação:**
   - Acesse o menu **"Cotações"** -> **"Nova Cotação"**.
   - Digite um título (ex.: `Cotação Semanal de Hortifrúti e Mercearia`).
   - Adicione os itens desejados pesquisando pelo nome ou código.
   - Selecione os fornecedores que receberão o convite.
   - Defina a data limite para encerramento e clique em **"Criar Cotação"**.
4. **Portal do Fornecedor (Preenchimento sem Login):**
   - Acesse a cotação criada e localize o link de resposta de um dos fornecedores convidados:
     `http://localhost:5173/portal/cotacao/{token_aleatorio}`
   - Abra esse link em uma aba anônima (simulando o fornecedor externo).
   - Preencha os preços unitários dos itens, prazo de entrega (em dias) e condições comerciais.
   - Clique em **"Enviar Proposta"**.
5. **Comparação de Propostas e Menor Preço:**
   - Retorne ao Painel do Cliente e acesse a tela **"Comparação de Cotações"**.
   - Observe a matriz comparativa lado a lado com os itens, menores preços destacados em verde, total por fornecedor e economia percentual calculada.
6. **Aprovação e Geração de Pedido:**
   - Selecione o fornecedor vencedor e clique em **"Aprovar Proposta e Gerar Pedido"**.
   - O sistema gerará o Pedido de Compra automaticamente com numeração sequencial.
7. **Histórico e Comparativo de Pedidos:**
   - Acesse a tela **"Histórico"** e clique na aba **"📊 Comparativo de Pedidos & Preços"**.
   - Visualize a evolução histórica de preços unitários entre pedidos passados e atuais.
8. **Relatórios Gerenciais e Exportação:**
   - Acesse a tela **"Relatórios"**.
   - Navegue pelas 5 abas de inteligência de compras:
     * **Compras:** Volume financeiro, pedidos por status e ticket médio.
     * **Economia:** Valor total economizado comparado ao preço de referência.
     * **Fornecedores:** Ranking de fornecedores mais cotados e com melhores prazos.
     * **Produtos:** Itens com maior giro e oscilação de custo.
     * **Cotações:** Taxa de conversão e tempo médio de fechamento.
   - Teste a exportação clicando em **"📥 Exportar Excel"** (arquivo CSV formatado em UTF-8 com BOM para abertura direta no Microsoft Excel).
   - Teste a geração de documento imprimível clicando em **"🖨️ Imprimir / Salvar PDF"**.

---

## 6. Passo 5: Teste de Isolamento Multitenant (Empresa B)

Para comprovar que **uma empresa jamais acessa ou compartilha dados com outra empresa**:

1. No Painel Admin, cadastre uma segunda empresa: `Supermercado Bairro Novo Ltda` (CNPJ diferente: `98.765.432/0001-10`).
2. Adicione uma filial para a nova empresa e gere um novo Token.
3. Faça login no Painel do Cliente com o usuário da Empresa B.
4. Verifique as telas de Produtos, Fornecedores, Cotações e Pedidos:
   - Todas devem estar **estritamente vazias** para a Empresa B.
   - Nenhum produto, cotação ou fornecedor da primeira empresa é visualizado.

---

## 7. Suporte e Resolução de Dúvidas

Se encontrar qualquer inconsistência durante a homologação, consulte a matriz em `CASOS_DE_TESTE.md` e anote o ID do caso de teste afetado junto com o log registrado na pasta `SINc/logs/` ou no console da API.

