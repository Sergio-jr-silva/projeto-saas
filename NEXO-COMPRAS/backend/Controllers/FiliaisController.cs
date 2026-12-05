using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nexo.Api.Data;
using Nexo.Api.DTOs;
using Nexo.Api.MultiTenancy;
using Nexo.Api.Security;
using Nexo.Api.Services;

namespace Nexo.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "PlatformAdmin,AdministradorGeral")]
public class FiliaisController(IFilialService filialService, NexoDbContext db, ITenantContext tenant) : ControllerBase
{
    private bool TentarObterTenantId(out Guid tenantId)
    {
        if (tenant.CurrentTenantId.HasValue && tenant.CurrentTenantId.Value != Guid.Empty)
        {
            tenantId = tenant.CurrentTenantId.Value;
            return true;
        }

        // Se houver header X-Tenant-Slug (rotas dinâmicas multi-tenant)
        if (Request.Headers.TryGetValue("X-Tenant-Slug", out var slugH) && !string.IsNullOrWhiteSpace(slugH))
        {
            var cleanSlug = SlugHelper.NormalizeSlug(slugH.ToString());
            if (!string.IsNullOrWhiteSpace(cleanSlug))
            {
                var tSlug = db.Tenants.IgnoreQueryFilters().AsNoTracking().FirstOrDefault(x => x.Slug == cleanSlug);
                if (tSlug != null)
                {
                    tenantId = tSlug.Id;
                    return true;
                }
            }
        }

        // Se houver header X-Tenant-Id (impersonação explícita de admin)
        if (Request.Headers.TryGetValue("X-Tenant-Id", out var idH) && Guid.TryParse(idH, out var tGuid))
        {
            var tFound = db.Tenants.IgnoreQueryFilters().AsNoTracking().FirstOrDefault(x => x.Id == tGuid);
            if (tFound != null)
            {
                tenantId = tFound.Id;
                return true;
            }
        }

        // Se houver query param tenantId
        if (Request.Query.TryGetValue("tenantId", out var qId) && Guid.TryParse(qId, out var qGuid))
        {
            var tFound = db.Tenants.IgnoreQueryFilters().AsNoTracking().FirstOrDefault(x => x.Id == qGuid);
            if (tFound != null)
            {
                tenantId = tFound.Id;
                return true;
            }
        }

        tenantId = Guid.Empty;
        return false;
    }

    [HttpGet]
    public async Task<IActionResult> Listar()
    {
        if (!TentarObterTenantId(out var tenantId)) return BadRequest(new { erro = "Selecione uma empresa para gerenciar as filiais." });
        var lista = await filialService.ListarFiliaisAsync(tenantId);
        return Ok(lista);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> ObterPorId(Guid id)
    {
        if (!TentarObterTenantId(out var tenantId)) return BadRequest(new { erro = "Selecione uma empresa para gerenciar as filiais." });
        var filial = await filialService.ObterFilialPorIdAsync(tenantId, id);
        if (filial == null) return NotFound(new { erro = "Filial não encontrada." });
        return Ok(filial);
    }

    [HttpPost]
    public async Task<IActionResult> Criar([FromBody] SalvarFilialRequest req)
    {
        if (!TentarObterTenantId(out var tenantId)) return BadRequest(new { erro = "Selecione uma empresa para gerenciar as filiais." });

        if (!string.IsNullOrWhiteSpace(req.Cnpj))
        {
            var cnpjDigits = CnpjValidator.Clean(req.Cnpj);
            if (!string.IsNullOrWhiteSpace(cnpjDigits) && !CnpjValidator.IsValid(cnpjDigits))
            {
                return BadRequest(new { erro = "CNPJ da filial inválido. O documento deve conter exatamente 14 dígitos e dígitos verificadores válidos." });
            }
        }

        var (filial, erro) = await filialService.SalvarFilialAsync(tenantId, null, req);
        if (erro != null) return BadRequest(new { erro });
        return CreatedAtAction(nameof(ObterPorId), new { id = filial!.Id }, filial);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Atualizar(Guid id, [FromBody] SalvarFilialRequest req)
    {
        if (!TentarObterTenantId(out var tenantId)) return BadRequest(new { erro = "Selecione uma empresa para gerenciar as filiais." });

        if (!string.IsNullOrWhiteSpace(req.Cnpj))
        {
            var cnpjDigits = CnpjValidator.Clean(req.Cnpj);
            if (!string.IsNullOrWhiteSpace(cnpjDigits) && !CnpjValidator.IsValid(cnpjDigits))
            {
                return BadRequest(new { erro = "CNPJ da filial inválido. O documento deve conter exatamente 14 dígitos e dígitos verificadores válidos." });
            }
        }

        var (filial, erro) = await filialService.SalvarFilialAsync(tenantId, id, req);
        if (erro != null) return BadRequest(new { erro });
        return Ok(filial);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Desativar(Guid id)
    {
        if (!TentarObterTenantId(out var tenantId)) return BadRequest(new { erro = "Selecione uma empresa para gerenciar as filiais." });
        var sucesso = await filialService.DesativarFilialAsync(tenantId, id);
        if (!sucesso) return NotFound(new { erro = "Filial não encontrada." });
        return Ok(new { ok = true, mensagem = "Filial desativada com sucesso." });
    }

    [HttpGet("{id:guid}/estoque")]
    public async Task<IActionResult> ObterEstoqueFilial(Guid id)
    {
        if (!TentarObterTenantId(out var tenantId)) return BadRequest(new { erro = "Selecione uma empresa para gerenciar as filiais." });
        var estoque = await filialService.ObterEstoqueFilialAsync(tenantId, id);
        return Ok(estoque);
    }

    [HttpPost("{id:guid}/estoque")]
    public async Task<IActionResult> AtualizarEstoqueFilial(Guid id, [FromBody] AtualizarEstoqueFilialRequest req)
    {
        if (!TentarObterTenantId(out var tenantId)) return BadRequest(new { erro = "Selecione uma empresa para gerenciar as filiais." });
        var ok = await filialService.AtualizarEstoqueFilialAsync(tenantId, id, req);
        if (!ok) return NotFound(new { erro = "Filial não encontrada." });
        return Ok(new { ok = true });
    }

    [HttpGet("relatorio-consolidado")]
    public async Task<IActionResult> RelatorioConsolidado()
    {
        if (!TentarObterTenantId(out var tenantId)) return BadRequest(new { erro = "Selecione uma empresa para gerenciar as filiais." });
        var rel = await filialService.ObterRelatorioConsolidadoAsync(tenantId);
        return Ok(rel);
    }
}

