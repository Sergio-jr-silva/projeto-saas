using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nexo.Api.Data;
using Nexo.Api.DTOs;
using Nexo.Api.MultiTenancy;
using Nexo.Api.Services;

namespace Nexo.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "TenantAdmin,Buyer,Viewer")]
public class AssinaturasController(IAssinaturaService assinaturaService, NexoDbContext db, ITenantContext tenant) : ControllerBase
{
    private bool TryGetTenantId(out Guid tenantId)
    {
        tenantId = tenant.CurrentTenantId.GetValueOrDefault();
        return tenantId != Guid.Empty;
    }

    [HttpGet("minha")]
    public async Task<IActionResult> MinhaAssinatura()
    {
        if (!TryGetTenantId(out var tenantId)) return Unauthorized();
        var detalhe = await assinaturaService.ObterAssinaturaAtualAsync(tenantId);
        return Ok(detalhe);
    }

    [HttpGet("historico-comercial")]
    public async Task<IActionResult> HistoricoComercial()
    {
        if (!TryGetTenantId(out var tenantId)) return Unauthorized();
        var lista = await assinaturaService.ListarHistoricoComercialTenantAsync(tenantId);
        return Ok(lista);
    }

    [HttpGet("solicitacoes")]
    public async Task<IActionResult> MinhasSolicitacoes()
    {
        if (!TryGetTenantId(out var tenantId)) return Unauthorized();
        var lista = await assinaturaService.ListarSolicitacoesTenantAsync(tenantId);
        return Ok(lista);
    }

    [HttpPost("solicitar-alteracao")]
    [Authorize(Roles = "TenantAdmin,PlatformAdmin,AdministradorGeral")]
    public async Task<IActionResult> SolicitarAlteracao([FromBody] SolicitarAlteracaoPlanoRequest req)
    {
        if (!TryGetTenantId(out var tenantId)) return Unauthorized();
        var sol = await assinaturaService.SolicitarAlteracaoPlanoAsync(tenantId, tenant.CurrentUserId, tenant.UserName ?? "Cliente", req);
        return Ok(sol);
    }

    [HttpGet("planos")]
    [HttpGet("/api/planos/publicos")]
    [AllowAnonymous]
    public async Task<IActionResult> ListarPlanos()
    {
        var planos = await db.Planos
            .Where(p => p.Ativo && p.VisivelLandingPage)
            .OrderBy(p => p.Mensalidade)
            .Select(p => new
            {
                p.Id,
                p.Slug,
                p.Nome,
                p.Descricao,
                p.Mensalidade,
                p.PrecoAnual,
                p.DiasTeste,
                diasTesteGratis = 7,
                p.MaxProdutos,
                p.MaxFornecedores,
                produtosIlimitados = p.MaxProdutos == 0,
                fornecedoresIlimitados = p.MaxFornecedores == 0,
                p.Destaque,
                p.VisivelLandingPage,
                p.PermiteOrdensServico,
                p.PermiteRelatoriosAvancados,
                p.PermiteAssistenteVirtual,
                p.Ativo
            })
            .ToListAsync();
        return Ok(planos);
    }

    [HttpPost("checkout")]
    public async Task<IActionResult> Checkout([FromBody] CheckoutAssinaturaRequest req)
    {
        if (!TryGetTenantId(out var tenantId)) return Unauthorized();
        try
        {
            var fatura = await assinaturaService.RealizarCheckoutAsync(tenantId, req);
            return Ok(fatura);
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { erro = ex.Message });
        }
    }

    [HttpPost("cancelar")]
    public async Task<IActionResult> Cancelar([FromBody] CancelarAssinaturaRequest req)
    {
        if (!TryGetTenantId(out var tenantId)) return Unauthorized();
        var sucesso = await assinaturaService.CancelarAssinaturaAsync(tenantId, req.Motivo);
        if (!sucesso) return BadRequest(new { erro = "Não foi possível cancelar a assinatura." });
        return Ok(new { ok = true, mensagem = "Assinatura cancelada com sucesso." });
    }

    [HttpPost("reativar")]
    [Authorize(Roles = "TenantAdmin")]
    public async Task<IActionResult> Reativar()
    {
        if (!TryGetTenantId(out var tenantId)) return Unauthorized();
        try
        {
            var fatura = await assinaturaService.ReativarAssinaturaAsync(tenantId);
            return Ok(fatura);
        }
        catch (Exception ex) when (ex is InvalidOperationException or ArgumentException)
        {
            return BadRequest(new { erro = ex.Message });
        }
    }

    [HttpGet("faturas")]
    public async Task<IActionResult> Faturas()
    {
        if (!TryGetTenantId(out var tenantId)) return Unauthorized();
        var lista = await assinaturaService.ListarFaturasAsync(tenantId);
        return Ok(lista);
    }
}

