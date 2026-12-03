-- Upgrades V2: additive schema changes for product prices and public leads.
-- Review and back up the target database before running. This script is not
-- executed automatically and does not modify production data.
BEGIN;

ALTER TABLE IF EXISTS public."Produtos"
    ADD COLUMN IF NOT EXISTS "PrecoAnterior" numeric(18,2) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public."LeadsComerciais" (
    "Id" uuid NOT NULL,
    "Nome" character varying(150) NOT NULL,
    "Empresa" character varying(200) NOT NULL,
    "WhatsApp" character varying(20) NOT NULL,
    "Segmento" character varying(100) NOT NULL,
    "Cidade" character varying(120) NOT NULL,
    "Dificuldade" character varying(180) NOT NULL,
    "QuantidadeProdutos" integer NULL,
    "ConsentimentoLgpd" boolean NOT NULL,
    "Origem" character varying(50) NOT NULL DEFAULT 'landing',
    "CriadoEmUtc" timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT "PK_LeadsComerciais" PRIMARY KEY ("Id")
);

CREATE INDEX IF NOT EXISTS "IX_LeadsComerciais_CriadoEmUtc"
    ON public."LeadsComerciais" ("CriadoEmUtc");
CREATE INDEX IF NOT EXISTS "IX_LeadsComerciais_WhatsApp"
    ON public."LeadsComerciais" ("WhatsApp");

COMMIT;
