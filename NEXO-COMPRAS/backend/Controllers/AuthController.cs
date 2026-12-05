using System.Net.Mail;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Nexo.Api.Data;
using Nexo.Api.DTOs;
using Nexo.Api.Models;
using Nexo.Api.MultiTenancy;
using Nexo.Api.Security;
using Nexo.Api.Services;

namespace Nexo.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(
    NexoDbContext db,
    ITenantContext tenant,
    IAuditService audit,
    ISessionService sessionService,
    IPaymentGateway paymentGateway,
    IEmailService emailService,
    ILogger<AuthController> logger) : ControllerBase
{
    private static TenantSummaryDto? ToDto(Tenant? t) => t == null
        ? null
        : new(t.Id, t.RazaoSocial, t.NomeFantasia, t.Cnpj, t.Status, t.Plano?.Nome, t.LogoUrl, t.Slug, t.MensalidadeFinal, t.ModuloContratado, t.SituacaoFinanceira);

    [HttpPost("login")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Senha))
            return BadRequest(new { erro = "E-mail e senha são obrigatórios." });

        using var _ = tenant.SystemScope();
        var email = req.Email.Trim().ToLowerInvariant();
        var u = await db.Usuarios.Include(x => x.Tenant).ThenInclude(t => t!.Plano).FirstOrDefaultAsync(x => x.Email.ToLower() == email);

        if (u?.BloqueadoAte > DateTime.UtcNow)
            return StatusCode(429, new { erro = "Conta temporariamente bloqueada por excesso de tentativas. Tente novamente em alguns minutos." });

        if (u == null || !BCrypt.Net.BCrypt.Verify(req.Senha, u.SenhaHash))
        {
            if (u != null)
            {
                u.FalhasLogin++;
                if (u.FalhasLogin >= 5) { u.BloqueadoAte = DateTime.UtcNow.AddMinutes(15); u.FalhasLogin = 0; }
                audit.Add("LoginFalhou", "Usuario", u.Id.ToString(), null, u.TenantId, u.Id);
                await db.SaveChangesAsync();
            }
            return Unauthorized(new { erro = "Credenciais inválidas." });
        }
        if (!u.Ativo) return Unauthorized(new { erro = "Usuário inativo. Contate o administrador." });
        if (u.Tenant is { Status: "Bloqueado" or "Suspenso" or "Inativo" or "Encerrado" })
            return Unauthorized(new { codigo = "EMPRESA_SUSPENSA", erro = $"Acesso da empresa {u.Tenant.Status.ToLower()}. Contate o suporte ou Administrador Geral." });

        // Se o login partiu de uma URL individual da empresa (/:slug/login), valida que o usuário pertence àquela empresa
        if (!string.IsNullOrWhiteSpace(req.Slug) && u.Tenant != null)
        {
            var reqSlugNorm = SlugHelper.NormalizeSlug(req.Slug);
            if (!string.IsNullOrWhiteSpace(reqSlugNorm) &&
                !string.IsNullOrWhiteSpace(u.Tenant.Slug) &&
                !string.Equals(u.Tenant.Slug, reqSlugNorm, StringComparison.OrdinalIgnoreCase))
            {
                return StatusCode(403, new { codigo = "ACESSO_CRUZADO_NEGADO", erro = "Esta conta de usuário pertence a outra empresa e não pode acessar este endereço." });
            }
        }

        u.UltimoLogin = DateTime.UtcNow; u.FalhasLogin = 0; u.BloqueadoAte = null;
        audit.Add("Login", "Usuario", u.Id.ToString(), null, u.TenantId, u.Id);
        await db.SaveChangesAsync();

        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var tokens = await sessionService.StartAsync(u, u.Tenant, ip);
        return Ok(new LoginResponse(tokens.AccessToken, new UserDto(u.Id, u.Nome, u.Email, u.Perfil, u.TenantId), ToDto(u.Tenant), tokens.RefreshToken, (int)(tokens.AccessExpiresAt - DateTime.UtcNow).TotalSeconds));
    }

    [HttpPost("refresh")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Refresh([FromBody] RefreshRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.RefreshToken))
            return BadRequest(new { erro = "Refresh token obrigatório." });

        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var (tokens, usuario, tenantInfo) = await sessionService.RefreshAsync(req.RefreshToken, ip);
        if (tokens == null || usuario == null)
            return Unauthorized(new { erro = "Sessão inválida, expirada ou revogada. Faça login novamente." });

        return Ok(new LoginResponse(tokens.AccessToken, new UserDto(usuario.Id, usuario.Nome, usuario.Email, usuario.Perfil, usuario.TenantId), ToDto(tenantInfo), tokens.RefreshToken, (int)(tokens.AccessExpiresAt - DateTime.UtcNow).TotalSeconds));
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout([FromBody] RefreshRequest? req)
    {
        if (!string.IsNullOrWhiteSpace(req?.RefreshToken))
            await sessionService.RevokeAsync(req.RefreshToken);
        else if (tenant.CurrentUserId.HasValue)
            await sessionService.RevokeAllForUserAsync(tenant.CurrentUserId.Value, "logout-manual");

        return Ok(new { mensagem = "Sessão encerrada com sucesso." });
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        if (tenant.CurrentUserId == null) return Unauthorized();
        using var _ = tenant.SystemScope();
        var uid = tenant.CurrentUserId.Value;
        var u = await db.Usuarios.AsNoTracking().Include(x => x.Tenant).ThenInclude(t => t!.Plano).FirstOrDefaultAsync(x => x.Id == uid);
        if (u == null || !u.Ativo) return Unauthorized();
        return Ok(new { usuario = new UserDto(u.Id, u.Nome, u.Email, u.Perfil, u.TenantId), tenant = ToDto(u.Tenant) });
    }

    [HttpPost("register-tenant")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> RegisterTenant([FromBody] RegisterTenantRequest r)
    {
        if (string.IsNullOrWhiteSpace(r.RazaoSocial) || string.IsNullOrWhiteSpace(r.Cnpj)
            || string.IsNullOrWhiteSpace(r.AdminEmail) || string.IsNullOrWhiteSpace(r.AdminNome)
            || string.IsNullOrWhiteSpace(r.AdminSenha) || string.IsNullOrWhiteSpace(r.Email))
            return BadRequest(new { erro = "Razão social, CNPJ, e-mails, nome do administrador e senha são obrigatórios." });
        if (!Secrets.PasswordIsStrong(r.AdminSenha))
            return BadRequest(new { erro = "A senha deve ter ao menos 8 caracteres, com letras e números." });
        if (!IsValidEmail(r.AdminEmail) || !IsValidEmail(r.Email))
            return BadRequest(new { erro = "Os e-mails informados são inválidos." });

        var cnpj = new string(r.Cnpj.Where(char.IsDigit).ToArray());
        if (!CnpjValidator.IsValid(cnpj))
            return BadRequest(new { erro = "O CNPJ informado é inválido." });

        using var _ = tenant.SystemScope();
        if (await db.Tenants.AnyAsync(t => t.Cnpj == cnpj))
            return Conflict(new { erro = "Já existe uma empresa cadastrada com este CNPJ." });

        var email = r.AdminEmail.Trim().ToLowerInvariant();
        var companyEmail = r.Email.Trim().ToLowerInvariant();
        if (await db.Usuarios.AnyAsync(u => u.Email.ToLower() == email))
            return Conflict(new { erro = "Este e-mail de administrador já está cadastrado na plataforma." });

        var plano = r.PlanoId.HasValue
            ? await db.Planos.FirstOrDefaultAsync(p => p.Id == r.PlanoId && p.Ativo)
            : await db.Planos.Where(p => p.Ativo).OrderBy(p => p.Mensalidade).FirstOrDefaultAsync();
        if (plano == null || plano.Mensalidade <= 0m)
            return BadRequest(new { erro = "O plano selecionado não está disponível ou não possui preço válido." });

        string slugFinal;
        if (!string.IsNullOrWhiteSpace(r.Slug))
        {
            var (valido, slugNorm, erroSlug) = SlugHelper.ValidateSlug(r.Slug);
            if (!valido) return BadRequest(new { erro = erroSlug });
            if (await db.Tenants.IgnoreQueryFilters().AnyAsync(x => x.Slug.ToLower() == slugNorm)
                || await db.CadastrosPendentes.AnyAsync(x => x.Slug.ToLower() == slugNorm && x.Cnpj != cnpj))
                return BadRequest(new { erro = $"O endereço '/{slugNorm}' já está em uso por outra empresa." });
            slugFinal = slugNorm;
        }
        else
        {
            var baseSlug = SlugHelper.NormalizeSlug(!string.IsNullOrWhiteSpace(r.NomeFantasia) ? r.NomeFantasia : r.RazaoSocial);
            if (string.IsNullOrWhiteSpace(baseSlug) || SlugHelper.IsReservedSlug(baseSlug) || baseSlug.Length < 2)
                baseSlug = $"empresa-{cnpj[..8]}";
            slugFinal = baseSlug;
            int suffix = 2;
            while (await db.Tenants.IgnoreQueryFilters().AnyAsync(x => x.Slug.ToLower() == slugFinal)
                || await db.CadastrosPendentes.AnyAsync(x => x.Slug.ToLower() == slugFinal && x.Cnpj != cnpj))
            {
                slugFinal = $"{baseSlug}-{suffix++}";
            }
        }

        var cadastro = await db.CadastrosPendentes.FirstOrDefaultAsync(x => x.Cnpj == cnpj);
        if (cadastro != null
            && !string.Equals(cadastro.AdminEmail, email, StringComparison.OrdinalIgnoreCase))
            return Conflict(new { erro = "Já existe um cadastro pendente para este CNPJ." });
        if (cadastro?.TenantProvisionadoId.HasValue == true)
            return Conflict(new { erro = "Esta empresa já foi ativada. Faça login para continuar." });
        if (cadastro != null && !string.IsNullOrWhiteSpace(cadastro.GatewayPaymentId) && cadastro.ExpiraEm > DateTime.UtcNow)
            return Ok(ToRegisterPaymentResponse(cadastro));

        cadastro ??= new CadastroPendente();
        cadastro.RazaoSocial = r.RazaoSocial.Trim();
        cadastro.NomeFantasia = string.IsNullOrWhiteSpace(r.NomeFantasia) ? r.RazaoSocial.Trim() : r.NomeFantasia.Trim();
        cadastro.Cnpj = cnpj;
        cadastro.Email = companyEmail;
        cadastro.Telefone = r.Telefone?.Trim() ?? string.Empty;
        cadastro.AdminNome = r.AdminNome.Trim();
        cadastro.AdminEmail = email;
        cadastro.AdminSenhaHash = Secrets.HashPassword(r.AdminSenha);
        cadastro.PlanoId = plano.Id;
        cadastro.Uf = (r.Uf ?? string.Empty).Trim().ToUpperInvariant();
        cadastro.Slug = slugFinal;
        cadastro.Valor = plano.Mensalidade;
        cadastro.Status = "Pendente";
        cadastro.GatewayPaymentId = string.Empty;
        cadastro.GatewayCustomerId = string.Empty;
        cadastro.PixQrCode = string.Empty;
        cadastro.PixCopiaECola = string.Empty;
        cadastro.UrlPagamento = string.Empty;
        cadastro.ExpiraEm = DateTime.UtcNow.AddDays(1);
        cadastro.Erro = string.Empty;
        if (db.Entry(cadastro).State == EntityState.Detached)
            db.CadastrosPendentes.Add(cadastro);

        await db.SaveChangesAsync();

        try
        {
            var charge = await paymentGateway.CreatePixChargeAsync(new PixChargeRequest(
                cadastro.NomeFantasia,
                cadastro.Email,
                cadastro.Cnpj,
                cadastro.Telefone,
                cadastro.Valor,
                $"Assinatura Nexo Compras — {plano.Nome}",
                $"cadastro:{cadastro.Id:D}",
                DateTime.UtcNow.Date.AddDays(1)));
            cadastro.GatewayPaymentId = charge.PaymentId;
            cadastro.GatewayCustomerId = charge.CustomerId;
            cadastro.PixQrCode = charge.EncodedQrCode;
            cadastro.PixCopiaECola = charge.CopyAndPaste;
            cadastro.UrlPagamento = charge.InvoiceUrl ?? string.Empty;
            cadastro.ExpiraEm = charge.ExpiresAt ?? DateTime.UtcNow.AddDays(1);
            await db.SaveChangesAsync();
        }
        catch (Exception ex) when (ex is InvalidOperationException or HttpRequestException or TaskCanceledException)
        {
            cadastro.Status = "FalhaGateway";
            cadastro.Erro = "Não foi possível gerar a cobrança Pix.";
            await db.SaveChangesAsync();
            logger.LogError(ex, "Falha ao gerar cobrança de cadastro pendente {CadastroId}.", cadastro.Id);
            return StatusCode(StatusCodes.Status503ServiceUnavailable,
                new { erro = "Não foi possível gerar o Pix agora. Tente novamente mais tarde." });
        }

        audit.Add("CadastroPendenteCriado", "CadastroPendente", cadastro.Id.ToString(),
            new { cadastro.Cnpj, cadastro.PlanoId }, null, null);
        await db.SaveChangesAsync();
        await emailService.SendTemplateAsync(cadastro.AdminEmail, EmailTemplate.ConfirmacaoCadastro,
            new Dictionary<string, string> { ["nome"] = cadastro.AdminNome, ["link"] = cadastro.UrlPagamento });
        return Ok(ToRegisterPaymentResponse(cadastro));
    }

    private static RegisterTenantPaymentResponse ToRegisterPaymentResponse(CadastroPendente cadastro) =>
        new(cadastro.Id, cadastro.Status, cadastro.Valor, cadastro.PixQrCode, cadastro.PixCopiaECola,
            cadastro.UrlPagamento, cadastro.ExpiraEm, "A empresa será ativada após confirmação do pagamento pelo provedor.");

    private static bool IsValidEmail(string email)
    {
        try
        {
            var parsed = new MailAddress(email.Trim());
            return string.Equals(parsed.Address, email.Trim(), StringComparison.OrdinalIgnoreCase);
        }
        catch (FormatException)
        {
            return false;
        }
    }
}

