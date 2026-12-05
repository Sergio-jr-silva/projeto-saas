using System.Net.Sockets;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nexo.Api.Data;
using Nexo.Api.DTOs;
using Nexo.Api.Models;
using Nexo.Api.Security;
using Nexo.Api.Services;

namespace Nexo.Api.Controllers;

[ApiController]
[Route("api/plans")]
public class PlansController(NexoDbContext db) : ControllerBase
{
    /// <summary>Planos ativos: pÃºblico (usado na tela de cadastro).</summary>
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> Get() =>
        Ok(await db.Planos.Where(p => p.Ativo).OrderBy(p => p.Mensalidade).ToListAsync());
}

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "PlatformAdmin,AdministradorGeral")]
public class AdminController(
    NexoDbContext db,
    IAuditService audit,
    DatabaseResetService resetService,
    IPrecificacaoService precificacaoService,
    IAssinaturaService assinaturaService) : ControllerBase
{
    private static TenantSummaryDto ToDto(Tenant t) => new(
        t.Id, t.RazaoSocial, t.NomeFantasia, t.Cnpj, t.Status, t.Plano?.Nome, t.LogoUrl,
        t.Slug, t.MensalidadeFinal > 0 ? t.MensalidadeFinal : 50m, t.ModuloContratado, t.SituacaoFinanceira);

    // =========================================================================
    // SEÃ‡ÃƒO A: Dashboard Administrativo Global
    // =========================================================================
    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard()
    {
        var totalEmpresas = await db.Tenants.CountAsync();
        var empresasAtivas = await db.Tenants.CountAsync(t => t.Status == "Ativo");
        var empresasBloqueadas = await db.Tenants.CountAsync(t => t.Status != "Ativo");
        var totalFiliais = await db.Filiais.CountAsync();
        var totalUsuarios = await db.Usuarios.CountAsync(u => u.TenantId != null);

        var totalProdutos = await db.Produtos.CountAsync();
        var totalFornecedores = await db.Fornecedores.CountAsync();
        var totalCotacoes = await db.Cotacoes.CountAsync() + await db.CotacoesServico.CountAsync();
        var totalPedidos = await db.PedidosCompra.CountAsync();
        var totalOrdensServico = await db.OrdensServico.CountAsync();

        var assinaturasAtivas = await db.Assinaturas.CountAsync(a => a.Status == "active" || a.Status == "Ativa");
        var assinaturasCanceladas = await db.Assinaturas.CountAsync(a => a.Status == "canceled" || a.Status == "Cancelada");
        var assinaturasInadimplentes = await db.Assinaturas.CountAsync(a => a.Status == "past_due" || a.Status == "Inadimplente");
        var mrr = await db.Assinaturas.Where(a => a.Status == "active" || a.Status == "Ativa").SumAsync(a => (decimal?)a.Valor) ?? 0m;
        var empresasEmTeste = await db.Assinaturas.IgnoreQueryFilters()
            .CountAsync(a => a.Status == "trialing");
        var testesExpirados = await db.Assinaturas.IgnoreQueryFilters()
            .CountAsync(a => a.Status == "trial_expired");
        var totalTestesCriados = await db.Assinaturas.IgnoreQueryFilters()
            .CountAsync(a => a.TrialStartedAt.HasValue);
        var conversoesTeste = await db.Assinaturas.IgnoreQueryFilters()
            .CountAsync(a => a.TrialStartedAt.HasValue
                && (a.Status == "active" || a.Status == "Ativa"));
        var taxaConversao = totalTestesCriados > 0
            ? Math.Round((decimal)conversoesTeste / totalTestesCriados * 100m, 2)
            : 0m;

        var receitaPorPlano = await db.Faturas.IgnoreQueryFilters()
            .Where(f => f.Status == "Paga")
            .GroupBy(f => f.PlanoContratadoId)
            .Select(g => new
            {
                PlanoId = g.Key,
                ValorBruto = g.Sum(f => f.Valor),
                Taxas = g.Sum(f => f.TaxaGateway ?? 0m),
                ValorLiquido = g.Sum(f => f.ValorLiquido ?? (f.Valor - (f.TaxaGateway ?? 0m))),
                QuantidadePagamentos = g.Count()
            })
            .ToListAsync();
        var planoIds = receitaPorPlano.Where(r => r.PlanoId.HasValue).Select(r => r.PlanoId!.Value).Distinct().ToList();
        var planosReceita = await db.Planos.IgnoreQueryFilters()
            .Where(p => planoIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, p => p.Nome);
        var receitaPorPlanoResposta = receitaPorPlano.Select(r => new
        {
            planoId = r.PlanoId,
            plano = r.PlanoId.HasValue && planosReceita.TryGetValue(r.PlanoId.Value, out var nome)
                ? nome
                : "Plano não identificado",
            valorBruto = r.ValorBruto,
            taxas = r.Taxas,
            valorLiquido = r.ValorLiquido,
            quantidadePagamentos = r.QuantidadePagamentos
        }).ToList();
        var faturasPagas = db.Faturas.Where(f => f.Status == "Paga");
        var faturasPendentes = db.Faturas.Where(f => f.Status == "Pendente");
        var pagamentosConfirmados = await faturasPagas.CountAsync();
        var pagamentosPendentes = await faturasPendentes.CountAsync();
        var recebidoBruto = await faturasPagas.SumAsync(f => (decimal?)f.Valor) ?? 0m;
        var taxasGateway = await faturasPagas.SumAsync(f => (decimal?)f.TaxaGateway) ?? 0m;
        var reembolsos = await db.Faturas.SumAsync(f => (decimal?)f.ValorReembolso) ?? 0m;
        var recebidoLiquido = await faturasPagas.SumAsync(f => (decimal?)(f.ValorLiquido ?? (f.Valor - (f.TaxaGateway ?? 0m)))) ?? 0m;
        var valorPendente = await faturasPendentes.SumAsync(f => (decimal?)f.Valor) ?? 0m;
        var ultimos = await db.Tenants.Include(t => t.Plano).OrderByDescending(t => t.DataCriacao).Take(6).ToListAsync();

        return Ok(new
        {
            totalEmpresas,
            totalTenants = totalEmpresas,
            empresasAtivas,
            tenantsAtivos = empresasAtivas,
            empresasBloqueadas,
            tenantsBloqueados = empresasBloqueadas,
            empresasEmTeste,
            testesExpirados,
            taxaConversaoTestePercentual = taxaConversao,
            receitaPorPlano = receitaPorPlanoResposta,
            totalFiliais,
            totalUsuarios,
            totalProdutos,
            totalFornecedores,
            totalCotacoes,
            totalPedidos,
            totalOrdensServico,
            financeiro = new
            {
                assinaturasAtivas,
                assinaturasCanceladas,
                assinaturasInadimplentes,
                mrr,
                arr = mrr * 12m,
                pagamentosConfirmados,
                pagamentosPendentes,
                recebidoBruto,
                taxasGateway,
                reembolsos,
                recebidoLiquido = recebidoLiquido - reembolsos,
                valorPendente
            },
            ultimasEmpresas = ultimos.Select(ToDto).ToList(),
            ultimosTenants = ultimos.Select(ToDto).ToList(),
            statusPlataforma = "Operacional"
        });
    }

    [HttpGet("tenants")]
    public async Task<IActionResult> Tenants([FromQuery] string? q, [FromQuery] string? status)
    {
        var query = db.Tenants.Include(t => t.Plano).AsQueryable();
        if (!string.IsNullOrWhiteSpace(status)) query = query.Where(t => t.Status == status);
        if (!string.IsNullOrWhiteSpace(q))
        {
            var s = q.Trim().ToLower();
            query = query.Where(t => t.RazaoSocial.ToLower().Contains(s) || t.NomeFantasia.ToLower().Contains(s) || t.Cnpj.Contains(s));
        }
        return Ok((await query.OrderByDescending(t => t.DataCriacao).ToListAsync()).Select(ToDto));
    }

    [HttpGet("tenants/{id:guid}")]
    public async Task<IActionResult> TenantDetail(Guid id)
    {
        var t = await db.Tenants
            .Include(x => x.Plano)
            .Include(x => x.Usuarios)
            .Include(x => x.Filiais)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (t == null) return NotFound(new { erro = "Empresa nÃ£o encontrada." });

        return Ok(new
        {
            t.Id, t.Slug, t.RazaoSocial, t.NomeFantasia, t.Cnpj, t.Email, t.Telefone, t.Status, t.DataCriacao, t.DataExpiracao,
            t.ModuloContratado, t.VolumeUtilizacao, t.MensalidadeCalculada, t.DescontoComercial, t.AjusteManual, t.MensalidadeFinal,
            t.SituacaoFinanceira, t.DataInicioCobranca, t.ProximoVencimento,
            Plano = t.Plano == null ? null : new { t.Plano.Id, t.Plano.Nome, t.Plano.Mensalidade },
            Usuarios = t.Usuarios.Select(u => new { u.Id, u.Nome, u.Email, u.Perfil, u.Ativo, u.UltimoLogin }),
            Filiais = t.Filiais.Select(f => new { f.Id, f.Codigo, f.Nome, f.Cnpj, f.Ativa }),
        });
    }

    [HttpPut("tenants/{id:guid}/status")]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] UpdateTenantStatusRequest r)
    {
        if (r.Status is not ("Ativo" or "Bloqueado" or "Suspenso" or "Inativo" or "Encerrado" or "Pendente"))
            return BadRequest(new { erro = "Status inválido. Use Ativo, Bloqueado, Suspenso, Inativo, Encerrado ou Pendente." });
        var t = await db.Tenants.FindAsync(id);
        if (t == null) return NotFound(new { erro = "Empresa não encontrada." });
        var anterior = t.Status;
        t.Status = r.Status;

        db.HistoricosComerciaisTenant.Add(new HistoricoComercialTenant
        {
            TenantId = t.Id,
            TipoAlteracao = "Status",
            MensalidadeAnterior = t.MensalidadeFinal,
            MensalidadeCalculada = t.MensalidadeCalculada,
            DescontoAplicado = t.DescontoComercial,
            AjusteManual = t.AjusteManual,
            MensalidadeFinal = t.MensalidadeFinal,
            ModuloContratado = t.ModuloContratado,
            VolumeUtilizacao = t.VolumeUtilizacao,
            Justificativa = string.IsNullOrWhiteSpace(r.Motivo) ? $"Status alterado de {anterior} para {r.Status}" : r.Motivo.Trim(),
            AlteradoPor = User.Identity?.Name ?? "AdministradorGeral",
            NotificadoCliente = true
        });

        audit.Add("StatusEmpresaAlterado", "Tenant", t.Id.ToString(), new { de = anterior, para = r.Status, r.Motivo }, t.Id);
        await db.SaveChangesAsync();
        return Ok(new { mensagem = $"Status da empresa atualizado para {t.Status}.", status = t.Status });
    }

    [HttpPut("tenants/{id:guid}/slug")]
    public async Task<IActionResult> UpdateSlug(Guid id, [FromBody] UpdateTenantSlugRequest r)
    {
        var t = await db.Tenants.FindAsync(id);
        if (t == null) return NotFound(new { erro = "Empresa não encontrada." });

        var (valido, slugNorm, erroValidacao) = SlugHelper.ValidateSlug(r.Slug);
        if (!valido) return BadRequest(new { erro = erroValidacao });

        var emUso = await db.Tenants.IgnoreQueryFilters().AnyAsync(x => x.Id != id && x.Slug.ToLower() == slugNorm);
        if (emUso) return BadRequest(new { erro = $"O endereço '/{slugNorm}' já está sendo utilizado por outra empresa." });

        var slugAnterior = t.Slug;
        t.Slug = slugNorm;

        db.HistoricosComerciaisTenant.Add(new HistoricoComercialTenant
        {
            TenantId = t.Id,
            TipoAlteracao = "Slug",
            MensalidadeAnterior = t.MensalidadeFinal,
            MensalidadeCalculada = t.MensalidadeCalculada,
            DescontoAplicado = t.DescontoComercial,
            AjusteManual = t.AjusteManual,
            MensalidadeFinal = t.MensalidadeFinal,
            ModuloContratado = t.ModuloContratado,
            VolumeUtilizacao = t.VolumeUtilizacao,
            Justificativa = string.IsNullOrWhiteSpace(r.Justificativa) ? $"Slug alterado de '/{slugAnterior}' para '/{slugNorm}'" : r.Justificativa.Trim(),
            AlteradoPor = User.Identity?.Name ?? "AdministradorGeral",
            NotificadoCliente = true
        });

        audit.Add("SlugEmpresaAlterado", "Tenant", t.Id.ToString(), new { de = slugAnterior, para = slugNorm, r.Justificativa }, t.Id);
        await db.SaveChangesAsync();
        return Ok(new { mensagem = $"Endereço da empresa atualizado para '/{t.Slug}'.", slug = t.Slug });
    }

    [HttpDelete("tenants/{id:guid}")]
    public async Task<IActionResult> ExcluirEmpresa(Guid id)
    {
        var tenant = await db.Tenants.IgnoreQueryFilters().FirstOrDefaultAsync(t => t.Id == id);
        if (tenant == null)
            return NotFound(new { erro = "Empresa não encontrada no sistema." });

        var nomeFantasia = tenant.NomeFantasia ?? tenant.RazaoSocial;
        var cnpj = tenant.Cnpj;

        // Inicia transação única para garantir atomicidade total
        await using var tx = await db.Database.BeginTransactionAsync();
        try
        {
            // 1. Itens e Anexos de Cotação de Mercadorias
            await db.AnexosResposta.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.RespostaCotacaoItens.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.RespostasCotacao.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.AcessosFornecedor.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.CotacaoFornecedores.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.CotacaoItens.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();

            // 2. Pedidos de Compra (respeitando FK de produtos e fornecedores)
            await db.PedidoCompraItens.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.PedidosCompra.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();

            // 3. Cotações de Mercadorias
            await db.Cotacoes.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();

            // 4. Serviços e Ordens de Serviço
            await db.PropostaServicoEtapas.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.PropostasServico.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.AcessosFornecedorServico.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.OrdensServico.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.AtividadesServico.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.FornecedoresServico.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.AnexosServico.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.CotacoesServico.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();

            // 5. Transferências e Estoques
            await db.SolicitacaoTransferenciaItens.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.SolicitacoesTransferencia.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.EstoquesFilial.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.HistoricoPrecos.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();

            // 6. Catálogo de Produtos e Fornecedores
            await db.Produtos.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.Fornecedores.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();

            // 7. Financeiro, Precificação e Assinaturas
            await db.TransacoesPagamento.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.HistoricosComerciaisTenant.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.SolicitacoesAlteracaoPlano.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.Faturas.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.Assinaturas.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();

            // 8. Sincronização, Agentes e Logs
            await db.SincronizacaoErros.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.Sincronizacoes.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.Agentes.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.LogsAuditoria.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();

            // 9. Usuários e Tokens da Empresa (preservando o MasterEmail se porventura estivesse vinculado)
            var userIds = await db.Usuarios.IgnoreQueryFilters()
                .Where(u => u.TenantId == id)
                .Select(u => u.Id)
                .ToListAsync();

            if (userIds.Count > 0)
            {
                await db.RefreshTokens.IgnoreQueryFilters()
                    .Where(r => userIds.Contains(r.UsuarioId))
                    .ExecuteDeleteAsync();

                await db.Usuarios.IgnoreQueryFilters()
                    .Where(u => u.TenantId == id && u.Email != DatabaseResetService.MasterEmail)
                    .ExecuteDeleteAsync();
            }

            // 10. Filiais e Configurações
            await db.Filiais.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();
            await db.ConfiguracoesTenant.IgnoreQueryFilters().Where(x => x.TenantId == id).ExecuteDeleteAsync();

            // 11. O próprio Tenant
            await db.Tenants.IgnoreQueryFilters().Where(x => x.Id == id).ExecuteDeleteAsync();

            await tx.CommitAsync();

            audit.Add("EmpresaExcluida", "Tenant", id.ToString(), new { nomeFantasia, cnpj }, id);

            return Ok(new
            {
                sucesso = true,
                mensagem = $"A empresa '{nomeFantasia}' e todos os seus dados vinculados (produtos, estoque, fornecedores, cotações, pedidos, filiais e usuários) foram excluídos permanentemente com sucesso."
            });
        }
        catch (Exception ex)
        {
            await tx.RollbackAsync();
            return StatusCode(500, new { erro = $"Falha ao excluir a empresa: {ex.Message}" });
        }
    }

    // =========================================================================
    // SEÇÃO B / 4 / 8: Cadastro Completo de Empresa (Wizard em 5 Etapas)
    // =========================================================================
    [HttpGet("filiais")]
    public async Task<IActionResult> ListarFiliais()
    {
        var filiais = await db.Filiais
            .Include(f => f.Tenant)
            .OrderByDescending(f => f.DataCriacao)
            .Select(f => new
            {
                f.Id,
                f.TenantId,
                EmpresaNome = f.Tenant != null ? (f.Tenant.NomeFantasia ?? f.Tenant.RazaoSocial) : "Matriz",
                Codigo = f.Codigo ?? "",
                Nome = f.Nome ?? "",
                Cnpj = f.Cnpj ?? "",
                Cidade = f.Cidade ?? "",
                Uf = f.Uf ?? "",
                f.Ativa,
                f.DataCriacao
            })
            .ToListAsync();

        return Ok(filiais);
    }

    [HttpPost("tenants/{tenantId:guid}/filiais")]
    public async Task<IActionResult> CriarFilialParaTenant(Guid tenantId, [FromBody] CreateBranchRequest r)
    {
        var tenant = await db.Tenants.FindAsync(tenantId);
        if (tenant == null) return NotFound(new { erro = "Empresa não encontrada." });
        var (allowed, limitMessage) = await assinaturaService.ValidarLimiteAsync(tenantId, "Filial");
        if (!allowed) return BadRequest(new { erro = limitMessage });

        if (string.IsNullOrWhiteSpace(r.Nome))
            return BadRequest(new { erro = "O nome da filial é obrigatório." });

        var cnpjFilial = CnpjValidator.Clean(r.Cnpj);
        if (!string.IsNullOrWhiteSpace(cnpjFilial) && !CnpjValidator.IsValid(cnpjFilial))
            return BadRequest(new { erro = "CNPJ da filial inválido. O documento deve possuir exatamente 14 dígitos e dígitos verificadores válidos." });

        var codigo = string.IsNullOrWhiteSpace(r.Codigo) ? $"FIL-{Random.Shared.Next(10, 99)}" : r.Codigo.Trim().ToUpperInvariant();
        var filial = new Filial
        {
            TenantId = tenant.Id,
            Nome = r.Nome.Trim(),
            Codigo = codigo,
            Cnpj = cnpjFilial,
            Cidade = r.Cidade?.Trim() ?? string.Empty,
            Uf = r.Uf?.Trim()?.ToUpperInvariant() ?? string.Empty,
            Ativa = true
        };

        db.Filiais.Add(filial);
        audit.Add("FilialCriadaAdmin", "Filial", filial.Id.ToString(), new { filial.Nome, filial.Codigo }, tenant.Id);
        await db.SaveChangesAsync();

        return Ok(new
        {
            filial.Id,
            filial.TenantId,
            filial.Nome,
            filial.Codigo,
            filial.Cnpj,
            filial.Cidade,
            filial.Uf,
            filial.Ativa
        });
    }

    [HttpPut("filiais/{id:guid}")]
    [HttpPatch("filiais/{id:guid}")]
    public async Task<IActionResult> AtualizarFilial(Guid id, [FromBody] UpdateAdminFilialRequest r)
    {
        var filial = await db.Filiais
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(f => f.Id == id);

        if (filial == null)
            return NotFound(new { erro = "Filial não encontrada." });

        if (r.TenantId.HasValue)
        {
            var novoTenantExiste = await db.Tenants
                .IgnoreQueryFilters()
                .AnyAsync(t => t.Id == r.TenantId.Value);

            if (!novoTenantExiste)
                return BadRequest(new { erro = "A empresa informada para a filial não existe." });
        }

        if (r.Cnpj != null)
        {
            var cnpj = CnpjValidator.Clean(r.Cnpj);
            if (!string.IsNullOrWhiteSpace(cnpj) && !CnpjValidator.IsValid(cnpj))
                return BadRequest(new { erro = "CNPJ da filial inválido. O documento deve possuir exatamente 14 dígitos e dígitos verificadores válidos." });
        }

        if (r.Uf != null && !string.IsNullOrWhiteSpace(r.Uf) &&
            (r.Uf.Trim().Length != 2 || !r.Uf.Trim().All(char.IsLetter)))
            return BadRequest(new { erro = "A UF da filial deve possuir exatamente 2 letras." });

        if (r.Codigo != null && string.IsNullOrWhiteSpace(r.Codigo))
            return BadRequest(new { erro = "O código da filial não pode ser vazio." });

        if (r.Nome != null && string.IsNullOrWhiteSpace(r.Nome))
            return BadRequest(new { erro = "O nome da filial não pode ser vazio." });

        if (r.Email != null && !string.IsNullOrWhiteSpace(r.Email) &&
            (!System.Net.Mail.MailAddress.TryCreate(r.Email.Trim(), out var email) ||
             !string.Equals(email.Address, r.Email.Trim(), StringComparison.OrdinalIgnoreCase)))
            return BadRequest(new { erro = "E-mail da filial inválido." });

        var anterior = new
        {
            filial.TenantId,
            filial.Codigo,
            filial.Nome,
            filial.Cnpj,
            filial.Endereco,
            filial.Cidade,
            filial.Uf,
            filial.Telefone,
            filial.Email,
            filial.Responsavel,
            filial.Ativa
        };

        if (r.TenantId.HasValue) filial.TenantId = r.TenantId.Value;
        if (r.Codigo != null) filial.Codigo = r.Codigo.Trim().ToUpperInvariant();
        if (r.Nome != null) filial.Nome = r.Nome.Trim();
        if (r.Cnpj != null) filial.Cnpj = CnpjValidator.Clean(r.Cnpj);
        if (r.Endereco != null) filial.Endereco = r.Endereco.Trim();
        if (r.Cidade != null) filial.Cidade = r.Cidade.Trim();
        if (r.Uf != null) filial.Uf = r.Uf.Trim().ToUpperInvariant();
        if (r.Telefone != null) filial.Telefone = r.Telefone.Trim();
        if (r.Email != null) filial.Email = r.Email.Trim().ToLowerInvariant();
        if (r.Responsavel != null) filial.Responsavel = r.Responsavel.Trim();
        if (r.Ativa.HasValue) filial.Ativa = r.Ativa.Value;
        filial.DataAtualizacao = DateTime.UtcNow;

        audit.Add("FilialAtualizadaAdmin", "Filial", filial.Id.ToString(), new
        {
            anterior,
            atual = new
            {
                filial.TenantId,
                filial.Codigo,
                filial.Nome,
                filial.Cnpj,
                filial.Endereco,
                filial.Cidade,
                filial.Uf,
                filial.Telefone,
                filial.Email,
                filial.Responsavel,
                filial.Ativa
            },
            Motivo = r.Motivo,
            Resultado = "Sucesso"
        }, filial.TenantId);

        await db.SaveChangesAsync();

        return Ok(new
        {
            filial.Id,
            filial.TenantId,
            filial.Nome,
            filial.Codigo,
            filial.Cnpj,
            filial.Endereco,
            filial.Cidade,
            filial.Uf,
            filial.Telefone,
            filial.Email,
            filial.Responsavel,
            filial.Ativa
        });
    }

    // =========================================================================
    // SEÃ‡ÃƒO E: UsuÃ¡rios e Acessos de Clientes
    // =========================================================================
    [HttpGet("usuarios")]
    public async Task<IActionResult> ListarUsuarios()
    {
        var usuarios = await db.Usuarios
            .Include(u => u.Tenant)
            .OrderByDescending(u => u.DataCriacao)
            .Select(u => new
            {
                u.Id,
                u.TenantId,
                EmpresaNome = u.Tenant != null ? u.Tenant.NomeFantasia : "Plataforma SaaS",
                u.Nome,
                u.Email,
                u.Perfil,
                u.Ativo,
                u.UltimoLogin,
                u.DataCriacao
            })
            .ToListAsync();

        return Ok(usuarios);
    }

    [HttpPost("tenants/{tenantId:guid}/usuarios")]
    public async Task<IActionResult> CriarUsuarioParaTenant(Guid tenantId, [FromBody] CreateUserRequest r)
    {
        var tenant = await db.Tenants.FindAsync(tenantId);
        if (tenant == null) return NotFound(new { erro = "Empresa nÃ£o encontrada." });
        var (allowed, limitMessage) = await assinaturaService.ValidarLimiteAsync(tenantId, "Usuario");
        if (!allowed) return BadRequest(new { erro = limitMessage });

        if (string.IsNullOrWhiteSpace(r.Email) || !r.Email.Contains('@'))
            return BadRequest(new { erro = "E-mail de acesso invÃ¡lido." });

        var email = r.Email.Trim().ToLowerInvariant();
        if (await db.Usuarios.AnyAsync(u => u.Email.ToLower() == email))
            return BadRequest(new { erro = $"JÃ¡ existe um usuÃ¡rio cadastrado com o e-mail '{email}'." });

        var senhaTexto = string.IsNullOrWhiteSpace(r.Senha)
            ? $"Nexo#{Random.Shared.Next(1000, 9999)}!"
            : r.Senha.Trim();

        var usuario = new Usuario
        {
            TenantId = tenant.Id,
            Nome = string.IsNullOrWhiteSpace(r.Nome) ? "UsuÃ¡rio da Loja" : r.Nome.Trim(),
            Email = email,
            SenhaHash = BCrypt.Net.BCrypt.HashPassword(senhaTexto),
            Perfil = string.IsNullOrWhiteSpace(r.Perfil) ? "TenantAdmin" : r.Perfil.Trim(),
            Ativo = true
        };

        db.Usuarios.Add(usuario);
        audit.Add("UsuarioCriadoAdmin", "Usuario", usuario.Id.ToString(), new { usuario.Email, usuario.Perfil }, tenant.Id);
        await db.SaveChangesAsync();

        return Ok(new
        {
            usuario.Id,
            usuario.TenantId,
            usuario.Nome,
            usuario.Email,
            usuario.Perfil,
            SenhaInicial = senhaTexto
        });
    }

    [HttpPut("usuarios/{userId:guid}/status")]
    public async Task<IActionResult> AlterarStatusUsuario(Guid userId, [FromBody] UpdateTenantStatusRequest r)
    {
        var usuario = await db.Usuarios.FindAsync(userId);
        if (usuario == null) return NotFound(new { erro = "UsuÃ¡rio nÃ£o encontrado." });

        if (usuario.Perfil == "PlatformAdmin" || usuario.Perfil == "AdministradorGeral")
            return BadRequest(new { erro = "O usuário administrador principal da plataforma não pode ser desativado." });

        usuario.Ativo = r.Status.Equals("Ativo", StringComparison.OrdinalIgnoreCase);
        audit.Add("StatusUsuarioAlteradoAdmin", "Usuario", usuario.Id.ToString(), new { usuario.Email, usuario.Ativo }, usuario.TenantId);
        await db.SaveChangesAsync();

        return Ok(new { mensagem = $"Status do usuÃ¡rio '{usuario.Email}' atualizado para {(usuario.Ativo ? "Ativo" : "Inativo")}." });
    }

    [HttpPost("usuarios/{userId:guid}/resetar-senha")]
    public async Task<IActionResult> ResetarSenhaUsuario(Guid userId)
    {
        var usuario = await db.Usuarios.FindAsync(userId);
        if (usuario == null) return NotFound(new { erro = "UsuÃ¡rio nÃ£o encontrado." });

        var novaSenhaTexto = $"Nexo#{Random.Shared.Next(1000, 9999)}!";
        usuario.SenhaHash = BCrypt.Net.BCrypt.HashPassword(novaSenhaTexto);
        usuario.BloqueadoAte = null;
        usuario.FalhasLogin = 0;

        audit.Add("SenhaResetadaAdmin", "Usuario", usuario.Id.ToString(), new { usuario.Email }, usuario.TenantId);
        await db.SaveChangesAsync();

        return Ok(new
        {
            usuario.Id,
            usuario.Email,
            NovaSenhaTemporaria = novaSenhaTexto,
            mensagem = $"Senha redefinida com sucesso para o usuÃ¡rio '{usuario.Email}'."
        });
    }

    // =========================================================================
    // SEÇÃO G: Planos Comerciais
    // =========================================================================
    [HttpGet("plans")]
    [AllowAnonymous]
    public async Task<IActionResult> Plans() => Ok(await db.Planos.OrderBy(p => p.Mensalidade).ToListAsync());

    [HttpPost("plans")]
    public async Task<IActionResult> CreatePlan([FromBody] CreatePlanRequest r)
    {
        if (string.IsNullOrWhiteSpace(r.Nome) || r.Mensalidade < 0 || r.MaxUsuarios < 1) return BadRequest(new { erro = "Nome, mensalidade e limite de usuÃ¡rios vÃ¡lidos sÃ£o obrigatÃ³rios." });
        var p = new Plano
        {
            Nome = r.Nome.Trim(),
            Mensalidade = r.Mensalidade,
            MaxUsuarios = r.MaxUsuarios,
            MaxFiliais = r.MaxFiliais,
            MaxFornecedores = r.MaxFornecedores,
            MaxCotacoesMes = r.MaxCotacoesMes,
            RecursosJson = string.IsNullOrWhiteSpace(r.RecursosJson) ? "{}" : r.RecursosJson
        };
        db.Planos.Add(p);
        audit.Add("PlanoCriado", "Plano", p.Id.ToString(), new { p.Nome, p.Mensalidade });
        await db.SaveChangesAsync();
        return Ok(p);
    }

    [HttpPut("plans/{id:guid}")]
    public async Task<IActionResult> UpdatePlan(Guid id, [FromBody] PlanAdminRequest r)
    {
        if (string.IsNullOrWhiteSpace(r.Nome) || r.Nome.Length > 100
            || r.Mensalidade <= 0m || r.PrecoAnual < 0m || r.DiasTeste < 0
            || r.MaxUsuarios < 1 || r.MaxFiliais < 0 || r.MaxProdutos < 0
            || r.MaxFornecedores < 0 || r.MaxCotacoesMes < 0 || r.DiasToleranciaInadimplencia < 0)
            return BadRequest(new { erro = "Os limites, preços e nome do plano devem ser válidos." });
        try { using var _ = JsonDocument.Parse(r.RecursosJson); }
        catch (JsonException) { return BadRequest(new { erro = "RecursosJson deve conter JSON válido." }); }

        var plan = await db.Planos.FirstOrDefaultAsync(p => p.Id == id);
        if (plan == null) return NotFound(new { erro = "Plano não encontrado." });
        var before = new { plan.Nome, plan.Mensalidade, plan.PrecoAnual, plan.Ativo };
        plan.Nome = r.Nome.Trim();
        plan.Mensalidade = r.Mensalidade;
        plan.PrecoAnual = r.PrecoAnual;
        plan.DiasTeste = r.DiasTeste;
        plan.MaxUsuarios = r.MaxUsuarios;
        plan.MaxFiliais = r.MaxFiliais;
        plan.MaxProdutos = r.MaxProdutos;
        plan.MaxFornecedores = r.MaxFornecedores;
        plan.MaxCotacoesMes = r.MaxCotacoesMes;
        plan.PermiteOrdensServico = r.PermiteOrdensServico;
        plan.PermiteRelatoriosAvancados = r.PermiteRelatoriosAvancados;
        plan.PermiteAssistenteVirtual = r.PermiteAssistenteVirtual;
        plan.VisivelLandingPage = r.VisivelLandingPage;
        plan.DiasToleranciaInadimplencia = r.DiasToleranciaInadimplencia;
        plan.RecursosJson = r.RecursosJson;
        plan.Ativo = r.Ativo;
        audit.Add("PlanoAtualizado", "Plano", plan.Id.ToString(), new { antes = before, depois = new { plan.Nome, plan.Mensalidade, plan.PrecoAnual, plan.Ativo } });
        await db.SaveChangesAsync();
        return Ok(plan);
    }

    // =========================================================================
    // SEÇÃO H: Manutenção e Reset Operacional do Ambiente
    // =========================================================================
    [HttpPost("system/reset-operational-data")]
    public async Task<IActionResult> ResetOperationalData([FromQuery] bool force = false)
    {
        var relatorio = await resetService.ExecutarResetOperacionalAsync(force);
        if (!relatorio.Sucesso)
            return BadRequest(relatorio);

        audit.Add("ResetOperacionalExecutado", "Sistema", "Global", new { relatorio.TotalRegistrosRemovidos, relatorio.UsuarioPreservado });
        return Ok(relatorio);
    }

    // =========================================================================
    // SEÇÃO I: Precificação Dinâmica SaaS (R$ 50,00 a R$ 250,00) & Comercial
    // =========================================================================
    [HttpGet("precificacao/config")]
    public async Task<IActionResult> ObterConfigPrecificacao()
    {
        var cfg = await precificacaoService.ObterConfiguracaoAtivaAsync();
        return Ok(cfg);
    }

    [HttpGet("precificacao/versoes")]
    public async Task<IActionResult> ListarVersoesPrecificacao()
    {
        var versoes = await precificacaoService.ListarVersoesConfiguracaoAsync();
        return Ok(versoes);
    }

    [HttpPut("precificacao/config")]
    public async Task<IActionResult> AtualizarConfigPrecificacao([FromBody] AtualizarConfiguracaoPrecificacaoRequest req)
    {
        try
        {
            var usuarioAdmin = User.Identity?.Name ?? "AdministradorGeral";
            var nova = await precificacaoService.AtualizarConfiguracaoAsync(req, usuarioAdmin);
            return Ok(nova);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { erro = ex.Message });
        }
    }

    [HttpPost("precificacao/simular")]
    public async Task<IActionResult> SimularPrecificacao([FromBody] SimulacaoPrecificacaoRequest req)
    {
        var resultado = await precificacaoService.SimularAsync(req);
        return Ok(resultado);
    }

    [HttpGet("precificacao/tenants")]
    public async Task<IActionResult> ListarPrecificacaoTenants()
    {
        var lista = await precificacaoService.ListarPrecificacaoTodosTenantsAsync();
        return Ok(lista);
    }

    [HttpGet("precificacao/tenants/{tenantId:guid}")]
    public async Task<IActionResult> ObterPrecificacaoTenant(Guid tenantId)
    {
        try
        {
            var det = await precificacaoService.ObterPrecificacaoTenantAsync(tenantId);
            return Ok(det);
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(new { erro = ex.Message });
        }
    }

    [HttpPut("precificacao/tenants/{tenantId:guid}")]
    public async Task<IActionResult> AplicarPrecificacaoTenant(Guid tenantId, [FromBody] AplicarPrecificacaoTenantRequest req)
    {
        try
        {
            var usuarioAdmin = User.Identity?.Name ?? "AdministradorGeral";
            var atualizado = await precificacaoService.AplicarPrecificacaoTenantAsync(tenantId, req, usuarioAdmin);
            return Ok(atualizado);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { erro = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(new { erro = ex.Message });
        }
    }

    [HttpGet("precificacao/tenants/{tenantId:guid}/historico")]
    public async Task<IActionResult> ListarHistoricoComercial(Guid tenantId)
    {
        var hist = await precificacaoService.ListarHistoricoComercialAsync(tenantId);
        return Ok(hist);
    }

    [HttpGet("precificacao/solicitacoes")]
    public async Task<IActionResult> ListarSolicitacoesAlteracaoPlano()
    {
        var solicitacoes = await db.SolicitacoesAlteracaoPlano.IgnoreQueryFilters()
            .Include(s => s.Tenant)
            .OrderByDescending(s => s.DataCriacao)
            .Select(s => new
            {
                s.Id,
                s.TenantId,
                EmpresaNome = s.Tenant != null ? s.Tenant.NomeFantasia : "",
                EmpresaSlug = s.Tenant != null ? s.Tenant.Slug : "",
                s.SolicitadoPorNome,
                s.ModuloAtual,
                s.ModuloSolicitado,
                s.ObservacoesCliente,
                s.Status,
                s.RespostaAdmin,
                s.AnalisadoPor,
                s.AnalisadoEm,
                s.DataCriacao
            })
            .ToListAsync();
        return Ok(solicitacoes);
    }

    [HttpPost("precificacao/solicitacoes/{id:guid}/responder")]
    public async Task<IActionResult> ResponderSolicitacaoPlano(Guid id, [FromBody] ResponderSolicitacaoPlanoRequest req)
    {
        var sol = await db.SolicitacoesAlteracaoPlano.IgnoreQueryFilters().FirstOrDefaultAsync(s => s.Id == id);
        if (sol == null) return NotFound(new { erro = "Solicitação não encontrada." });

        var usuarioAdmin = User.Identity?.Name ?? "AdministradorGeral";
        sol.Status = req.Aprovar ? "Aprovada" : "Recusada";
        sol.RespostaAdmin = req.RespostaAdmin?.Trim() ?? (req.Aprovar ? "Solicitação aprovada pelo Administrador Geral." : "Solicitação recusada.");
        sol.AnalisadoPor = usuarioAdmin;
        sol.AnalisadoEm = DateTime.UtcNow;

        if (req.Aprovar)
        {
            var t = await db.Tenants.IgnoreQueryFilters().FirstOrDefaultAsync(x => x.Id == sol.TenantId);
            if (t != null)
            {
                await precificacaoService.AplicarPrecificacaoTenantAsync(t.Id, new AplicarPrecificacaoTenantRequest(
                    ModuloContratado: sol.ModuloSolicitado,
                    VolumeUtilizacao: t.VolumeUtilizacao,
                    Desconto: t.DescontoComercial,
                    AjusteManual: t.AjusteManual,
                    Justificativa: $"Aprovação de solicitação do cliente para módulo '{sol.ModuloSolicitado}'. {sol.RespostaAdmin}"
                ), usuarioAdmin);
            }
        }

        await db.SaveChangesAsync();
        return Ok(new { mensagem = $"Solicitação {sol.Status.ToLower()} com sucesso.", status = sol.Status });
    }
}
