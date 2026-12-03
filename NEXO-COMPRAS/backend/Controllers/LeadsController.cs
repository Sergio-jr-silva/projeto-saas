using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Nexo.Api.Data;
using Nexo.Api.DTOs;
using Nexo.Api.Models;

namespace Nexo.Api.Controllers;

[ApiController]
[Route("api/leads")]
[AllowAnonymous]
public class LeadsController(NexoDbContext db) : ControllerBase
{
    private static readonly Regex TelefoneBrasileiro = new(@"^[0-9\s()+.-]+$", RegexOptions.Compiled);

    [HttpPost]
    [EnableCors("landing-leads")]
    [EnableRateLimiting("leads")]
    public async Task<IActionResult> Create([FromBody] LeadComercialRequest request)
    {
        var nome = (request.Nome ?? "").Trim();
        var empresa = (request.Empresa ?? "").Trim();
        var whatsappOriginal = (request.WhatsApp ?? "").Trim();
        var whatsapp = new string(whatsappOriginal.Where(char.IsAsciiDigit).ToArray());
        var segmento = (request.Segmento ?? "").Trim();
        var cidade = (request.Cidade ?? "").Trim();
        var dificuldade = (request.Dificuldade ?? "").Trim();

        if (!string.IsNullOrWhiteSpace(request.Website))
            return BadRequest(new { erro = "Solicitação inválida." });
        if (!request.ConsentimentoLgpd)
            return BadRequest(new { erro = "O consentimento para contato é obrigatório." });
        if (nome.Length == 0 || empresa.Length == 0 || whatsapp.Length == 0 || segmento.Length == 0
            || cidade.Length == 0 || dificuldade.Length == 0)
            return BadRequest(new { erro = "Preencha os seis campos obrigatórios." });
        if (nome.Length > 150 || empresa.Length > 200 || segmento.Length > 100 || cidade.Length > 120 || dificuldade.Length > 180)
            return BadRequest(new { erro = "Um ou mais campos excedem o tamanho permitido." });
        if (new[] { nome, empresa, segmento, cidade, dificuldade }.Any(ContemControle))
            return BadRequest(new { erro = "Um ou mais campos contêm caracteres inválidos." });
        if (!TelefoneBrasileiro.IsMatch(whatsappOriginal) || whatsapp.Length is not (10 or 11)
            || !int.TryParse(whatsapp[..2], out var ddd) || ddd is < 11 or > 99)
            return BadRequest(new { erro = "Informe um WhatsApp com DDD válido." });

        var lead = new LeadComercial
        {
            Nome = nome,
            Empresa = empresa,
            WhatsApp = whatsapp,
            Segmento = segmento,
            Cidade = cidade,
            Dificuldade = dificuldade,
            ConsentimentoLgpd = true,
            Origem = "landing",
            CriadoEmUtc = DateTime.UtcNow
        };
        db.LeadsComerciais.Add(lead);
        await db.SaveChangesAsync();

        return StatusCode(StatusCodes.Status201Created, new { mensagem = "Solicitação recebida." });
    }

    private static bool ContemControle(string value) => value.Any(char.IsControl);
}
