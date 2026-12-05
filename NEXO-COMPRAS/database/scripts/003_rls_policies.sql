-- 003_rls_policies.sql
-- Row Level Security (RLS) para isolamento multi-tenant.
-- NÃO DESTRUTIVO. Idempotente. Executar como nexo_migrator (owner).
-- A aplicação seta app.tenant_id / app.bypass_rls via TenantConnectionInterceptor.

BEGIN;

DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'Assinaturas','Faturas','Filiais','EstoquesFilial','SolicitacoesTransferencia','SolicitacaoTransferenciaItens',
    'ConfiguracoesTenant','Agentes','Sincronizacoes','SincronizacaoErros',
    'Produtos','Fornecedores','HistoricoPrecos','Cotacoes','CotacaoItens','CotacaoFornecedores',
    'AcessosFornecedor','RespostasCotacao','RespostaCotacaoItens','AnexosResposta',
    'PedidosCompra','PedidoCompraItens',
    'CotacoesServico','AtividadesServico','FornecedoresServico','AcessosFornecedorServico',
    'PropostasServico','PropostaServicoEtapas','AnexosServico','OrdensServico',
    'HistoricosComerciaisTenant','TransacoesPagamento','SolicitacoesAlteracaoPlano',
    'Usuarios','LogsAuditoria',
    'eventos_pagamento','chamados_suporte','mensagens_chamado_suporte','anexos_chamado_suporte',
    'importacoes_produto','importacao_produto_erros','notificacoes',
    -- snake_case legados (compatibilidade)
    'assinaturas','faturas','filiais','estoques_filial','solicitacoes_transferencia','solicitacao_transferencia_itens',
    'configuracoes_tenant','agentes','sincronizacoes','sincronizacao_erros',
    'produtos','fornecedores','historico_precos','cotacoes','cotacao_itens','cotacao_fornecedores',
    'acessos_fornecedor','respostas_cotacao','resposta_cotacao_itens','anexos_resposta',
    'pedidos_compra','pedido_compra_itens',
    'cotacoes_servico','atividades_servico','fornecedores_servico','acessos_fornecedor_servico',
    'propostas_servico','proposta_servico_etapas','anexos_servico','ordens_servico'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = t AND column_name = 'TenantId'
    ) THEN
      EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
      EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', t);
      EXECUTE format($p$
        CREATE POLICY tenant_isolation ON %I
        USING (
          current_setting('app.bypass_rls', true) = 'true'
          OR "TenantId"::text = NULLIF(current_setting('app.tenant_id', true), '')
        )
        WITH CHECK (
          current_setting('app.bypass_rls', true) = 'true'
          OR "TenantId"::text = NULLIF(current_setting('app.tenant_id', true), '')
        )
      $p$, t);
    END IF;
  END LOOP;
END $$;

COMMIT;
