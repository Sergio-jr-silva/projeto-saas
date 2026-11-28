# NEXO COMPRAS — MATRIZ DE DEPENDÊNCIAS E REQUISITOS DE SISTEMA

Este documento descreve os requisitos de infraestrutura, softwares necessários e portas de comunicação para homologação da suíte **Nexo Compras**.

---

## 1. Requisitos Mínimos da Estação / Servidor de QA

| Componente | Requisito Mínimo | Recomendado |
| :--- | :--- | :--- |
| **Sistema Operacional** | Windows 10 (64-bit) ou Windows Server 2016+ | Windows 11 (64-bit) ou Windows Server 2022 |
| **Processador** | 2 núcleos (x64) | 4 núcleos ou superior |
| **Memória RAM** | 4 GB | 8 GB ou superior |
| **Espaço em Disco** | 2 GB livres | 5 GB livres |
| **Rede** | Conexão TCP/IP local (loopback habilitado) | Conexão TCP/IP com resolução DNS |

---

## 2. Dependências por Módulo

### 2.1. Sincronizador Local (SINc.exe)
- **Tipo de Empacotamento:** **Self-Contained Single-File (x64)**.
- **Runtime .NET:** **NÃO É NECESSÁRIO INSTALAR**. Todas as bibliotecas do .NET 9.0 Windows Desktop Runtime já estão embutidas dentro do binário `SINc.exe`.
- **Bibliotecas Nativas:** O driver ADO.NET do Firebird (`FirebirdSql.Data.FirebirdClient`) e as chamadas nativas de proteção DPAPI do Windows já estão integrados.
- **Permissões:** Executar com permissão de usuário padrão ou Administrador (se a base Firebird exigir permissões elevadas de leitura em disco).

### 2.2. Backend API (Nexo.Api)
- **Tipo de Executável:** ASP.NET Core 9.0 Web API.
- **Porta Padrão:** `http://localhost:5000` (ou porta configurada em `ASPNETCORE_URLS`).
- **Banco Central:** Requer instância do PostgreSQL 14 ou superior acessível.

### 2.3. Frontend Web (SPA React)
- **Estrutura:** Pacote compilado estático HTML5 + CSS + JavaScript (`dist/`).
- **Navegadores Suportados:**
  - Google Chrome 100+
  - Microsoft Edge 100+
  - Mozilla Firefox 100+
- **Execução:** Pode ser servido via qualquer servidor HTTP estático (Nginx, IIS, Node.js `serve` / `http-server`, Python `http.server`, ou Vite preview).

### 2.4. Bancos de Dados Suportados
1. **Firebird Server (ERP Local do Cliente):**
   - Versões: 2.5, 3.0, 4.0 ou 5.0 (32 ou 64 bits).
   - Porta padrão: `3050`.
   - Inclui banco de exemplo: `BM.FDB`.
2. **PostgreSQL (Serviço de Nuvem / SaaS Central):**
   - Versões: 14, 15, 16 ou 17.
   - Porta padrão: `5433` (ambiente local incorporado) ou `5432` (PostgreSQL padrão).

---

## 3. Tabela de Portas de Rede

| Porta | Protocolo | Origem | Destino | Descrição |
| :---: | :---: | :---: | :---: | :--- |
| **5000** | HTTP | Frontend / SINc | Backend API | Comunicação REST da API Central |
| **5173** | HTTP | Navegador do Usuário | Frontend Web | Acesso ao Painel Web e Portal do Fornecedor |
| **5433 / 5432** | TCP | Backend API | PostgreSQL | Persistência dos dados da plataforma SaaS |
| **3050** | TCP | SINc.exe | Firebird Server | Leitura local do ERP do cliente |

