-- Migration NAO DESTRUTIVA: indice unico para Token em AcessosFornecedorServico
-- NAO executar em producao sem revisao. Nao apaga nem altera dados existentes.

-- 1. Detectar duplicatas antes de criar o indice. Se houver resultado, PARE e reporte.
SELECT "Token", COUNT(*) AS total
FROM "AcessosFornecedorServico"
GROUP BY "Token"
HAVING COUNT(*) > 1;

-- 2. Abortar se existirem duplicatas, sem remover nada.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "AcessosFornecedorServico"
        GROUP BY "Token"
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Tokens duplicados encontrados em AcessosFornecedorServico. Nenhuma alteracao foi feita.';
    END IF;
END $$;

-- 3. Criar indice unico de forma nao bloqueante.
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS "IX_AcessosFornecedorServico_Token"
ON "AcessosFornecedorServico" ("Token");