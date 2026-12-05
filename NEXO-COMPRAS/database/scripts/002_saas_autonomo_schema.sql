-- 002_saas_autonomo_schema.sql
-- Migração incremental e NÃO DESTRUTIVA (SaaS Autônomo).
-- Não apaga tabelas nem dados históricos (SINc/agentes/sincronizações preservados).
-- Executar como nexo_migrator. Idempotente.

BEGIN;

-- =========================
-- Planos (configuráveis pelo Admin)
-- =========================
ALTER TABLE IF EXISTS "Planos" ADD COLUMN IF NOT EXISTS "MaxProdutos" integer NOT NULL DEFAULT 1000;
ALTER TABLE IF EXISTS "Planos" ADD COLUMN IF NOT EXISTS "PermiteOrdensServico" boolean NOT NULL DEFAULT TRUE;
ALTER TABLE IF EXISTS "Planos" ADD COLUMN IF NOT EXISTS "PermiteRelatoriosAvancados" boolean NOT NULL DEFAULT FALSE;
ALTER TABLE IF EXISTS "Planos" ADD COLUMN IF NOT EXISTS "PermiteAssistenteVirtual" boolean NOT NULL DEFAULT FALSE;
ALTER TABLE IF EXISTS "Planos" ADD COLUMN IF NOT EXISTS "VisivelLandingPage" boolean NOT NULL DEFAULT TRUE;
ALTER TABLE IF EXISTS "Planos" ADD COLUMN IF NOT EXISTS "DiasToleranciaInadimplencia" integer NOT NULL DEFAULT 3;

-- =========================
-- Faturas / Pagamentos Pix
-- =========================
ALTER TABLE IF EXISTS "Faturas" ADD COLUMN IF NOT EXISTS "DataExpiracaoPagamento" timestamp with time zone;
ALTER TABLE IF EXISTS "Faturas" ADD COLUMN IF NOT EXISTS "GatewayPaymentId" character varying(120) NOT NULL DEFAULT '';
ALTER TABLE IF EXISTS "Faturas" ADD COLUMN IF NOT EXISTS "TaxaGateway" numeric(12,2);
ALTER TABLE IF EXISTS "Faturas" ADD COLUMN IF NOT EXISTS "ValorLiquido" numeric(12,2);
ALTER TABLE IF EXISTS "Faturas" ADD COLUMN IF NOT EXISTS "ValorReembolso" numeric(12,2);
ALTER TABLE IF EXISTS "Faturas" ADD COLUMN IF NOT EXISTS "DataReembolso" timestamp with time zone;
CREATE INDEX IF NOT EXISTS "IX_Faturas_GatewayPaymentId" ON "Faturas" ("GatewayPaymentId");

ALTER TABLE IF EXISTS "TransacoesPagamento" ADD COLUMN IF NOT EXISTS "GatewayEventId" character varying(120) NOT NULL DEFAULT '';
ALTER TABLE IF EXISTS "TransacoesPagamento" ADD COLUMN IF NOT EXISTS "DataExpiracao" timestamp with time zone;
ALTER TABLE IF EXISTS "TransacoesPagamento" ADD COLUMN IF NOT EXISTS "TaxaGateway" numeric(12,2);
ALTER TABLE IF EXISTS "TransacoesPagamento" ADD COLUMN IF NOT EXISTS "ValorLiquido" numeric(12,2);
ALTER TABLE IF EXISTS "TransacoesPagamento" ADD COLUMN IF NOT EXISTS "ValorReembolso" numeric(12,2);
ALTER TABLE IF EXISTS "TransacoesPagamento" ADD COLUMN IF NOT EXISTS "DataReembolso" timestamp with time zone;
CREATE INDEX IF NOT EXISTS "IX_TransacoesPagamento_Gateway_GatewayEventId" ON "TransacoesPagamento" ("Gateway", "GatewayEventId");

-- =========================
-- EventoPagamento (idempotência de webhook)
-- =========================
CREATE TABLE IF NOT EXISTS eventos_pagamento (
    "Id" uuid NOT NULL PRIMARY KEY,
    "DataCriacao" timestamp with time zone NOT NULL,
    "DataAtualizacao" timestamp with time zone,
    "TenantId" uuid NOT NULL,
    "FaturaId" uuid,
    "TransacaoPagamentoId" uuid,
    "Gateway" character varying(40) NOT NULL DEFAULT '',
    "GatewayEventId" character varying(120) NOT NULL DEFAULT '',
    "TipoEvento" character varying(80) NOT NULL DEFAULT '',
    "StatusProcessamento" character varying(30) NOT NULL DEFAULT 'Recebido',
    "RecebidoEm" timestamp with time zone NOT NULL,
    "ProcessadoEm" timestamp with time zone,
    "PayloadJson" text NOT NULL DEFAULT '{}',
    "ErroProcessamento" character varying(1000) NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS "IX_eventos_pagamento_Gateway_GatewayEventId" ON eventos_pagamento ("Gateway", "GatewayEventId");
CREATE INDEX IF NOT EXISTS "IX_eventos_pagamento_TenantId_RecebidoEm" ON eventos_pagamento ("TenantId", "RecebidoEm");
CREATE INDEX IF NOT EXISTS "IX_eventos_pagamento_FaturaId" ON eventos_pagamento ("FaturaId");

-- =========================
-- Suporte por e-mail
-- =========================
CREATE TABLE IF NOT EXISTS chamados_suporte (
    "Id" uuid NOT NULL PRIMARY KEY,
    "DataCriacao" timestamp with time zone NOT NULL,
    "DataAtualizacao" timestamp with time zone,
    "TenantId" uuid NOT NULL,
    "UsuarioId" uuid,
    "Protocolo" character varying(20) NOT NULL DEFAULT '',
    "Assunto" character varying(200) NOT NULL DEFAULT '',
    "Categoria" character varying(80) NOT NULL DEFAULT '',
    "Descricao" text NOT NULL DEFAULT '',
    "Status" character varying(30) NOT NULL DEFAULT 'Aberto',
    "Prioridade" character varying(20) NOT NULL DEFAULT 'Normal',
    "EmpresaNome" character varying(200) NOT NULL DEFAULT '',
    "EmpresaCnpj" character varying(20) NOT NULL DEFAULT '',
    "UsuarioNome" character varying(150) NOT NULL DEFAULT '',
    "UsuarioEmail" character varying(150) NOT NULL DEFAULT '',
    "PaginaOrigem" character varying(300) NOT NULL DEFAULT '',
    "VersaoApp" character varying(40) NOT NULL DEFAULT '',
    "ObservacoesInternas" text NOT NULL DEFAULT '',
    "UltimaRespostaEm" timestamp with time zone,
    "EncerradoEm" timestamp with time zone
);
CREATE UNIQUE INDEX IF NOT EXISTS "IX_chamados_suporte_Protocolo" ON chamados_suporte ("Protocolo");
CREATE INDEX IF NOT EXISTS "IX_chamados_suporte_TenantId_DataCriacao" ON chamados_suporte ("TenantId", "DataCriacao");
CREATE INDEX IF NOT EXISTS "IX_chamados_suporte_TenantId_Status" ON chamados_suporte ("TenantId", "Status");

CREATE TABLE IF NOT EXISTS mensagens_chamado_suporte (
    "Id" uuid NOT NULL PRIMARY KEY,
    "DataCriacao" timestamp with time zone NOT NULL,
    "DataAtualizacao" timestamp with time zone,
    "TenantId" uuid NOT NULL,
    "ChamadoSuporteId" uuid NOT NULL,
    "UsuarioId" uuid,
    "AutorNome" character varying(150) NOT NULL DEFAULT '',
    "AutorEmail" character varying(150) NOT NULL DEFAULT '',
    "TipoAutor" character varying(20) NOT NULL DEFAULT 'Cliente',
    "Mensagem" text NOT NULL DEFAULT '',
    "Interna" boolean NOT NULL DEFAULT FALSE,
    "Canal" character varying(20) NOT NULL DEFAULT 'Sistema',
    "MetadataJson" text NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS "IX_mensagens_chamado_suporte_TenantId_Chamado_DataCriacao" ON mensagens_chamado_suporte ("TenantId", "ChamadoSuporteId", "DataCriacao");

CREATE TABLE IF NOT EXISTS anexos_chamado_suporte (
    "Id" uuid NOT NULL PRIMARY KEY,
    "DataCriacao" timestamp with time zone NOT NULL,
    "DataAtualizacao" timestamp with time zone,
    "TenantId" uuid NOT NULL,
    "ChamadoSuporteId" uuid NOT NULL,
    "MensagemChamadoSuporteId" uuid,
    "NomeArquivo" character varying(255) NOT NULL DEFAULT '',
    "ContentType" character varying(120) NOT NULL DEFAULT '',
    "Tamanho" bigint NOT NULL DEFAULT 0,
    "CaminhoStorage" character varying(500) NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS "IX_anexos_chamado_suporte_TenantId_Chamado" ON anexos_chamado_suporte ("TenantId", "ChamadoSuporteId");

-- =========================
-- Importação de produtos
-- =========================
CREATE TABLE IF NOT EXISTS importacoes_produto (
    "Id" uuid NOT NULL PRIMARY KEY,
    "DataCriacao" timestamp with time zone NOT NULL,
    "DataAtualizacao" timestamp with time zone,
    "TenantId" uuid NOT NULL,
    "UsuarioId" uuid,
    "NomeArquivo" character varying(255) NOT NULL DEFAULT '',
    "TipoArquivo" character varying(20) NOT NULL DEFAULT '',
    "Status" character varying(40) NOT NULL DEFAULT 'Pendente',
    "TotalLinhas" integer NOT NULL DEFAULT 0,
    "LinhasProcessadas" integer NOT NULL DEFAULT 0,
    "LinhasComSucesso" integer NOT NULL DEFAULT 0,
    "LinhasComErro" integer NOT NULL DEFAULT 0,
    "IniciadaEm" timestamp with time zone,
    "ConcluidaEm" timestamp with time zone,
    "Mensagem" character varying(1000) NOT NULL DEFAULT '',
    "ResumoJson" text NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS "IX_importacoes_produto_TenantId_DataCriacao" ON importacoes_produto ("TenantId", "DataCriacao");

CREATE TABLE IF NOT EXISTS importacao_produto_erros (
    "Id" uuid NOT NULL PRIMARY KEY,
    "DataCriacao" timestamp with time zone NOT NULL,
    "DataAtualizacao" timestamp with time zone,
    "TenantId" uuid NOT NULL,
    "ImportacaoProdutoId" uuid NOT NULL,
    "NumeroLinha" integer NOT NULL DEFAULT 0,
    "Coluna" character varying(120) NOT NULL DEFAULT '',
    "Valor" character varying(500) NOT NULL DEFAULT '',
    "Mensagem" character varying(1000) NOT NULL DEFAULT '',
    "DadosLinhaJson" text NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS "IX_importacao_produto_erros_TenantId_Importacao" ON importacao_produto_erros ("TenantId", "ImportacaoProdutoId");

-- =========================
-- Notificações
-- =========================
CREATE TABLE IF NOT EXISTS notificacoes (
    "Id" uuid NOT NULL PRIMARY KEY,
    "DataCriacao" timestamp with time zone NOT NULL,
    "DataAtualizacao" timestamp with time zone,
    "TenantId" uuid NOT NULL,
    "UsuarioId" uuid,
    "Tipo" character varying(60) NOT NULL DEFAULT '',
    "Titulo" character varying(200) NOT NULL DEFAULT '',
    "Mensagem" character varying(2000) NOT NULL DEFAULT '',
    "Link" character varying(500) NOT NULL DEFAULT '',
    "Lida" boolean NOT NULL DEFAULT FALSE,
    "LidaEm" timestamp with time zone,
    "ReferenciaTipo" character varying(60) NOT NULL DEFAULT '',
    "ReferenciaId" character varying(80) NOT NULL DEFAULT '',
    "MetadataJson" text NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS "IX_notificacoes_TenantId_Usuario_Lida_DataCriacao" ON notificacoes ("TenantId", "UsuarioId", "Lida", "DataCriacao");

-- =========================
-- FKs faltantes (NOT VALID para não bloquear dados legados/orfãos existentes)
-- =========================
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_eventos_pagamento_Tenants_TenantId') THEN
        ALTER TABLE eventos_pagamento ADD CONSTRAINT "FK_eventos_pagamento_Tenants_TenantId" FOREIGN KEY ("TenantId") REFERENCES "Tenants"("Id") ON DELETE CASCADE NOT VALID;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_eventos_pagamento_Faturas_FaturaId') THEN
        ALTER TABLE eventos_pagamento ADD CONSTRAINT "FK_eventos_pagamento_Faturas_FaturaId" FOREIGN KEY ("FaturaId") REFERENCES "Faturas"("Id") ON DELETE SET NULL NOT VALID;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_eventos_pagamento_Transacoes_TransacaoPagamentoId') THEN
        ALTER TABLE eventos_pagamento ADD CONSTRAINT "FK_eventos_pagamento_Transacoes_TransacaoPagamentoId" FOREIGN KEY ("TransacaoPagamentoId") REFERENCES "TransacoesPagamento"("Id") ON DELETE SET NULL NOT VALID;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_chamados_suporte_Tenants_TenantId') THEN
        ALTER TABLE chamados_suporte ADD CONSTRAINT "FK_chamados_suporte_Tenants_TenantId" FOREIGN KEY ("TenantId") REFERENCES "Tenants"("Id") ON DELETE CASCADE NOT VALID;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_chamados_suporte_Usuarios_UsuarioId') THEN
        ALTER TABLE chamados_suporte ADD CONSTRAINT "FK_chamados_suporte_Usuarios_UsuarioId" FOREIGN KEY ("UsuarioId") REFERENCES "Usuarios"("Id") ON DELETE SET NULL NOT VALID;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_mensagens_chamado_suporte_Chamado') THEN
        ALTER TABLE mensagens_chamado_suporte ADD CONSTRAINT "FK_mensagens_chamado_suporte_Chamado" FOREIGN KEY ("ChamadoSuporteId") REFERENCES chamados_suporte("Id") ON DELETE CASCADE NOT VALID;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_anexos_chamado_suporte_Chamado') THEN
        ALTER TABLE anexos_chamado_suporte ADD CONSTRAINT "FK_anexos_chamado_suporte_Chamado" FOREIGN KEY ("ChamadoSuporteId") REFERENCES chamados_suporte("Id") ON DELETE CASCADE NOT VALID;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_anexos_chamado_suporte_Mensagem') THEN
        ALTER TABLE anexos_chamado_suporte ADD CONSTRAINT "FK_anexos_chamado_suporte_Mensagem" FOREIGN KEY ("MensagemChamadoSuporteId") REFERENCES mensagens_chamado_suporte("Id") ON DELETE SET NULL NOT VALID;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_importacoes_produto_Tenants_TenantId') THEN
        ALTER TABLE importacoes_produto ADD CONSTRAINT "FK_importacoes_produto_Tenants_TenantId" FOREIGN KEY ("TenantId") REFERENCES "Tenants"("Id") ON DELETE CASCADE NOT VALID;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_importacao_produto_erros_Importacao') THEN
        ALTER TABLE importacao_produto_erros ADD CONSTRAINT "FK_importacao_produto_erros_Importacao" FOREIGN KEY ("ImportacaoProdutoId") REFERENCES importacoes_produto("Id") ON DELETE CASCADE NOT VALID;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_notificacoes_Tenants_TenantId') THEN
        ALTER TABLE notificacoes ADD CONSTRAINT "FK_notificacoes_Tenants_TenantId" FOREIGN KEY ("TenantId") REFERENCES "Tenants"("Id") ON DELETE CASCADE NOT VALID;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_notificacoes_Usuarios_UsuarioId') THEN
        ALTER TABLE notificacoes ADD CONSTRAINT "FK_notificacoes_Usuarios_UsuarioId" FOREIGN KEY ("UsuarioId") REFERENCES "Usuarios"("Id") ON DELETE CASCADE NOT VALID;
    END IF;
END $$;

-- FKs faltantes em tabelas existentes (NOT VALID; validar em janela controlada após limpeza de órfãos)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_CotacaoItens_Produtos_ProdutoId') THEN
        ALTER TABLE "CotacaoItens" ADD CONSTRAINT "FK_CotacaoItens_Produtos_ProdutoId" FOREIGN KEY ("ProdutoId") REFERENCES "Produtos"("Id") ON DELETE RESTRICT NOT VALID;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_RespostaCotacaoItens_CotacaoItens_CotacaoItemId') THEN
        ALTER TABLE "RespostaCotacaoItens" ADD CONSTRAINT "FK_RespostaCotacaoItens_CotacaoItens_CotacaoItemId" FOREIGN KEY ("CotacaoItemId") REFERENCES "CotacaoItens"("Id") ON DELETE CASCADE NOT VALID;
    END IF;
END $$;

-- Índices compostos por TenantId (faltantes, aditivos)
CREATE INDEX IF NOT EXISTS "IX_CotacaoItens_TenantId_CotacaoId" ON "CotacaoItens" ("TenantId", "CotacaoId");
CREATE INDEX IF NOT EXISTS "IX_CotacaoFornecedores_TenantId_CotacaoId" ON "CotacaoFornecedores" ("TenantId", "CotacaoId");
CREATE INDEX IF NOT EXISTS "IX_RespostasCotacao_TenantId" ON "RespostasCotacao" ("TenantId");
CREATE INDEX IF NOT EXISTS "IX_RespostaCotacaoItens_TenantId_RespostaCotacaoId" ON "RespostaCotacaoItens" ("TenantId", "RespostaCotacaoId");
CREATE INDEX IF NOT EXISTS "IX_AnexosResposta_TenantId_RespostaCotacaoId" ON "AnexosResposta" ("TenantId", "RespostaCotacaoId");
CREATE INDEX IF NOT EXISTS "IX_PedidoCompraItens_TenantId_PedidoCompraId" ON "PedidoCompraItens" ("TenantId", "PedidoCompraId");
CREATE INDEX IF NOT EXISTS "IX_TransacoesPagamento_TenantId_Status_DataCriacao" ON "TransacoesPagamento" ("TenantId", "Status", "DataCriacao");

COMMIT;
