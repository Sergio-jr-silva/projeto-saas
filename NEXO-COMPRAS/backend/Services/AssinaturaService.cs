using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Data;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Nexo.Api.Data;
using Nexo.Api.DTOs;
using Nexo.Api.Models;
using Nexo.Api.MultiTenancy;
using Nexo.Api.Security;

namespace Nexo.Api.Services;

public interface IAssinaturaService
{
    Task<AssinaturaDetalheDto> ObterAssinaturaAtualAsync(Guid tenantId);
    Task<FaturaDto> RealizarCheckoutAsync(Guid tenantId, CheckoutAssinaturaRequest req);
    Task<bool> CancelarAssinaturaAsync(Guid tenantId, string motivo);
    Task<FaturaDto> ReativarAssinaturaAsync(Guid tenantId);
    Task<List<FaturaDto>> ListarFaturasAsync(Guid tenantId);
    Task<bool> ProcessarWebhookAsync(WebhookPagamentoPayload payload);
    Task<(bool Permitido, string Mensagem)> ValidarLimiteAsync(Guid tenantId, string tipoRecurso, int quantidadeSolicitada = 1);
    Task<SolicitacaoAlteracaoPlano> SolicitarAlteracaoPlanoAsync(Guid tenantId, Guid? usuarioId, string usuarioNome, SolicitarAlteracaoPlanoRequest req);
    Task<List<SolicitacaoAlteracaoPlano>> ListarSolicitacoesTenantAsync(Guid tenantId);
    Task<List<HistoricoComercialDto>> ListarHistoricoComercialTenantAsync(Guid tenantId);
}

public class AssinaturaService(
    NexoDbContext db,
    IPrecificacaoService precificacaoService,
    IPaymentGateway? paymentGateway = null,
    IEmailService? emailService = null,
    ITenantContext? tenantContext = null,
    ILogger<AssinaturaService>? logger = null) : IAssinaturaService
{
    public async Task<AssinaturaDetalheDto> ObterAssinaturaAtualAsync(Guid tenantId)
    {
        var tenant = await db.Tenants.Include(t => t.Plano).FirstOrDefaultAsync(t => t.Id == tenantId);
        if (tenant == null) throw new InvalidOperationException("Empresa não encontrada.");

        var precificacao = await precificacaoService.ObterPrecificacaoTenantAsync(tenantId);

        var assinatura = await db.Assinaturas.Include(a => a.Plano)
            .OrderByDescending(a => a.DataCriacao)
            .FirstOrDefaultAsync(a => a.TenantId == tenantId);

        var plano = assinatura?.Plano ?? tenant.Plano ?? await db.Planos.OrderBy(p => p.Mensalidade).FirstAsync();

        var mensalidadeVigente = plano.Mensalidade > 0m ? plano.Mensalidade : precificacao.MensalidadeFinal;

        // Se o tenant ainda não tiver assinatura formal, provisiona a assinatura inicial vinculada à mensalidade dinâmica
        if (assinatura == null)
        {
            var diasTeste = plano.DiasTeste > 0 ? plano.DiasTeste : 14;
            assinatura = new Assinatura
            {
                TenantId = tenantId,
                PlanoId = plano.Id,
                Status = "trialing",
                Ciclo = "Mensal",
                Valor = mensalidadeVigente,
                DataInicio = tenant.DataCriacao,
                DataFim = tenant.DataCriacao.AddDays(diasTeste),
                DataRenovacao = tenant.ProximoVencimento ?? tenant.DataCriacao.AddDays(diasTeste),
                TrialStartedAt = tenant.DataCriacao,
                TrialEndsAt = tenant.DataCriacao.AddDays(diasTeste),
                FormaPagamento = "Pix"
            };
            db.Assinaturas.Add(assinatura);
            await db.SaveChangesAsync();
        }

        var now = DateTime.UtcNow;
        if (string.Equals(assinatura.Status, "Teste", StringComparison.OrdinalIgnoreCase))
            assinatura.Status = "trialing";
        if (assinatura.TrialStartedAt == null && string.Equals(assinatura.Status, "trialing", StringComparison.OrdinalIgnoreCase))
            assinatura.TrialStartedAt = assinatura.DataInicio;
        if (assinatura.TrialEndsAt == null && string.Equals(assinatura.Status, "trialing", StringComparison.OrdinalIgnoreCase))
            assinatura.TrialEndsAt = assinatura.DataFim ?? assinatura.DataInicio.AddDays(plano.DiasTeste > 0 ? plano.DiasTeste : 7);
        if (string.Equals(assinatura.Status, "trialing", StringComparison.OrdinalIgnoreCase)
            && assinatura.TrialEndsAt.HasValue && now >= assinatura.TrialEndsAt.Value)
        {
            assinatura.Status = "trial_expired";
            tenant.Status = "Ativo";
            tenant.SituacaoFinanceira = "Inadimplente";
        }

        if (db.ChangeTracker.HasChanges())
            await db.SaveChangesAsync();

        var trialEnd = assinatura.TrialEndsAt;
        var diasRestantes = string.Equals(assinatura.Status, "trialing", StringComparison.OrdinalIgnoreCase) && trialEnd.HasValue
            ? Math.Max(0, (int)Math.Ceiling((trialEnd.Value - now).TotalDays))
            : 0;
        var avisoFimTeste = string.Equals(assinatura.Status, "trialing", StringComparison.OrdinalIgnoreCase) && diasRestantes <= 3;

        var maxUsuarios = tenant.MaxUsuariosContratado > 0 ? tenant.MaxUsuariosContratado : plano.MaxUsuarios;
        var maxFiliais = tenant.MaxFiliaisContratado > 0 ? tenant.MaxFiliaisContratado : plano.MaxFiliais;
        var maxProdutos = ResolverMaxProdutos(tenant, plano);
        var maxSinc = tenant.MaxSincronizadoresContratado > 0 ? tenant.MaxSincronizadoresContratado : 3;

        var limitesDto = new LimitesUsoDto(
            UsuariosUsados: precificacao.UsuariosAtivos,
            MaxUsuarios: maxUsuarios,
            FiliaisUsadas: precificacao.FiliaisAtivas,
            MaxFiliais: maxFiliais,
            CotacoesMesUsadas: precificacao.CotacoesNoMes,
            MaxCotacoesMes: plano.MaxCotacoesMes,
            ProdutosUsados: precificacao.ProdutosCadastrados,
            MaxProdutos: maxProdutos,
            SincronizadoresUsados: precificacao.SincronizadoresAtivos,
            MaxSincronizadores: maxSinc
        );

        return new AssinaturaDetalheDto(
            Id: assinatura.Id,
            PlanoId: plano.Id,
            PlanoNome: plano.Nome,
            Status: assinatura.Status,
            Ciclo: assinatura.Ciclo,
            Valor: mensalidadeVigente,
            DataInicio: assinatura.DataInicio,
            DataFim: assinatura.DataFim,
            DataRenovacao: tenant.ProximoVencimento ?? assinatura.DataRenovacao,
            FormaPagamento: assinatura.FormaPagamento,
            DiasRestantesTeste: diasRestantes,
            Limites: limitesDto,
            Slug: tenant.Slug,
            FaixaComercial: precificacao.FaixaComercial,
            ModuloContratado: precificacao.ModuloContratado,
            ModuloDescricao: precificacao.ModuloDescricao,
            VolumeUtilizacao: precificacao.VolumeUtilizacao,
            MensalidadeCalculada: precificacao.MensalidadeCalculada,
            DescontoComercial: precificacao.Desconto,
            AjusteManual: precificacao.AjusteManual,
            MensalidadeFinal: mensalidadeVigente,
            SituacaoFinanceira: precificacao.SituacaoFinanceira,
            ProximoVencimento: precificacao.ProximoVencimento,
            DetalhePrecificacao: precificacao.DetalheCalculo,
            TrialStartedAt: assinatura.TrialStartedAt,
            TrialEndsAt: assinatura.TrialEndsAt,
            CurrentPeriodStart: assinatura.CurrentPeriodStart,
            CurrentPeriodEnd: assinatura.CurrentPeriodEnd,
            DiasRestantes: diasRestantes,
            AvisoFimTeste: avisoFimTeste
        );
    }

    public async Task<FaturaDto> RealizarCheckoutAsync(Guid tenantId, CheckoutAssinaturaRequest req)
    {
        if (!string.Equals(req.FormaPagamento, "Pix", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("No momento, o checkout aceita somente pagamento via Pix.");

        var tenant = await db.Tenants.FirstOrDefaultAsync(t => t.Id == tenantId)
            ?? throw new InvalidOperationException("Empresa não encontrada.");
        if (!CnpjValidator.IsValid(tenant.Cnpj))
            throw new InvalidOperationException("O CNPJ cadastrado precisa ser validado antes de criar a cobrança.");

        var plano = await db.Planos.FirstOrDefaultAsync(p => p.Id == req.PlanoId && p.Ativo)
                    ?? throw new ArgumentException("Plano comercial não encontrado ou inativo.");

        var ciclo = req.Ciclo?.Equals("Anual", StringComparison.OrdinalIgnoreCase) == true ? "Anual" : "Mensal";
        var valor = ciclo == "Anual"
            ? plano.PrecoAnual > 0m ? plano.PrecoAnual : Math.Round(plano.Mensalidade * 12m, 2)
            : plano.Mensalidade;

        var assinatura = await db.Assinaturas
            .OrderByDescending(a => a.DataCriacao)
            .FirstOrDefaultAsync(a => a.TenantId == tenantId);

        var agora = DateTime.UtcNow;
        if (assinatura == null)
        {
            assinatura = new Assinatura
            {
                TenantId = tenantId,
                PlanoId = tenant.PlanoId ?? plano.Id,
                Status = "pending_payment",
                Ciclo = ciclo,
                Valor = valor,
                DataInicio = agora,
                FormaPagamento = "Pix",
                Gateway = "Asaas"
            };
            db.Assinaturas.Add(assinatura);
        }
        else
        {
            assinatura.Ciclo = ciclo;
            assinatura.Valor = valor;
            assinatura.FormaPagamento = "Pix";
            var statusAtual = assinatura.Status.Trim().ToLowerInvariant();
            var trialAtivo = statusAtual is "trialing" or "teste"
                && assinatura.TrialEndsAt.HasValue
                && assinatura.TrialEndsAt.Value > agora;
            if (!trialAtivo && statusAtual is not ("active" or "ativa"))
                assinatura.Status = "pending_payment";
        }

        var fatura = await db.Faturas.FirstOrDefaultAsync(f =>
            f.TenantId == tenantId && f.AssinaturaId == assinatura.Id && f.PlanoContratadoId == plano.Id
            && f.Descricao == $"Assinatura Nexo Compras ({ciclo})"
            && f.Status == "Pendente" && f.DataVencimento > agora);
        if (fatura == null)
        {
            fatura = new Fatura
            {
                TenantId = tenantId,
                AssinaturaId = assinatura.Id,
                PlanoContratadoId = plano.Id,
                Numero = $"FAT-{agora:yyyyMMdd}-{Guid.NewGuid():N}"[..21],
                Descricao = $"Assinatura Nexo Compras ({ciclo})",
                Valor = valor,
                Status = "Pendente",
                DataEmissao = agora,
                DataVencimento = agora.AddDays(1),
                DataExpiracaoPagamento = agora.AddDays(1),
                MetodoPagamento = "Pix"
            };
            db.Faturas.Add(fatura);
            db.TransacoesPagamento.Add(new TransacaoPagamento
            {
                TenantId = tenantId,
                FaturaId = fatura.Id,
                AssinaturaId = assinatura.Id,
                Gateway = "Asaas",
                Evento = "fatura.criada",
                Valor = valor,
                Status = "Pendente",
                MetodoPagamento = "Pix",
                PayloadJson = JsonSerializer.Serialize(new { fatura.Numero, plano.Id, ciclo, valor })
            });
        }

        await db.SaveChangesAsync();
        if (!string.IsNullOrWhiteSpace(fatura.GatewayPaymentId))
            return ToFaturaDto(fatura, planoNome: plano.Nome, empresaNome: tenant.NomeFantasia);

        try
        {
            if (paymentGateway == null) throw new InvalidOperationException("Gateway Pix não configurado.");
            var charge = await paymentGateway.CreatePixChargeAsync(new PixChargeRequest(
                string.IsNullOrWhiteSpace(tenant.NomeFantasia) ? tenant.RazaoSocial : tenant.NomeFantasia,
                tenant.Email,
                tenant.Cnpj,
                tenant.Telefone,
                fatura.Valor,
                fatura.Descricao,
                $"fatura:{fatura.Id:D}",
                DateTime.UtcNow.Date.AddDays(1),
                tenant.AsaasCustomerId));
            fatura.GatewayPaymentId = charge.PaymentId;
            fatura.GatewayTransacaoId = charge.PaymentId;
            fatura.PixQrCode = charge.EncodedQrCode;
            fatura.PixCopiaECola = charge.CopyAndPaste;
            fatura.UrlBoleto = charge.InvoiceUrl ?? "";
            fatura.DataExpiracaoPagamento = charge.ExpiresAt;
            tenant.AsaasCustomerId = charge.CustomerId;
            var transaction = await db.TransacoesPagamento.FirstAsync(t => t.FaturaId == fatura.Id && t.Evento == "fatura.criada");
            transaction.GatewayTransacaoId = charge.PaymentId;
            transaction.PayloadJson = JsonSerializer.Serialize(new { charge.Gateway, charge.PaymentId, charge.Status });
            await db.SaveChangesAsync();
            return ToFaturaDto(fatura, planoNome: plano.Nome, empresaNome: tenant.NomeFantasia);
        }
        catch (Exception ex) when (ex is InvalidOperationException or HttpRequestException or TaskCanceledException)
        {
            logger?.LogError(ex, "Não foi possível gerar a cobrança Pix da fatura {FaturaId}.", fatura.Id);
            var motivo = ex is InvalidOperationException && !string.IsNullOrWhiteSpace(ex.Message)
                ? ex.Message.TrimEnd('.')
                : "falha de comunicação com o provedor";
            return ToFaturaDto(
                fatura,
                $"A fatura foi registrada, mas o gateway não gerou o Pix ({motivo}). Verifique a configuração e tente novamente.",
                plano.Nome,
                tenant.NomeFantasia);
        }
    }

    public async Task<bool> CancelarAssinaturaAsync(Guid tenantId, string motivo)
    {
        var assinatura = await db.Assinaturas
            .OrderByDescending(a => a.DataCriacao)
            .FirstOrDefaultAsync(a => a.TenantId == tenantId);

        if (assinatura == null) return false;

        assinatura.Status = "canceled";
        assinatura.DataCancelamento = DateTime.UtcNow;
        assinatura.MotivoCancelamento = string.IsNullOrWhiteSpace(motivo) ? "Cancelado pelo cliente no painel." : motivo.Trim();

        await db.SaveChangesAsync();
        return true;
    }

    public async Task<FaturaDto> ReativarAssinaturaAsync(Guid tenantId)
    {
        var assinatura = await db.Assinaturas
            .OrderByDescending(a => a.DataCriacao)
            .FirstOrDefaultAsync(a => a.TenantId == tenantId);

        var status = assinatura?.Status?.Trim().ToLowerInvariant();
        if (status is "active" or "ativa" or "trialing" or "teste")
            throw new InvalidOperationException("A assinatura já está ativa ou em período de teste.");

        var tenant = await db.Tenants.FirstOrDefaultAsync(t => t.Id == tenantId)
            ?? throw new InvalidOperationException("Empresa não encontrada.");
        var planoId = assinatura?.PlanoId ?? tenant.PlanoId
            ?? throw new InvalidOperationException("Não há plano associado para gerar a cobrança de renovação.");

        return await RealizarCheckoutAsync(tenantId, new CheckoutAssinaturaRequest(
            planoId,
            assinatura?.Ciclo ?? "Mensal",
            "Pix"));
    }

    public async Task<List<FaturaDto>> ListarFaturasAsync(Guid tenantId)
    {
        var faturas = await db.Faturas
            .Where(f => f.TenantId == tenantId)
            .OrderByDescending(f => f.DataEmissao)
            .ToListAsync();

        return faturas.Select(f => ToFaturaDto(f)).ToList();
    }

    public async Task<bool> ProcessarWebhookAsync(WebhookPagamentoPayload payload)
    {
        if (string.IsNullOrWhiteSpace(payload.EventId) || string.IsNullOrWhiteSpace(payload.TransacaoId) || paymentGateway == null)
            return false;

        using var systemScope = tenantContext?.SystemScope();
        if (await db.EventosPagamento.IgnoreQueryFilters()
                .AnyAsync(x => x.Gateway == "Asaas" && x.GatewayEventId == payload.EventId))
            return true;

        var verifiedPayment = await paymentGateway.GetPaymentAsync(payload.TransacaoId);
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted);
        var existingEvent = await db.EventosPagamento.IgnoreQueryFilters()
            .AnyAsync(x => x.Gateway == "Asaas" && x.GatewayEventId == payload.EventId);
        if (existingEvent) return true;

        var now = DateTime.UtcNow;
        async Task<bool> RejectWebhookAsync(string reason, Guid? tenantId = null, Guid? faturaId = null)
        {
            db.EventosPagamento.Add(new EventoPagamento
            {
                TenantId = tenantId,
                FaturaId = faturaId,
                Gateway = "Asaas",
                GatewayEventId = payload.EventId,
                TipoEvento = payload.Evento,
                StatusProcessamento = "Erro",
                RecebidoEm = now,
                ProcessadoEm = now,
                PayloadJson = JsonSerializer.Serialize(payload),
                ErroProcessamento = reason
            });
            await db.SaveChangesAsync();
            await tx.CommitAsync();
            logger?.LogWarning("Webhook Asaas rejeitado: {Reason}.", reason);
            return false;
        }

        if (string.IsNullOrWhiteSpace(verifiedPayment.PaymentId)
            || string.IsNullOrWhiteSpace(verifiedPayment.CustomerId)
            || !string.Equals(verifiedPayment.BillingType, "PIX", StringComparison.OrdinalIgnoreCase)
            || (payload.Valor > 0 && Math.Abs(payload.Valor - verifiedPayment.Value) > 0.01m)
            || (!string.IsNullOrWhiteSpace(payload.ExternalReference)
                && !string.Equals(payload.ExternalReference, verifiedPayment.ExternalReference, StringComparison.Ordinal)))
            return await RejectWebhookAsync("Dados da cobrança retornados pelo provedor não conferem com o webhook.");

        var faturaId = TryParseReference(verifiedPayment.ExternalReference, "fatura:");
        var cadastroId = TryParseReference(verifiedPayment.ExternalReference, "cadastro:");
        Fatura? fatura = null;
        CadastroPendente? cadastro = null;
        Tenant? tenant = null;
        var newlyProvisioned = false;

        if (faturaId.HasValue)
            fatura = await db.Faturas.IgnoreQueryFilters().FirstOrDefaultAsync(f => f.Id == faturaId.Value);
        if (fatura == null)
            fatura = await db.Faturas.IgnoreQueryFilters().FirstOrDefaultAsync(f => f.GatewayPaymentId == verifiedPayment.PaymentId);
        if (fatura != null)
        {
            var expectedReference = $"fatura:{fatura.Id:D}";
            var referenceMatches = string.Equals(
                verifiedPayment.ExternalReference,
                expectedReference,
                StringComparison.Ordinal);
            if (!referenceMatches && fatura.GatewayPaymentId == verifiedPayment.PaymentId)
            {
                var signupId = await db.CadastrosPendentes.IgnoreQueryFilters()
                    .Where(c => c.GatewayPaymentId == verifiedPayment.PaymentId
                        && c.TenantProvisionadoId == fatura.TenantId)
                    .Select(c => c.Id)
                    .FirstOrDefaultAsync();
                referenceMatches = signupId != Guid.Empty
                    && string.Equals(verifiedPayment.ExternalReference, $"cadastro:{signupId:D}", StringComparison.Ordinal);
            }
            if (fatura.GatewayPaymentId != verifiedPayment.PaymentId || fatura.TenantId == Guid.Empty
                || !referenceMatches
                || Math.Abs(fatura.Valor - verifiedPayment.Value) > 0.01m)
            {
                db.EventosPagamento.Add(new EventoPagamento
                {
                    TenantId = fatura.TenantId == Guid.Empty ? null : fatura.TenantId,
                    FaturaId = fatura.Id,
                    Gateway = "Asaas",
                    GatewayEventId = payload.EventId,
                    TipoEvento = payload.Evento,
                    StatusProcessamento = "Erro",
                    RecebidoEm = now,
                    ProcessadoEm = now,
                    PayloadJson = JsonSerializer.Serialize(payload),
                    ErroProcessamento = "Valor ou identificação da cobrança diverge da fatura esperada."
                });
                await db.SaveChangesAsync();
                await tx.CommitAsync();
                return false;
            }
            tenant = await db.Tenants.IgnoreQueryFilters().FirstOrDefaultAsync(t => t.Id == fatura.TenantId);
            if (tenant == null
                || (!string.IsNullOrWhiteSpace(tenant.AsaasCustomerId)
                    && !string.Equals(tenant.AsaasCustomerId, verifiedPayment.CustomerId, StringComparison.Ordinal)))
            {
                return await RejectWebhookAsync("Cliente da cobrança não corresponde ao tenant da fatura.", tenant?.Id, fatura.Id);
            }
        }
        else if (cadastroId.HasValue)
        {
            cadastro = await db.CadastrosPendentes.FirstOrDefaultAsync(x => x.Id == cadastroId.Value);
            if (cadastro == null || cadastro.GatewayPaymentId != verifiedPayment.PaymentId
                || !string.Equals(verifiedPayment.ExternalReference, $"cadastro:{cadastro.Id:D}", StringComparison.Ordinal)
                || (!string.IsNullOrWhiteSpace(cadastro.GatewayCustomerId)
                    && !string.Equals(cadastro.GatewayCustomerId, verifiedPayment.CustomerId, StringComparison.Ordinal)))
                return await RejectWebhookAsync("Cadastro, cliente ou cobrança não correspondem.");
            if (cadastro.TenantProvisionadoId.HasValue)
            {
                fatura = await db.Faturas.IgnoreQueryFilters()
                    .FirstOrDefaultAsync(x => x.GatewayPaymentId == verifiedPayment.PaymentId);
                if (fatura == null)
                    return await RejectWebhookAsync("Pagamento provisionado sem fatura associada.", tenantId: cadastro.TenantProvisionadoId);
                tenant = await db.Tenants.IgnoreQueryFilters().FirstOrDefaultAsync(t => t.Id == fatura.TenantId);
                if (tenant == null)
                    return await RejectWebhookAsync("Tenant provisionado não foi encontrado.", fatura.TenantId, fatura.Id);
                cadastro = null;
            }
        }
        else
        {
            return await RejectWebhookAsync("Cobrança sem associação interna válida.");
        }

        var eventType = payload.Evento.Trim().ToUpperInvariant();
        var paymentStatus = verifiedPayment.Status.Trim().ToUpperInvariant();
        var paid = (eventType is "PAYMENT_CONFIRMED" or "PAYMENT_RECEIVED")
            && (paymentStatus is "CONFIRMED" or "RECEIVED");
        var expired = eventType == "PAYMENT_OVERDUE" || paymentStatus is "OVERDUE" or "EXPIRED";
        var failed = eventType == "PAYMENT_DELETED"
            || paymentStatus is "REFUSED" or "CANCELED" or "CANCELLED" or "DELETED";
        var refunded = eventType is "PAYMENT_REFUNDED" or "PAYMENT_RECEIVED_IN_CASH_UNDONE"
            || paymentStatus == "REFUNDED";
        var shouldSendPaymentEmail = false;
        var paymentRenewal = false;
        var evento = new EventoPagamento
        {
            TenantId = tenant?.Id,
            FaturaId = fatura?.Id,
            Gateway = "Asaas",
            GatewayEventId = payload.EventId,
            TipoEvento = payload.Evento,
            StatusProcessamento = "Recebido",
            RecebidoEm = now,
            PayloadJson = JsonSerializer.Serialize(payload)
        };
        db.EventosPagamento.Add(evento);

        if (fatura != null)
        {
            var assinatura = fatura.AssinaturaId.HasValue
                ? await db.Assinaturas.IgnoreQueryFilters().FirstOrDefaultAsync(a => a.Id == fatura.AssinaturaId.Value)
                : null;
            if (paid)
            {
                var wasAlreadyPaid = string.Equals(fatura.Status, "Paga", StringComparison.OrdinalIgnoreCase);
                var previousStatus = assinatura?.Status.Trim().ToLowerInvariant();
                shouldSendPaymentEmail = !wasAlreadyPaid;
                paymentRenewal = previousStatus is "active" or "ativa";
                fatura.Status = "Paga";
                fatura.DataPagamento = now;
                fatura.TaxaGateway = verifiedPayment.NetValue.HasValue ? Math.Max(0, fatura.Valor - verifiedPayment.NetValue.Value) : null;
                fatura.ValorLiquido = verifiedPayment.NetValue;
                if (assinatura != null)
                {
                    if (fatura.PlanoContratadoId.HasValue) assinatura.PlanoId = fatura.PlanoContratadoId.Value;
                    if (!wasAlreadyPaid)
                    {
                        assinatura.Status = "active";
                        var days = assinatura.Ciclo == "Anual" ? 365 : 30;
                        var startsAfterCurrentPeriod = previousStatus is "active" or "ativa"
                            && assinatura.CurrentPeriodEnd.HasValue
                            && assinatura.CurrentPeriodEnd.Value > now;
                        var periodStart = startsAfterCurrentPeriod ? assinatura.CurrentPeriodEnd!.Value : now;
                        assinatura.DataRenovacao = periodStart.AddDays(days);
                        assinatura.DataFim = periodStart.AddDays(days);
                        assinatura.CurrentPeriodStart = periodStart;
                        assinatura.CurrentPeriodEnd = periodStart.AddDays(days);
                    }
                }
                if (tenant != null)
                {
                    if (string.IsNullOrWhiteSpace(tenant.AsaasCustomerId))
                        tenant.AsaasCustomerId = verifiedPayment.CustomerId;
                    tenant.PlanoId = fatura.PlanoContratadoId ?? tenant.PlanoId;
                    tenant.Status = "Ativo";
                    tenant.SituacaoFinanceira = "Regular";
                    if (!wasAlreadyPaid)
                    {
                        tenant.ProximoVencimento = assinatura?.DataRenovacao ?? now.AddDays(30);
                        tenant.DataExpiracao = tenant.ProximoVencimento;
                    }
                }
            }
            else if (expired || failed)
            {
                fatura.Status = expired ? "Expirada" : "Cancelada";
                if (assinatura?.Status is "Pendente" or "pending_payment")
                    assinatura.Status = expired ? "past_due" : "canceled";
                if (tenant != null && assinatura?.Status == "past_due")
                    tenant.SituacaoFinanceira = "Inadimplente";
            }
            else if (refunded)
            {
                fatura.Status = "Reembolsada";
                fatura.ValorReembolso = verifiedPayment.Value;
                fatura.DataReembolso = now;
                if (assinatura != null) assinatura.Status = "Cancelada";
                if (tenant != null) tenant.SituacaoFinanceira = "Reembolsada";
            }
            else
            {
                evento.StatusProcessamento = "Ignorado";
            }

            var transaction = new TransacaoPagamento
            {
                TenantId = fatura.TenantId,
                FaturaId = fatura.Id,
                AssinaturaId = fatura.AssinaturaId,
                Gateway = "Asaas",
                GatewayTransacaoId = verifiedPayment.PaymentId,
                GatewayEventId = payload.EventId,
                Evento = payload.Evento,
                Valor = verifiedPayment.Value,
                Status = fatura.Status,
                MetodoPagamento = "Pix",
                TaxaGateway = fatura.TaxaGateway,
                ValorLiquido = verifiedPayment.NetValue,
                ValorReembolso = refunded ? verifiedPayment.Value : null,
                DataReembolso = refunded ? now : null,
                PayloadJson = JsonSerializer.Serialize(new { payload.EventId, payload.Evento, verifiedPayment.Status }),
                ConfirmadoEm = paid ? now : null
            };
            db.TransacoesPagamento.Add(transaction);
            evento.TransacaoPagamento = transaction;
        }

        if (cadastro != null)
        {
            if (paid)
            {
                if (Math.Abs(cadastro.Valor - verifiedPayment.Value) > 0.01m || !CnpjValidator.IsValid(cadastro.Cnpj))
                {
                    evento.StatusProcessamento = "Erro";
                    evento.ProcessadoEm = now;
                    evento.ErroProcessamento = "Valor ou CNPJ diverge do cadastro pendente.";
                    await db.SaveChangesAsync();
                    await tx.CommitAsync();
                    return false;
                }
                newlyProvisioned = !cadastro.TenantProvisionadoId.HasValue;
                tenant = await ProvisionTenantAsync(cadastro, now);
                tenant.AsaasCustomerId = verifiedPayment.CustomerId;
                evento.TenantId = tenant.Id;
                cadastro.Status = "Concluido";
                cadastro.TenantProvisionadoId = tenant.Id;
                fatura = await db.Faturas.IgnoreQueryFilters()
                    .FirstAsync(x => x.TenantId == tenant.Id && x.Status == "Paga");
                fatura.GatewayPaymentId = verifiedPayment.PaymentId;
                fatura.GatewayTransacaoId = verifiedPayment.PaymentId;
                fatura.TaxaGateway = verifiedPayment.NetValue.HasValue
                    ? Math.Max(0, fatura.Valor - verifiedPayment.NetValue.Value)
                    : null;
                fatura.ValorLiquido = verifiedPayment.NetValue;
                evento.FaturaId = fatura.Id;
                var transaction = new TransacaoPagamento
                {
                    TenantId = tenant.Id,
                    FaturaId = fatura.Id,
                    AssinaturaId = fatura.AssinaturaId,
                    Gateway = "Asaas",
                    GatewayTransacaoId = verifiedPayment.PaymentId,
                    GatewayEventId = payload.EventId,
                    Evento = payload.Evento,
                    Valor = verifiedPayment.Value,
                    Status = "Paga",
                    MetodoPagamento = "Pix",
                    TaxaGateway = fatura.TaxaGateway,
                    ValorLiquido = verifiedPayment.NetValue,
                    PayloadJson = JsonSerializer.Serialize(new { payload.EventId, payload.Evento, verifiedPayment.Status }),
                    ConfirmadoEm = now
                };
                db.TransacoesPagamento.Add(transaction);
                evento.TransacaoPagamento = transaction;
            }
            else if (expired || failed || refunded)
            {
                cadastro.Status = expired ? "Expirado" : refunded ? "Reembolsado" : "Cancelado";
            }
            else
            {
                cadastro.Status = "AguardandoPagamento";
                evento.StatusProcessamento = "Ignorado";
            }
        }

        evento.ProcessadoEm = now;
        if (evento.StatusProcessamento == "Recebido")
            evento.StatusProcessamento = "Processado";

        try
        {
            await db.SaveChangesAsync();
            await tx.CommitAsync();
        }
        catch (DbUpdateException ex) when (ex.GetBaseException() is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            await tx.RollbackAsync();
            db.ChangeTracker.Clear();
            if (await db.EventosPagamento.IgnoreQueryFilters()
                    .AnyAsync(x => x.Gateway == "Asaas" && x.GatewayEventId == payload.EventId))
                return true;
            throw;
        }

        if (cadastro != null && tenant != null && paid && newlyProvisioned && emailService != null)
        {
            var values = new Dictionary<string, string> { ["nome"] = cadastro.AdminNome };
            await SendEmailSafelyAsync(cadastro.AdminEmail, EmailTemplate.ConfirmacaoPagamento, values);
            await SendEmailSafelyAsync(cadastro.AdminEmail, EmailTemplate.BoasVindas, values);
            await SendEmailSafelyAsync(cadastro.Email, EmailTemplate.AssinaturaAtivada, values);
        }
        else if (fatura != null && shouldSendPaymentEmail && tenant != null && emailService != null)
        {
            await SendEmailSafelyAsync(tenant.Email,
                paymentRenewal ? EmailTemplate.AssinaturaRenovada : EmailTemplate.ConfirmacaoPagamento,
                new Dictionary<string, string> { ["nome"] = tenant.NomeFantasia });
        }
        return true;
    }

    private async Task SendEmailSafelyAsync(
        string recipient,
        EmailTemplate template,
        IReadOnlyDictionary<string, string> values)
    {
        try
        {
            await emailService!.SendTemplateAsync(recipient, template, values);
        }
        catch (Exception ex)
        {
            logger?.LogError(ex, "E-mail de pagamento não enviado. Tipo de mensagem: {Template}.", template);
        }
    }

    private async Task<Tenant> ProvisionTenantAsync(CadastroPendente cadastro, DateTime now)
    {
        if (cadastro.TenantProvisionadoId.HasValue)
            return await db.Tenants.IgnoreQueryFilters().FirstAsync(t => t.Id == cadastro.TenantProvisionadoId.Value);

        var plan = await db.Planos.FirstOrDefaultAsync(p => p.Id == cadastro.PlanoId)
            ?? throw new InvalidOperationException("Plano do cadastro não existe.");
        var slug = cadastro.Slug;
        if (string.IsNullOrWhiteSpace(slug))
            slug = $"{SlugHelper.NormalizeSlug(cadastro.NomeFantasia)}-{cadastro.Cnpj[^4..]}";
        var baseSlug = slug;
        var suffix = 2;
        while (await db.Tenants.IgnoreQueryFilters().AnyAsync(t => t.Slug == slug))
            slug = $"{baseSlug}-{suffix++}";

        var tenant = new Tenant
        {
            Slug = slug,
            RazaoSocial = cadastro.RazaoSocial,
            NomeFantasia = cadastro.NomeFantasia,
            Cnpj = cadastro.Cnpj,
            Email = cadastro.Email,
            Telefone = cadastro.Telefone,
            Status = "Ativo",
            PlanoId = plan.Id,
            DataExpiracao = now.AddDays(30),
            DataInicioCobranca = now,
            ProximoVencimento = now.AddDays(30),
            SituacaoFinanceira = "Regular"
        };
        var user = new Usuario
        {
            TenantId = tenant.Id,
            Nome = cadastro.AdminNome,
            Email = cadastro.AdminEmail,
            SenhaHash = cadastro.AdminSenhaHash,
            Perfil = "TenantAdmin",
            Ativo = true
        };
        var assinatura = new Assinatura
        {
            TenantId = tenant.Id,
            PlanoId = plan.Id,
            Status = "Ativa",
            Ciclo = "Mensal",
            DataInicio = now,
            DataRenovacao = now.AddDays(30),
            DataFim = now.AddDays(30),
            CurrentPeriodStart = now,
            CurrentPeriodEnd = now.AddDays(30),
            Valor = cadastro.Valor,
            FormaPagamento = "Pix",
            Gateway = "Asaas"
        };
        db.Tenants.Add(tenant);
        db.Usuarios.Add(user);
        db.ConfiguracoesTenant.Add(new ConfiguracaoTenant { TenantId = tenant.Id, Uf = cadastro.Uf });
        db.Assinaturas.Add(assinatura);
        var invoice = new Fatura
        {
            TenantId = tenant.Id,
            AssinaturaId = assinatura.Id,
            PlanoContratadoId = plan.Id,
            Numero = $"FAT-{now:yyyyMMdd}-{Guid.NewGuid():N}"[..21],
            Descricao = "Primeira cobrança de assinatura",
            Valor = cadastro.Valor,
            Status = "Paga",
            DataEmissao = now,
            DataVencimento = now.AddDays(30),
            DataPagamento = now,
            MetodoPagamento = "Pix",
        };
        db.Faturas.Add(invoice);
        return tenant;
    }

    private static Guid? TryParseReference(string? reference, string prefix) =>
        reference != null && reference.StartsWith(prefix, StringComparison.Ordinal)
            && Guid.TryParse(reference[prefix.Length..], out var id) ? id : null;

    public async Task<(bool Permitido, string Mensagem)> ValidarLimiteAsync(Guid tenantId, string tipoRecurso, int quantidadeSolicitada = 1)
    {
        if (quantidadeSolicitada < 1) return (false, "A quantidade solicitada deve ser positiva.");
        var tenant = await db.Tenants.Include(t => t.Plano).FirstOrDefaultAsync(t => t.Id == tenantId);
        if (tenant == null) return (false, "Empresa não encontrada.");

        var plano = tenant.Plano ?? await db.Planos.OrderBy(p => p.Mensalidade).FirstAsync();
        var maxUsuarios = tenant.MaxUsuariosContratado > 0 ? tenant.MaxUsuariosContratado : plano.MaxUsuarios;
        var maxFiliais = tenant.MaxFiliaisContratado > 0 ? tenant.MaxFiliaisContratado : plano.MaxFiliais;

        if (tipoRecurso.Equals("Usuario", StringComparison.OrdinalIgnoreCase))
        {
            var total = await db.Usuarios.CountAsync(u => u.TenantId == tenantId && u.Ativo);
            if (total + quantidadeSolicitada > maxUsuarios)
                return (false, $"Limite de usuários contratado atingido ({total}/{maxUsuarios}). Solicite ampliação ao Administrador Geral.");
        }
        else if (tipoRecurso.Equals("Filial", StringComparison.OrdinalIgnoreCase))
        {
            var total = await db.Filiais.CountAsync(f => f.TenantId == tenantId && f.Ativa);
            if (total + quantidadeSolicitada > maxFiliais)
                return (false, $"Limite de filiais contratado atingido ({total}/{maxFiliais}). Solicite ampliação ao Administrador Geral.");
        }
        else if (tipoRecurso.Equals("Cotacao", StringComparison.OrdinalIgnoreCase))
        {
            var inicioMes = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc);
            var total = await db.Cotacoes.CountAsync(c => c.TenantId == tenantId && c.DataCriacao >= inicioMes);
            if (total + quantidadeSolicitada > plano.MaxCotacoesMes)
                return (false, $"Limite mensal de cotações atingido ({total}/{plano.MaxCotacoesMes}).");
        }
        else if (tipoRecurso.Equals("Produto", StringComparison.OrdinalIgnoreCase))
        {
            if (plano.MaxProdutos == 0) return (true, string.Empty);
            var maxProdutos = ResolverMaxProdutos(tenant, plano);
            var total = await db.Produtos.CountAsync(p => p.TenantId == tenantId && p.Ativo);
            if (total + quantidadeSolicitada > maxProdutos)
                return (false, $"Limite de produtos contratado atingido ({total}/{maxProdutos}).");
        }
        else if (tipoRecurso.Equals("Fornecedor", StringComparison.OrdinalIgnoreCase))
        {
            var maxFornecedores = plano.MaxFornecedores;
            if (maxFornecedores == 0) return (true, string.Empty);
            var total = await db.Fornecedores.CountAsync(f => f.TenantId == tenantId && f.Ativo);
            if (total + quantidadeSolicitada > maxFornecedores)
                return (false, $"Limite de fornecedores contratado atingido ({total}/{maxFornecedores}).");
        }
        else if (tipoRecurso.Equals("OrdemServico", StringComparison.OrdinalIgnoreCase) && !plano.PermiteOrdensServico)
        {
            return (false, $"O plano '{plano.Nome}' não inclui ordens de serviço.");
        }

        return (true, string.Empty);
    }

    private static int ResolverMaxProdutos(Tenant tenant, Plano plano)
    {
        if (plano.MaxProdutos == 0) return 0;
        var limiteComercial = Math.Max(0, plano.MaxProdutos);
        return tenant.MaxProdutosContratado > 0
            ? Math.Min(tenant.MaxProdutosContratado, limiteComercial)
            : limiteComercial;
    }

    public async Task<SolicitacaoAlteracaoPlano> SolicitarAlteracaoPlanoAsync(Guid tenantId, Guid? usuarioId, string usuarioNome, SolicitarAlteracaoPlanoRequest req)
    {
        var tenant = await db.Tenants.FindAsync(tenantId)
            ?? throw new InvalidOperationException("Empresa não encontrada.");

        var solicitacao = new SolicitacaoAlteracaoPlano
        {
            TenantId = tenantId,
            SolicitadoPorUsuarioId = usuarioId,
            SolicitadoPorNome = string.IsNullOrWhiteSpace(usuarioNome) ? "Administrador da Empresa" : usuarioNome,
            ModuloAtual = tenant.ModuloContratado,
            ModuloSolicitado = string.IsNullOrWhiteSpace(req.ModuloSolicitado) ? "CompletoServicos" : req.ModuloSolicitado.Trim(),
            ObservacoesCliente = req.ObservacoesCliente?.Trim() ?? string.Empty,
            Status = "Pendente"
        };

        db.SolicitacoesAlteracaoPlano.Add(solicitacao);
        db.HistoricosComerciaisTenant.Add(new HistoricoComercialTenant
        {
            TenantId = tenantId,
            TipoAlteracao = "SolicitacaoCliente",
            MensalidadeAnterior = tenant.MensalidadeFinal,
            MensalidadeCalculada = tenant.MensalidadeCalculada,
            DescontoAplicado = tenant.DescontoComercial,
            AjusteManual = tenant.AjusteManual,
            MensalidadeFinal = tenant.MensalidadeFinal,
            ModuloContratado = tenant.ModuloContratado,
            VolumeUtilizacao = tenant.VolumeUtilizacao,
            Justificativa = $"Cliente solicitou alteração de módulos para '{solicitacao.ModuloSolicitado}'. Obs: {solicitacao.ObservacoesCliente}",
            AlteradoPor = solicitacao.SolicitadoPorNome,
            NotificadoCliente = true
        });

        await db.SaveChangesAsync();
        return solicitacao;
    }

    public async Task<List<SolicitacaoAlteracaoPlano>> ListarSolicitacoesTenantAsync(Guid tenantId)
    {
        return await db.SolicitacoesAlteracaoPlano
            .Where(s => s.TenantId == tenantId)
            .OrderByDescending(s => s.DataCriacao)
            .ToListAsync();
    }

    public async Task<List<HistoricoComercialDto>> ListarHistoricoComercialTenantAsync(Guid tenantId)
    {
        return await precificacaoService.ListarHistoricoComercialAsync(tenantId);
    }

    private static FaturaDto ToFaturaDto(
        Fatura f,
        string? aviso = null,
        string? planoNome = null,
        string? empresaNome = null) => new(
        f.Id,
        f.Numero,
        f.Descricao,
        f.Valor,
        f.Status,
        f.DataEmissao,
        f.DataVencimento,
        f.DataPagamento,
        f.MetodoPagamento,
        f.PixQrCode,
        f.PixCopiaECola,
        f.UrlBoleto,
        f.ComprovanteUrl,
        aviso,
        planoNome,
        empresaNome,
        f.DataExpiracaoPagamento
    );
}
