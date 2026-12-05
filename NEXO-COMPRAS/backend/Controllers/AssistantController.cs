using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nexo.Api.Data;
using Nexo.Api.MultiTenancy;

namespace Nexo.Api.Controllers;

public sealed record AssistantQuestion(string Pergunta);

[ApiController]
[Route("api/assistente")]
[Authorize(Roles = "TenantAdmin,Buyer,Viewer")]
public sealed class AssistantController(NexoDbContext db, ITenantContext tenant) : ControllerBase
{
    [HttpPost("perguntar")]
    public async Task<IActionResult> Ask([FromBody] AssistantQuestion request, CancellationToken cancellationToken)
    {
        if (tenant.CurrentTenantId is not Guid tenantId) return Forbid();
        if (string.IsNullOrWhiteSpace(request.Pergunta) || request.Pergunta.Length > 1000)
            return BadRequest(new { erro = "Informe uma pergunta com até 1.000 caracteres." });

        var planAllowsAssistant = await db.Tenants.Where(x => x.Id == tenantId)
            .Select(x => x.Plano != null && x.Plano.PermiteAssistenteVirtual)
            .FirstOrDefaultAsync(cancellationToken);
        if (!planAllowsAssistant) return Forbid();

        var normalized = request.Pergunta.Trim().ToLowerInvariant();
        var (answer, known) = normalized switch
        {
            var q when q.Contains("import") || q.Contains("planilha") || q.Contains("csv") || q.Contains("xlsx") =>
                ("A importação aceita CSV e XLSX: baixe o modelo em /api/produtos/importacoes/modelo, envie o arquivo para /api/produtos/importacoes/previa, revise as linhas válidas e confirme. Erros ficam disponíveis no histórico da importação.", true),
            var q when q.Contains("pagamento") || q.Contains("pix") || q.Contains("assinatura") =>
                ("A confirmação de pagamento é feita pelo provedor e pelo backend; não informe dados de pagamento em mensagens. Consulte a área de assinatura para ver cobranças e status. Se houver divergência, abra um chamado em Ajuda e Suporte.", true),
            var q when q.Contains("suporte") || q.Contains("chamado") || q.Contains("ajuda") =>
                ("O suporte oficial é feito por chamados registrados no sistema e por e-mail. Abra um chamado com a descrição do problema; o sistema gera um protocolo e mantém o histórico.", true),
            _ => ("Não encontrei uma orientação confirmada para essa pergunta. Abra um chamado em Ajuda e Suporte para receber uma resposta baseada no seu caso.", false)
        };
        return Ok(new { resposta = answer, requerChamado = !known });
    }
}
