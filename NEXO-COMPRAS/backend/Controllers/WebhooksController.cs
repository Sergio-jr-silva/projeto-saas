using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Nexo.Api.DTOs;
using Nexo.Api.Services;

namespace Nexo.Api.Controllers;

[ApiController]
[Route("api/webhooks")]
[AllowAnonymous]
public class WebhooksController(
    IAssinaturaService assinaturaService,
    AsaasConfiguration configuration,
    ILogger<WebhooksController> logger) : ControllerBase
{
    [HttpPost("pagamentos")]
    [HttpPost("asaas")]
    [EnableRateLimiting("webhook")]
    public async Task<IActionResult> ProcessarWebhookPagamento([FromBody] AsaasWebhookPayload? payload)
    {
        var configuredSecret = configuration.WebhookToken;
        if (string.IsNullOrWhiteSpace(configuredSecret))
        {
            logger.LogError("Webhook de pagamento recusado: nenhum token de webhook do Asaas está configurado.");
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { erro = "Webhook de pagamento não configurado." });
        }

        if (!Request.Headers.TryGetValue("asaas-access-token", out var token)
            || !FixedTimeEquals(token.ToString(), configuredSecret))
            return Unauthorized(new { erro = "Autenticação do webhook inválida." });

        if (payload?.Payment == null || string.IsNullOrWhiteSpace(payload.EventId)
            || string.IsNullOrWhiteSpace(payload.Event) || string.IsNullOrWhiteSpace(payload.Payment.Id))
            return BadRequest(new { erro = "Payload de webhook inválido." });

        if (!payload.Event.StartsWith("PAYMENT_", StringComparison.Ordinal))
            return Ok(new { ok = true, ignorado = true });

        var internalPayload = new WebhookPagamentoPayload(
            payload.Event,
            payload.Payment.Id,
            string.Empty,
            0m,
            string.Empty,
            DateTime.UtcNow,
            payload.EventId,
            payload.Payment.ExternalReference);

        var processado = await assinaturaService.ProcessarWebhookAsync(internalPayload);
        if (!processado)
            return Ok(new { ok = true, processado = false, ignorado = true, timestamp = DateTime.UtcNow });

        return Ok(new { ok = true, processado = true, timestamp = DateTime.UtcNow });
    }

    private static bool FixedTimeEquals(string supplied, string expected)
    {
        var suppliedBytes = Encoding.UTF8.GetBytes(supplied);
        var expectedBytes = Encoding.UTF8.GetBytes(expected);
        return suppliedBytes.Length == expectedBytes.Length
            && CryptographicOperations.FixedTimeEquals(suppliedBytes, expectedBytes);
    }
}

