using Microsoft.EntityFrameworkCore;
using Nexo.Api.Data;
using Nexo.Api.Services;

namespace Nexo.Api.MultiTenancy;

public sealed class SubscriptionAccessMiddleware(RequestDelegate next, IEmailService emailService)
{
    public async Task InvokeAsync(HttpContext context, ITenantContext tenant, NexoDbContext db)
    {
        if (!tenant.CurrentTenantId.HasValue || tenant.CurrentTenantId == Guid.Empty)
        {
            if (context.User.Identity?.IsAuthenticated == true && !tenant.IsPlatformAdmin)
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                await context.Response.WriteAsJsonAsync(new
                {
                    codigo = "TENANT_REQUIRED",
                    mensagem = "A identidade autenticada não está associada a uma empresa."
                });
                return;
            }

            await next(context);
            return;
        }

        if (tenant.IsPlatformAdmin)
        {
            await next(context);
            return;
        }

        var path = context.Request.Path;
        if (IsAllowed(context.Request.Method, path))
        {
            await next(context);
            return;
        }

        var assinatura = await db.Assinaturas
            .Where(a => a.TenantId == tenant.CurrentTenantId.Value)
            .OrderByDescending(a => a.DataCriacao)
            .FirstOrDefaultAsync();

        if (assinatura == null)
        {
            await BlockAsync(context, "SUBSCRIPTION_REQUIRED", null,
                "Sua empresa não possui uma assinatura válida. Escolha um plano para continuar.");
            return;
        }

        var status = assinatura.Status?.Trim().ToLowerInvariant() ?? string.Empty;
        if (status is "teste" or "trialing")
        {
            assinatura.Status = "trialing";
            var trialEnds = assinatura.TrialEndsAt
                ?? assinatura.DataFim
                ?? (assinatura.TrialStartedAt ?? assinatura.DataInicio).AddDays(7);
            if (DateTime.UtcNow >= trialEnds)
            {
                assinatura.Status = "trial_expired";
                var tenantRecord = await db.Tenants.IgnoreQueryFilters()
                    .FirstOrDefaultAsync(t => t.Id == tenant.CurrentTenantId.Value);
                if (tenantRecord != null)
                {
                    await emailService.SendTemplateAsync(tenantRecord.Email, EmailTemplate.PeriodoTesteTerminado,
                        new Dictionary<string, string>
                        {
                            ["nome"] = tenantRecord.NomeFantasia,
                            ["link"] = "https://nexoscompras.com.br/app/renovar"
                        });
                }
            }
            if (db.ChangeTracker.HasChanges())
                await db.SaveChangesAsync();
            status = assinatura.Status;
        }

        if (status == "trial_expired")
        {
            await BlockAsync(context, "TRIAL_EXPIRED", status,
                "Seu período gratuito terminou. Escolha um plano para renovar o acesso.");
            return;
        }

        if (status is "active" or "ativa" or "trialing")
        {
            await next(context);
            return;
        }

        if (status is "suspended" or "suspensa" or "canceled" or "cancelada")
        {
            await BlockAsync(context, "SUBSCRIPTION_BLOCKED", status,
                "Sua assinatura está bloqueada. Renove o plano para recuperar o acesso.");
            return;
        }

        await BlockAsync(context, "SUBSCRIPTION_BLOCKED", status,
            "Sua assinatura não está ativa. Regularize o pagamento para recuperar o acesso.");
    }

    private static async Task BlockAsync(HttpContext context, string code, string? status, string message)
    {
        context.Response.StatusCode = StatusCodes.Status402PaymentRequired;
        await context.Response.WriteAsJsonAsync(new
        {
            codigo = code,
            status,
            mensagem = message,
            renovarUrl = "/app/renovar"
        });
    }

    private static bool IsAllowed(string method, PathString path)
    {
        var isGet = HttpMethods.IsGet(method);
        var isPost = HttpMethods.IsPost(method);

        if (isGet && (path == "/" || path == "/health"
            || path == "/api/auth/me"
            || path == "/api/assinaturas/minha"
            || path == "/api/assinaturas/historico-comercial"
            || path == "/api/assinaturas/solicitacoes"
            || path == "/api/assinaturas/faturas"
            || path == "/api/assinaturas/planos"
            || path == "/api/planos/publicos"))
            return true;

        if (isPost && (path == "/api/auth/login"
            || path == "/api/auth/refresh"
            || path == "/api/auth/logout"
            || path == "/api/auth/register-tenant"
            || path == "/api/assinaturas/solicitar-alteracao"
            || path == "/api/assinaturas/checkout"
            || path == "/api/assinaturas/reativar"
            || path == "/api/assinaturas/cancelar"
            || path == "/api/webhooks/pagamentos"
            || path == "/api/webhooks/asaas"))
            return true;

        if (isGet && path.StartsWithSegments("/api/tenants/resolve"))
            return true;

        return (isGet || isPost)
            && path.StartsWithSegments("/api/suporte/chamados");
    }
}
