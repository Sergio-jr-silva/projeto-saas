using System.Security.Cryptography;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Nexo.Api.Data;
using Nexo.Api.Models;
using Nexo.Api.MultiTenancy;
using Nexo.Api.Services;

namespace Nexo.Api.Controllers;

public sealed record SupportMessageRequest(string Mensagem);
public sealed record SupportStatusRequest(string Status, string? ObservacoesInternas = null);

[ApiController]
[Route("api/suporte/chamados")]
[Authorize(Roles = "TenantAdmin,Buyer,Viewer")]
public sealed class SupportController(
    NexoDbContext db,
    ITenantContext tenant,
    IAuditService audit,
    IEmailService email,
    ISupportFileStorage storage,
    ILogger<SupportController> logger) : ControllerBase
{
    private const int MaxAttachmentBytes = 5 * 1024 * 1024;
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
        { ".pdf", ".png", ".jpg", ".jpeg", ".txt" };

    [HttpGet]
    public async Task<IActionResult> List(CancellationToken cancellationToken)
    {
        if (tenant.CurrentTenantId is not Guid tenantId) return Forbid();
        var tickets = await db.ChamadosSuporte.AsNoTracking().Where(x => x.TenantId == tenantId)
            .OrderByDescending(x => x.DataCriacao)
            .Select(x => new { x.Id, x.Protocolo, x.Assunto, x.Categoria, x.Status, x.Prioridade, x.DataCriacao, x.UltimaRespostaEm })
            .ToListAsync(cancellationToken);
        return Ok(tickets);
    }

    [HttpPost]
    [EnableRateLimiting("support")]
    [RequestSizeLimit(15 * 1024 * 1024)]
    public async Task<IActionResult> Create(
        [FromForm] string assunto,
        [FromForm] string categoria,
        [FromForm] string descricao,
        [FromForm] string? paginaOrigem,
        [FromForm] List<IFormFile>? anexos,
        CancellationToken cancellationToken)
    {
        if (tenant.CurrentTenantId is not Guid tenantId) return Forbid();
        if (string.IsNullOrWhiteSpace(assunto) || assunto.Length > 200
            || string.IsNullOrWhiteSpace(categoria) || categoria.Length > 80
            || string.IsNullOrWhiteSpace(descricao) || descricao.Length > 10_000)
            return BadRequest(new { erro = "Assunto, categoria e descrição válidos são obrigatórios." });
        if (anexos is { Count: > 3 } || (anexos?.Any(f => f.Length > MaxAttachmentBytes) ?? false))
            return BadRequest(new { erro = "Envie no máximo três anexos de até 5 MB cada." });
        if (anexos?.Any(f => !AllowedExtensions.Contains(Path.GetExtension(f.FileName))) == true)
            return BadRequest(new { erro = "Anexo não permitido. São aceitos PDF, PNG, JPG, JPEG e TXT." });

        var company = await db.Tenants.FirstOrDefaultAsync(x => x.Id == tenantId, cancellationToken);
        if (company == null) return Forbid();
        var userName = tenant.UserName ?? "Usuário";
        var userEmail = User.FindFirst("email")?.Value ?? string.Empty;
        var ticket = new ChamadoSuporte
        {
            TenantId = tenantId,
            UsuarioId = tenant.CurrentUserId,
            Protocolo = await CreateProtocolAsync(cancellationToken),
            Assunto = assunto.Trim(),
            Categoria = categoria.Trim(),
            Descricao = descricao.Trim(),
            Status = StatusChamadoSuporte.Aberto,
            EmpresaNome = company.NomeFantasia,
            EmpresaCnpj = company.Cnpj,
            UsuarioNome = userName,
            UsuarioEmail = userEmail,
            PaginaOrigem = (paginaOrigem ?? string.Empty).Trim()[..Math.Min((paginaOrigem ?? string.Empty).Trim().Length, 300)],
            VersaoApp = Request.Headers["X-App-Version"].ToString()[..Math.Min(Request.Headers["X-App-Version"].ToString().Length, 40)]
        };
        db.ChamadosSuporte.Add(ticket);
        db.MensagensChamadoSuporte.Add(new MensagemChamadoSuporte
        {
            TenantId = tenantId,
            ChamadoSuporteId = ticket.Id,
            UsuarioId = tenant.CurrentUserId,
            AutorNome = userName,
            AutorEmail = userEmail,
            Mensagem = ticket.Descricao,
            TipoAutor = "Cliente"
        });

        foreach (var file in anexos ?? [])
        {
            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            await using var stream = file.OpenReadStream();
            var path = await storage.SaveAsync(tenantId, ticket.Id, extension, stream, cancellationToken);
            db.AnexosChamadoSuporte.Add(new AnexoChamadoSuporte
            {
                TenantId = tenantId,
                ChamadoSuporteId = ticket.Id,
                NomeArquivo = Path.GetFileName(file.FileName),
                ContentType = ContentTypeFor(extension),
                Tamanho = file.Length,
                CaminhoStorage = path
            });
        }

        audit.Add("ChamadoSuporteAberto", "ChamadoSuporte", ticket.Id.ToString(),
            new { ticket.Protocolo, ticket.Categoria }, tenantId, tenant.CurrentUserId);
        await db.SaveChangesAsync(cancellationToken);
        await email.SendTemplateAsync(ticket.UsuarioEmail, EmailTemplate.AberturaChamado,
            new Dictionary<string, string> { ["nome"] = ticket.UsuarioNome, ["mensagem"] = $"Protocolo {ticket.Protocolo}" }, cancellationToken);

        var supportEmail = Environment.GetEnvironmentVariable("SUPPORT_EMAIL");
        if (!string.IsNullOrWhiteSpace(supportEmail))
            await email.SendTemplateAsync(supportEmail, EmailTemplate.AberturaChamado,
                new Dictionary<string, string> { ["nome"] = "Equipe de suporte", ["mensagem"] = $"Novo chamado {ticket.Protocolo}: {ticket.Assunto}" },
                cancellationToken);
        else
            logger.LogWarning("Chamado {Protocol} registrado sem notificação ao suporte: SUPPORT_EMAIL não configurado.", ticket.Protocolo);
        return CreatedAtAction(nameof(Get), new { id = ticket.Id }, new { ticket.Id, ticket.Protocolo, ticket.Status });
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id, CancellationToken cancellationToken)
    {
        if (tenant.CurrentTenantId is not Guid tenantId) return Forbid();
        var ticket = await db.ChamadosSuporte.AsNoTracking().Include(x => x.Mensagens)
            .Include(x => x.Anexos).FirstOrDefaultAsync(x => x.Id == id && x.TenantId == tenantId, cancellationToken);
        if (ticket == null) return NotFound(new { erro = "Chamado não encontrado." });
        return Ok(new
        {
            ticket.Id, ticket.Protocolo, ticket.Assunto, ticket.Categoria, ticket.Descricao,
            ticket.Status, ticket.Prioridade, ticket.DataCriacao, ticket.UltimaRespostaEm,
            Mensagens = ticket.Mensagens.Where(m => !m.Interna).OrderBy(m => m.DataCriacao)
                .Select(m => new { m.Id, m.AutorNome, m.TipoAutor, m.Mensagem, m.DataCriacao }),
            Anexos = ticket.Anexos.Select(a => new { a.Id, a.NomeArquivo, a.ContentType, a.Tamanho })
        });
    }

    [HttpPost("{id:guid}/mensagens")]
    [EnableRateLimiting("support")]
    public async Task<IActionResult> Reply(Guid id, [FromBody] SupportMessageRequest request, CancellationToken cancellationToken)
    {
        if (tenant.CurrentTenantId is not Guid tenantId) return Forbid();
        if (string.IsNullOrWhiteSpace(request.Mensagem) || request.Mensagem.Length > 10_000)
            return BadRequest(new { erro = "A mensagem é obrigatória e deve ter até 10.000 caracteres." });
        var ticket = await db.ChamadosSuporte.FirstOrDefaultAsync(x => x.Id == id && x.TenantId == tenantId, cancellationToken);
        if (ticket == null) return NotFound(new { erro = "Chamado não encontrado." });
        if (ticket.Status is StatusChamadoSuporte.Resolvido or StatusChamadoSuporte.Encerrado)
            return Conflict(new { erro = "O chamado está encerrado e não aceita novas mensagens." });
        db.MensagensChamadoSuporte.Add(new MensagemChamadoSuporte
        {
            TenantId = tenantId, ChamadoSuporteId = ticket.Id, UsuarioId = tenant.CurrentUserId,
            AutorNome = tenant.UserName ?? ticket.UsuarioNome, AutorEmail = User.FindFirst("email")?.Value ?? ticket.UsuarioEmail,
            TipoAutor = "Cliente", Mensagem = request.Mensagem.Trim()
        });
        ticket.Status = StatusChamadoSuporte.Aberto;
        ticket.UltimaRespostaEm = DateTime.UtcNow;
        audit.Add("MensagemChamadoCliente", "ChamadoSuporte", ticket.Id.ToString(), new { ticket.Protocolo }, tenantId, tenant.CurrentUserId);
        await db.SaveChangesAsync(cancellationToken);
        return Ok(new { ticket.Id, ticket.Protocolo, ticket.Status });
    }

    [HttpGet("{id:guid}/anexos/{attachmentId:guid}")]
    public async Task<IActionResult> DownloadAttachment(Guid id, Guid attachmentId, CancellationToken cancellationToken)
    {
        if (tenant.CurrentTenantId is not Guid tenantId) return Forbid();
        var attachment = await db.AnexosChamadoSuporte.AsNoTracking().FirstOrDefaultAsync(
            x => x.Id == attachmentId && x.ChamadoSuporteId == id && x.TenantId == tenantId, cancellationToken);
        if (attachment == null) return NotFound(new { erro = "Anexo não encontrado." });
        return File(storage.Open(attachment.CaminhoStorage), attachment.ContentType, attachment.NomeArquivo);
    }

    private async Task<string> CreateProtocolAsync(CancellationToken cancellationToken)
    {
        for (var attempt = 0; attempt < 5; attempt++)
        {
            var protocol = $"NX-{DateTime.UtcNow:yyyy}-{RandomNumberGenerator.GetInt32(1_000_000):D6}";
            if (!await db.ChamadosSuporte.AnyAsync(x => x.Protocolo == protocol, cancellationToken)) return protocol;
        }
        throw new InvalidOperationException("Não foi possível gerar um protocolo único para o chamado.");
    }

    private static string ContentTypeFor(string extension) => extension.ToLowerInvariant() switch
    {
        ".pdf" => "application/pdf",
        ".png" => "image/png",
        ".jpg" or ".jpeg" => "image/jpeg",
        _ => "text/plain"
    };
}

[ApiController]
[Route("api/admin/suporte/chamados")]
[Authorize(Roles = "PlatformAdmin,AdministradorGeral")]
public sealed class AdminSupportController(
    NexoDbContext db,
    ITenantContext tenant,
    IAuditService audit,
    IEmailService email,
    ISupportFileStorage storage) : ControllerBase
{
    private static readonly HashSet<string> ValidStatuses = new(StringComparer.Ordinal)
    {
        StatusChamadoSuporte.Aberto, StatusChamadoSuporte.EmAnalise, StatusChamadoSuporte.AguardandoCliente,
        StatusChamadoSuporte.Respondido, StatusChamadoSuporte.Resolvido, StatusChamadoSuporte.Encerrado
    };

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] string? protocolo, [FromQuery] string? status, [FromQuery] Guid? tenantId, CancellationToken cancellationToken)
    {
        var query = db.ChamadosSuporte.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(protocolo)) query = query.Where(x => x.Protocolo == protocolo.Trim());
        if (!string.IsNullOrWhiteSpace(status)) query = query.Where(x => x.Status == status);
        if (tenantId.HasValue) query = query.Where(x => x.TenantId == tenantId.Value);
        var list = await query.OrderByDescending(x => x.DataCriacao)
            .Select(x => new { x.Id, x.TenantId, x.Protocolo, x.EmpresaNome, x.Assunto, x.Categoria, x.Status, x.Prioridade, x.DataCriacao })
            .ToListAsync(cancellationToken);
        return Ok(list);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id, CancellationToken cancellationToken)
    {
        var ticket = await db.ChamadosSuporte.AsNoTracking().Include(x => x.Mensagens).Include(x => x.Anexos)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (ticket == null) return NotFound(new { erro = "Chamado não encontrado." });
        return Ok(new
        {
            ticket.Id, ticket.TenantId, ticket.Protocolo, ticket.EmpresaNome, ticket.EmpresaCnpj,
            ticket.UsuarioNome, ticket.UsuarioEmail, ticket.Assunto, ticket.Categoria, ticket.Descricao,
            ticket.Status, ticket.Prioridade, ticket.PaginaOrigem, ticket.VersaoApp, ticket.ObservacoesInternas,
            ticket.DataCriacao, ticket.UltimaRespostaEm, ticket.EncerradoEm,
            Mensagens = ticket.Mensagens.OrderBy(m => m.DataCriacao)
                .Select(m => new { m.Id, m.AutorNome, m.AutorEmail, m.TipoAutor, m.Mensagem, m.Interna, m.DataCriacao }),
            Anexos = ticket.Anexos.Select(a => new { a.Id, a.NomeArquivo, a.ContentType, a.Tamanho })
        });
    }

    [HttpPut("{id:guid}/status")]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] SupportStatusRequest request, CancellationToken cancellationToken)
    {
        if (!ValidStatuses.Contains(request.Status)) return BadRequest(new { erro = "Status de chamado inválido." });
        var ticket = await db.ChamadosSuporte.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (ticket == null) return NotFound(new { erro = "Chamado não encontrado." });
        var previousStatus = ticket.Status;
        ticket.Status = request.Status;
        if (request.ObservacoesInternas != null)
            ticket.ObservacoesInternas = request.ObservacoesInternas.Trim();
        if (request.Status is StatusChamadoSuporte.Resolvido or StatusChamadoSuporte.Encerrado)
            ticket.EncerradoEm = DateTime.UtcNow;
        else ticket.EncerradoEm = null;
        audit.Add("StatusChamadoAlterado", "ChamadoSuporte", ticket.Id.ToString(),
            new { ticket.Protocolo, anterior = previousStatus, novo = ticket.Status }, ticket.TenantId, tenant.CurrentUserId);
        await db.SaveChangesAsync(cancellationToken);
        await email.SendTemplateAsync(ticket.UsuarioEmail, EmailTemplate.AtualizacaoChamado,
            new Dictionary<string, string> { ["nome"] = ticket.UsuarioNome, ["mensagem"] = $"Chamado {ticket.Protocolo}: {ticket.Status}" },
            cancellationToken);
        return Ok(new { ticket.Id, ticket.Protocolo, ticket.Status });
    }

    [HttpPost("{id:guid}/mensagens")]
    public async Task<IActionResult> Reply(Guid id, [FromBody] SupportMessageRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Mensagem) || request.Mensagem.Length > 10_000)
            return BadRequest(new { erro = "A mensagem é obrigatória e deve ter até 10.000 caracteres." });
        var ticket = await db.ChamadosSuporte.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (ticket == null) return NotFound(new { erro = "Chamado não encontrado." });
        db.MensagensChamadoSuporte.Add(new MensagemChamadoSuporte
        {
            TenantId = ticket.TenantId, ChamadoSuporteId = ticket.Id, UsuarioId = tenant.CurrentUserId,
            AutorNome = tenant.UserName ?? "Suporte", AutorEmail = User.FindFirst("email")?.Value ?? string.Empty,
            TipoAutor = "Suporte", Mensagem = request.Mensagem.Trim()
        });
        ticket.Status = StatusChamadoSuporte.Respondido;
        ticket.UltimaRespostaEm = DateTime.UtcNow;
        audit.Add("RespostaSuporte", "ChamadoSuporte", ticket.Id.ToString(), new { ticket.Protocolo }, ticket.TenantId, tenant.CurrentUserId);
        await db.SaveChangesAsync(cancellationToken);
        await email.SendTemplateAsync(ticket.UsuarioEmail, EmailTemplate.RespostaSuporte,
            new Dictionary<string, string> { ["nome"] = ticket.UsuarioNome, ["mensagem"] = request.Mensagem.Trim() },
            cancellationToken);
        return Ok(new { ticket.Id, ticket.Protocolo, ticket.Status });
    }

    [HttpGet("{id:guid}/anexos/{attachmentId:guid}")]
    public async Task<IActionResult> DownloadAttachment(Guid id, Guid attachmentId, CancellationToken cancellationToken)
    {
        var attachment = await db.AnexosChamadoSuporte.AsNoTracking().FirstOrDefaultAsync(
            x => x.Id == attachmentId && x.ChamadoSuporteId == id, cancellationToken);
        if (attachment == null) return NotFound(new { erro = "Anexo não encontrado." });
        return File(storage.Open(attachment.CaminhoStorage), attachment.ContentType, attachment.NomeArquivo);
    }
}
