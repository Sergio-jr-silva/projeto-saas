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
public class AdminController(NexoDbContext db, IAuditService audit, DatabaseResetService resetService, IPrecificacaoService precificacaoService) : ControllerBase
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
        var totalSincronizadores = await db.Agentes.CountAsync(a => !a.Revogado);
        var sincronizadoresOnline = await db.Agentes.CountAsync(a => a.Status == "Online" && !a.Revogado);
        var sincronizadoresOffline = await db.Agentes.CountAsync(a => a.Status != "Online" && a.Status != "PendenteAtivacao" && !a.Revogado);
        var sincronizadoresPendentes = await db.Agentes.CountAsync(a => a.Status == "PendenteAtivacao" && !a.Revogado);
        var totalUsuarios = await db.Usuarios.CountAsync(u => u.TenantId != null);

        var totalProdutos = await db.Produtos.CountAsync();
        var totalFornecedores = await db.Fornecedores.CountAsync();
        var totalCotacoes = await db.Cotacoes.CountAsync() + await db.CotacoesServico.CountAsync();
        var totalPedidos = await db.PedidosCompra.CountAsync();
        var totalOrdensServico = await db.OrdensServico.CountAsync();

        var mrr = await db.Assinaturas.Where(a => a.Status == "Ativa" || a.Status == "Teste").SumAsync(a => (decimal?)a.Valor) ?? 0;
        var ultimos = await db.Tenants.Include(t => t.Plano).OrderByDescending(t => t.DataCriacao).Take(6).ToListAsync();

        var falhas = await db.SincronizacaoErros
            .OrderByDescending(e => e.DataCriacao)
            .Take(5)
            .Select(e => new FalhaSincronizacaoRecenteDto(e.Id, "Empresa", e.Origem, e.Mensagem, e.DataCriacao))
            .ToListAsync();

        var pendenciasSinc = await ObterEmpresasPendentesSincronizacaoAsync();

        return Ok(new
        {
            totalEmpresas,
            totalTenants = totalEmpresas,
            empresasAtivas,
            tenantsAtivos = empresasAtivas,
            empresasBloqueadas,
            tenantsBloqueados = empresasBloqueadas,
            totalFiliais,
            totalSincronizadores,
            sincronizadoresOnline,
            sincronizadoresOffline,
            sincronizadoresPendentes,
            totalUsuarios,
            totalProdutos,
            totalFornecedores,
            totalCotacoes,
            totalPedidos,
            totalOrdensServico,
            mrrEstimado = mrr,
            ultimasEmpresas = ultimos.Select(ToDto).ToList(),
            ultimosTenants = ultimos.Select(ToDto).ToList(),
            falhasRecentes = falhas,
            empresasPendentesSincronizacao = pendenciasSinc,
            statusPlataforma = "Operacional"
        });
    }

    [HttpGet("sincronizacao/pendencias")]
    public async Task<IActionResult> ObterPendenciasSincronizacao()
    {
        var pendencias = await ObterEmpresasPendentesSincronizacaoAsync();
        return Ok(pendencias);
    }

    private async Task<List<EmpresaPendenteSincronizacaoDto>> ObterEmpresasPendentesSincronizacaoAsync()
    {
        var tenants = await db.Tenants
            .Include(t => t.Filiais)
            .OrderBy(t => t.NomeFantasia)
            .ToListAsync();

        var agentes = await db.Agentes.ToListAsync();
        var erros = await db.SincronizacaoErros
            .OrderByDescending(e => e.DataCriacao)
            .Take(100)
            .ToListAsync();

        var listaPendencias = new List<EmpresaPendenteSincronizacaoDto>();

        foreach (var t in tenants)
        {
            var filiais = t.Filiais != null && t.Filiais.Count > 0
                ? t.Filiais.ToList()
                : new List<Filial> { new Filial { TenantId = t.Id, Codigo = "001", Nome = "Matriz", Cnpj = t.Cnpj } };

            foreach (var f in filiais)
            {
                var ag = agentes.FirstOrDefault(a => a.TenantId == t.Id && (a.FilialId == f.Id || a.FilialId == null));
                var ultimoErro = erros.FirstOrDefault(e => e.TenantId == t.Id)?.Mensagem;
                var totalProds = await db.Produtos.CountAsync(p => p.TenantId == t.Id);

                string statusSinc;
                DateTime? ultimaComunicacao = ag?.UltimoHeartbeat ?? ag?.UltimaSincronizacao;
                string motivo;

                if (ag == null || f.TokenRevogado)
                {
                    statusSinc = "Aguardando ativação";
                    motivo = "Sincronizador SINc ainda não foi ativado ou vinculado";
                }
                else if (ag.Status == "PendenteAtivacao" || (ag.UltimoHeartbeat == null && ag.UltimaSincronizacao == null))
                {
                    statusSinc = ag.CodigoAtivacaoUsado ? "Nunca sincronizada" : "Aguardando ativação";
                    motivo = ag.CodigoAtivacaoUsado 
                        ? "Agente vinculado mas nenhuma sincronização inicial realizada"
                        : "Aguardando ativação no aplicativo SINc local";
                }
                else if (totalProds == 0)
                {
                    if (!string.IsNullOrWhiteSpace(ultimoErro))
                    {
                        statusSinc = "Sincronização inicial com falha";
                        motivo = $"Falha no envio da carga inicial: {ultimoErro}";
                    }
                    else
                    {
                        statusSinc = "Sincronização inicial em andamento";
                        motivo = "Agente comunicando, aguardando conclusão do envio dos produtos";
                    }
                }
                else
                {
                    // Sincronização inicial concluída com sucesso!
                    continue;
                }

                listaPendencias.Add(new EmpresaPendenteSincronizacaoDto(
                    TenantId: t.Id,
                    NomeEmpresa: t.NomeFantasia ?? t.RazaoSocial,
                    Cnpj: t.Cnpj ?? "",
                    FilialNome: f.Nome,
                    FilialCodigo: f.Codigo,
                    StatusSincronizacao: statusSinc,
                    UltimaComunicacao: ultimaComunicacao,
                    MotivoPendencia: motivo
                ));
            }
        }

        return listaPendencias;
    }

    // =========================================================================
    // SEÃ‡ÃƒO B: GestÃ£o de Empresas (Tenants)
    // =========================================================================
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
            .Include(x => x.Agentes)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (t == null) return NotFound(new { erro = "Empresa nÃ£o encontrada." });

        return Ok(new
        {
            t.Id, t.Slug, t.RazaoSocial, t.NomeFantasia, t.Cnpj, t.Email, t.Telefone, t.Status, t.DataCriacao, t.DataExpiracao,
            t.ModuloContratado, t.VolumeUtilizacao, t.MensalidadeCalculada, t.DescontoComercial, t.AjusteManual, t.MensalidadeFinal,
            t.SituacaoFinanceira, t.DataInicioCobranca, t.ProximoVencimento,
            Plano = t.Plano == null ? null : new { t.Plano.Id, t.Plano.Nome, t.Plano.Mensalidade },
            Usuarios = t.Usuarios.Select(u => new { u.Id, u.Nome, u.Email, u.Perfil, u.Ativo, u.UltimoLogin }),
            Filiais = t.Filiais.Select(f => new { f.Id, f.Codigo, f.Nome, f.Cnpj, f.Token, f.TokenRevogado, f.Ativa }),
            Agentes = t.Agentes.Select(a => new { a.Id, a.Nome, a.Status, a.TipoBanco, a.Versao, a.UltimoHeartbeat, a.UltimaSincronizacao, a.Revogado })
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
    [HttpPost("empresas/cadastro-completo")]
    public async Task<IActionResult> CadastrarEmpresaCompleta([FromBody] CadastroCompletoEmpresaRequest r)
    {
        // 1. Validações básicas
        if (string.IsNullOrWhiteSpace(r.RazaoSocial))
            return BadRequest(new { erro = "A Razão Social da empresa é obrigatória." });

        var cnpjLimpo = CnpjValidator.Clean(r.Cnpj);
        if (!CnpjValidator.IsValid(cnpjLimpo))
            return BadRequest(new { erro = "O CNPJ informado é inválido. O documento deve possuir exatamente 14 dígitos e dígitos verificadores válidos." });

        if (await db.Tenants.AnyAsync(t => t.Cnpj == cnpjLimpo))
            return BadRequest(new { erro = $"Já existe uma empresa cadastrada com o CNPJ {r.Cnpj}." });

        if (string.IsNullOrWhiteSpace(r.EmailLogin) || !r.EmailLogin.Contains('@'))
            return BadRequest(new { erro = "Informe um e-mail de acesso válido para o cliente." });

        var emailCliente = r.EmailLogin.Trim().ToLowerInvariant();
        if (await db.Usuarios.AnyAsync(u => u.Email.ToLower() == emailCliente))
            return BadRequest(new { erro = $"Já existe um usuário no sistema com o e-mail '{emailCliente}'." });

        // 1.1 Resolução e validação do Slug da empresa
        string slugFinal;
        if (!string.IsNullOrWhiteSpace(r.Slug))
        {
            var (valido, slugNorm, erroSlug) = SlugHelper.ValidateSlug(r.Slug);
            if (!valido) return BadRequest(new { erro = erroSlug });
            if (await db.Tenants.IgnoreQueryFilters().AnyAsync(x => x.Slug.ToLower() == slugNorm))
                return BadRequest(new { erro = $"O endereço '/{slugNorm}' já está sendo utilizado por outra empresa." });
            slugFinal = slugNorm;
        }
        else
        {
            var baseSlug = SlugHelper.NormalizeSlug(!string.IsNullOrWhiteSpace(r.NomeFantasia) ? r.NomeFantasia : r.RazaoSocial);
            if (string.IsNullOrWhiteSpace(baseSlug) || SlugHelper.IsReservedSlug(baseSlug) || baseSlug.Length < 2)
                baseSlug = $"empresa-{cnpjLimpo[..8]}";
            slugFinal = baseSlug;
            int suffix = 2;
            while (await db.Tenants.IgnoreQueryFilters().AnyAsync(x => x.Slug.ToLower() == slugFinal))
            {
                slugFinal = $"{baseSlug}-{suffix++}";
            }
        }

        // 2. Criação do Tenant (Empresa) com Precificação Dinâmica Inicial
        Guid? planoValidoId = null;
        Plano? plano = null;
        if (r.PlanoId.HasValue)
        {
            plano = await db.Planos.FindAsync(r.PlanoId.Value);
            if (plano != null) planoValidoId = plano.Id;
        }
        plano ??= await db.Planos.Where(p => p.Ativo).OrderBy(p => p.Mensalidade).FirstOrDefaultAsync();
        planoValidoId = plano?.Id;

        var simInicial = await precificacaoService.SimularAsync(new SimulacaoPrecificacaoRequest(
            QuantidadeProdutos: 0,
            QuantidadeFiliais: 1,
            QuantidadeUsuarios: 1,
            QuantidadeSincronizadores: 1,
            VolumeUtilizacao: "Baixo",
            ModuloContratado: string.IsNullOrWhiteSpace(r.ModuloContratado) ? "Basico" : r.ModuloContratado,
            Desconto: r.DescontoComercial ?? 0m,
            AjusteManual: r.AjusteManual ?? 0m
        ));

        var tenant = new Tenant
        {
            Slug = slugFinal,
            RazaoSocial = r.RazaoSocial.Trim(),
            NomeFantasia = string.IsNullOrWhiteSpace(r.NomeFantasia) ? r.RazaoSocial.Trim() : r.NomeFantasia.Trim(),
            Cnpj = cnpjLimpo,
            Email = string.IsNullOrWhiteSpace(r.Email) ? emailCliente : r.Email.Trim().ToLowerInvariant(),
            Telefone = r.Telefone?.Trim() ?? string.Empty,
            Status = "Ativo",
            PlanoId = planoValidoId,
            ModuloContratado = simInicial.ModuloCodigo,
            VolumeUtilizacao = "Baixo",
            MensalidadeCalculada = simInicial.MensalidadeCalculada,
            DescontoComercial = simInicial.Desconto,
            AjusteManual = simInicial.AjusteManual,
            MensalidadeFinal = simInicial.MensalidadeFinal,
            JustificativaPreco = string.IsNullOrWhiteSpace(r.JustificativaPreco) ? "Implantação inicial SaaS" : r.JustificativaPreco.Trim(),
            DataInicioCobranca = DateTime.UtcNow,
            ProximoVencimento = DateTime.UtcNow.AddDays(30),
            SituacaoFinanceira = "Regular"
        };
        db.Tenants.Add(tenant);

        // 3. Criação da Filial Inicial (Matriz)
        var tokenFilial = $"FLK-{Guid.NewGuid():N}"[..24].ToUpperInvariant();
        var filial = new Filial
        {
            TenantId = tenant.Id,
            Nome = string.IsNullOrWhiteSpace(r.NomeFilial) ? "Matriz" : r.NomeFilial.Trim(),
            Codigo = string.IsNullOrWhiteSpace(r.CodigoFilial) ? "001" : r.CodigoFilial.Trim(),
            Cnpj = string.IsNullOrWhiteSpace(r.CnpjFilial) ? cnpjLimpo : new string(r.CnpjFilial.Where(char.IsDigit).ToArray()),
            Ativa = true,
            Token = tokenFilial,
            TokenGeradoEm = DateTime.UtcNow,
            TokenRevogado = false
        };
        db.Filiais.Add(filial);

        // 3.1 Configuração Fiscal e Parâmetros Padrão da Empresa
        db.ConfiguracoesTenant.Add(new ConfiguracaoTenant
        {
            TenantId = tenant.Id,
            Uf = "SP",
            RegimeTributario = "LucroReal",
            CreditaIcms = true,
            CreditaIpi = true,
            PercCreditoPisCofins = 0.0925m,
            LeadTimePadraoDias = 3,
            DiasSeguranca = 5,
            DiasCobertura = 30,
            ValidadeCotacaoDias = 3
        });

        // 4. Assinatura Mensal Dinâmica
        if (plano != null)
        {
            db.Assinaturas.Add(new Assinatura
            {
                TenantId = tenant.Id,
                PlanoId = plano.Id,
                Status = "Ativa",
                DataInicio = DateTime.UtcNow,
                DataFim = DateTime.UtcNow.AddDays(30),
                DataRenovacao = DateTime.UtcNow.AddDays(30),
                Valor = tenant.MensalidadeFinal,
                Ciclo = "Mensal"
            });
        }

        db.HistoricosComerciaisTenant.Add(new HistoricoComercialTenant
        {
            TenantId = tenant.Id,
            TipoAlteracao = "Precificacao",
            MensalidadeAnterior = 0m,
            MensalidadeCalculada = tenant.MensalidadeCalculada,
            DescontoAplicado = tenant.DescontoComercial,
            AjusteManual = tenant.AjusteManual,
            MensalidadeFinal = tenant.MensalidadeFinal,
            ModuloContratado = tenant.ModuloContratado,
            VolumeUtilizacao = tenant.VolumeUtilizacao,
            Justificativa = tenant.JustificativaPreco,
            AlteradoPor = User.Identity?.Name ?? "AdministradorGeral",
            NotificadoCliente = true,
            VersaoTabelaPrecos = simInicial.VersaoTabela
        });

        // 5. CriaÃ§Ã£o do Acesso Inicial do Cliente (UsuÃ¡rio)
        var senhaTexto = string.IsNullOrWhiteSpace(r.SenhaInicial)
            ? $"Nexo#{Random.Shared.Next(1000, 9999)}!"
            : r.SenhaInicial.Trim();

        var usuario = new Usuario
        {
            TenantId = tenant.Id,
            FilialId = filial.Id,
            Nome = string.IsNullOrWhiteSpace(r.ResponsavelNome) ? "Administrador da Loja" : r.ResponsavelNome.Trim(),
            Email = emailCliente,
            SenhaHash = BCrypt.Net.BCrypt.HashPassword(senhaTexto),
            Perfil = string.IsNullOrWhiteSpace(r.PerfilAcesso) ? "TenantAdmin" : r.PerfilAcesso.Trim(),
            Ativo = true
        };
        db.Usuarios.Add(usuario);

        // 6. ConfiguraÃ§Ã£o do Agente SINc e CÃ³digo de AtivaÃ§Ã£o
        Agente? agente = null;
        string? rawCode = null;
        DateTime? expiraEm = null;

        if (r.GerarCodigoAtivacao)
        {
            rawCode = $"ACTV-{Secrets.AccessCode()[..9]}";
            var codeHash = Secrets.Sha256Hex(Secrets.NormalizeCode(rawCode));
            expiraEm = DateTime.UtcNow.AddHours(48);

            var tipoBanco = string.Equals(r.TipoBanco, "PostgreSQL", StringComparison.OrdinalIgnoreCase) ? "PostgreSQL" : "Firebird";
            var bancoConfig = new
            {
                tipo = tipoBanco,
                host = string.IsNullOrWhiteSpace(r.HostBanco) ? "127.0.0.1" : r.HostBanco.Trim(),
                porta = r.PortaBanco > 0 ? r.PortaBanco : (tipoBanco == "Firebird" ? 3050 : 5432),
                caminhoOuBanco = string.IsNullOrWhiteSpace(r.CaminhoBanco)
                    ? (tipoBanco == "Firebird" ? @"C:\DATACASH\DADOS\BM.FDB" : "sistema_comercial")
                    : r.CaminhoBanco.Trim(),
                usuario = string.IsNullOrWhiteSpace(r.UsuarioBanco)
                    ? (tipoBanco == "Firebird" ? "SYSDBA" : "postgres")
                    : r.UsuarioBanco.Trim(),
                senha = r.SenhaBanco ?? string.Empty,
                charset = string.IsNullOrWhiteSpace(r.CharsetBanco) ? "NONE" : r.CharsetBanco.Trim(),
                dialeto = 3
            };

            agente = new Agente
            {
                TenantId = tenant.Id,
                FilialId = filial.Id,
                Nome = $"{tenant.NomeFantasia} - Sincronizador Matriz",
                Status = "PendenteAtivacao",
                TipoBanco = tipoBanco,
                BancoConfigJson = JsonSerializer.Serialize(bancoConfig),
                CodigoAtivacaoHash = codeHash,
                CodigoAtivacaoExpiracao = expiraEm,
                CodigoAtivacaoUsado = false,
                IntervaloEstoqueMin = 5,
                IntervaloProdutosMin = 30,
                IntervaloFornecedoresMin = 30,
                IntervaloHeartbeatSeg = 60
            };
            db.Agentes.Add(agente);
        }

        audit.Add("CadastroEmpresaCompleto", "Tenant", tenant.Id.ToString(), new
        {
            tenant.RazaoSocial,
            tenant.Cnpj,
            Usuario = usuario.Email,
            Filial = filial.Nome
        }, tenant.Id);

        try
        {
            // Salva tenant, filial, usuario e agente (sem dependÃªncia circular)
            await db.SaveChangesAsync();

            // Atualiza filial com o id do agente apÃ³s a persistÃªncia inicial
            if (agente != null)
            {
                filial.AgenteId = agente.Id;
                await db.SaveChangesAsync();
            }
        }
        catch (Exception ex)
        {
            var msg = ex.InnerException != null ? $"{ex.Message} -> {ex.InnerException.Message}" : ex.Message;
            return BadRequest(new { erro = $"Falha ao gravar no banco: {msg}" });
        }

        return Ok(new CadastroCompletoEmpresaResponse(
            TenantId: tenant.Id,
            RazaoSocial: tenant.RazaoSocial,
            NomeFantasia: tenant.NomeFantasia,
            Cnpj: tenant.Cnpj,
            Status: tenant.Status,
            FilialId: filial.Id,
            NomeFilial: filial.Nome,
            CodigoFilial: filial.Codigo,
            TokenFilial: filial.Token,
            UsuarioId: usuario.Id,
            UsuarioNome: usuario.Nome,
            UsuarioEmail: usuario.Email,
            SenhaInicial: senhaTexto, // Retornada em texto aberto apenas na resposta de criaÃ§Ã£o para o Administrador copiar
            AgenteId: agente?.Id,
            AgenteNome: agente?.Nome,
            CodigoAtivacao: rawCode,
            CodigoAtivacaoExpiraEm: expiraEm,
            Slug: tenant.Slug,
            MensalidadeFinal: tenant.MensalidadeFinal
        ));
    }

    // =========================================================================
    // SEÃ‡ÃƒO D: Teste de ConexÃ£o de Banco ERP (Socket/Conectividade)
    // =========================================================================
    [HttpPost("testar-conexao-erp")]
    public async Task<IActionResult> TestarConexaoErp([FromBody] TestarConexaoErpRequest r)
    {
        var host = string.IsNullOrWhiteSpace(r.Host) ? "127.0.0.1" : r.Host.Trim();
        var port = r.Porta > 0 ? r.Porta : (r.TipoBanco == "Firebird" ? 3050 : 5432);

        var sw = System.Diagnostics.Stopwatch.StartNew();
        try
        {
            using var tcp = new TcpClient();
            var connectTask = tcp.ConnectAsync(host, port);
            if (await Task.WhenAny(connectTask, Task.Delay(3500)) == connectTask)
            {
                await connectTask;
                sw.Stop();
                return Ok(new
                {
                    sucesso = true,
                    mensagem = $"Servidor {r.TipoBanco} ({host}:{port}) acessÃ­vel na rede (latÃªncia: {sw.ElapsedMilliseconds} ms)."
                });
            }
            else
            {
                return Ok(new
                {
                    sucesso = false,
                    mensagem = $"Tempo limite esgotado ao tentar alcanÃ§ar o servidor {r.TipoBanco} em {host}:{port}. Verifique se o serviÃ§o estÃ¡ em execuÃ§Ã£o e a porta liberada no firewall."
                });
            }
        }
        catch (Exception ex)
        {
            return Ok(new
            {
                sucesso = false,
                mensagem = $"Falha de conexÃ£o com {host}:{port}: {ex.Message}"
            });
        }
    }

    // =========================================================================
    // SEÇÃO C: Filiais Globais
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
                Token = f.Token ?? "",
                f.TokenRevogado,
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

        if (string.IsNullOrWhiteSpace(r.Nome))
            return BadRequest(new { erro = "O nome da filial é obrigatório." });

        var cnpjFilial = CnpjValidator.Clean(r.Cnpj);
        if (!string.IsNullOrWhiteSpace(cnpjFilial) && !CnpjValidator.IsValid(cnpjFilial))
            return BadRequest(new { erro = "CNPJ da filial inválido. O documento deve possuir exatamente 14 dígitos e dígitos verificadores válidos." });

        var codigo = string.IsNullOrWhiteSpace(r.Codigo) ? $"FIL-{Random.Shared.Next(10, 99)}" : r.Codigo.Trim().ToUpperInvariant();
        var token = $"FLK-{Guid.NewGuid():N}"[..24].ToUpperInvariant();

        var filial = new Filial
        {
            TenantId = tenant.Id,
            Nome = r.Nome.Trim(),
            Codigo = codigo,
            Cnpj = cnpjFilial,
            Cidade = r.Cidade?.Trim() ?? string.Empty,
            Uf = r.Uf?.Trim()?.ToUpperInvariant() ?? string.Empty,
            Ativa = true,
            Token = token,
            TokenGeradoEm = DateTime.UtcNow,
            TokenRevogado = false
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
            filial.Token,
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

        if (r.TenantId.HasValue && r.TenantId.Value != filial.TenantId)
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

        if (r.Uf != null && r.Uf.Trim().Length > 2)
            return BadRequest(new { erro = "A UF da filial deve possuir no máximo 2 caracteres." });

        if (r.Codigo != null && string.IsNullOrWhiteSpace(r.Codigo))
            return BadRequest(new { erro = "O código da filial não pode ser vazio." });

        if (r.Nome != null && string.IsNullOrWhiteSpace(r.Nome))
            return BadRequest(new { erro = "O nome da filial não pode ser vazio." });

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
            Motivo = r.Motivo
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
            filial.Ativa,
            filial.Token,
            filial.TokenRevogado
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
    // SEÃ‡ÃƒO F: Sincronizadores e Tokens do SINc
    // =========================================================================
    [HttpGet("sincronizadores")]
    public async Task<IActionResult> ListarSincronizadores()
    {
        var agentes = await db.Agentes
            .Include(a => a.Tenant)
            .OrderByDescending(a => a.DataCriacao)
            .Select(a => new
            {
                a.Id,
                a.TenantId,
                EmpresaNome = a.Tenant.NomeFantasia,
                a.FilialId,
                a.Nome,
                a.Status,
                a.TipoBanco,
                a.Versao,
                a.NomeMaquina,
                a.ChavePrefixo,
                a.Revogado,
                a.UltimoHeartbeat,
                a.UltimaSincronizacao,
                a.CodigoAtivacaoUsado,
                CodigoExpirado = a.CodigoAtivacaoExpiracao.HasValue && a.CodigoAtivacaoExpiracao.Value < DateTime.UtcNow,
                a.DataCriacao
            })
            .ToListAsync();

        return Ok(agentes);
    }

    [HttpPost("tenants/{tenantId:guid}/agentes")]
    public async Task<IActionResult> CriarAgenteParaTenant(Guid tenantId, [FromBody] CriarAgenteAdminRequest r)
    {
        var tenant = await db.Tenants.FindAsync(tenantId);
        if (tenant == null) return NotFound(new { erro = "Empresa nÃ£o encontrada." });

        if (string.IsNullOrWhiteSpace(r.Nome))
            return BadRequest(new { erro = "O nome da instalaÃ§Ã£o do sincronizador Ã© obrigatÃ³rio." });

        var tipoBanco = r.TipoBanco.Equals("PostgreSQL", StringComparison.OrdinalIgnoreCase) ? "PostgreSQL" : "Firebird";

        var rawCode = $"ACTV-{Secrets.AccessCode()[..9]}";
        var codeHash = Secrets.Sha256Hex(Secrets.NormalizeCode(rawCode));
        var expiraEm = DateTime.UtcNow.AddHours(48);

        var bancoConfigObj = new
        {
            tipo = tipoBanco,
            host = string.IsNullOrWhiteSpace(r.Host) ? (tipoBanco == "Firebird" ? "127.0.0.1" : "localhost") : r.Host.Trim(),
            porta = r.Porta ?? (tipoBanco == "Firebird" ? 3050 : 5432),
            caminhoOuBanco = string.IsNullOrWhiteSpace(r.CaminhoOuBanco) ? (tipoBanco == "Firebird" ? @"C:\DATACASH\DADOS\BM.FDB" : "sistema_comercial") : r.CaminhoOuBanco.Trim(),
            usuario = string.IsNullOrWhiteSpace(r.UsuarioBanco) ? (tipoBanco == "Firebird" ? "SYSDBA" : "postgres") : r.UsuarioBanco.Trim(),
            senha = r.SenhaBanco ?? string.Empty,
            charset = string.IsNullOrWhiteSpace(r.Charset) ? "NONE" : r.Charset.Trim(),
            dialeto = r.Dialeto ?? 3
        };

        var agente = new Agente
        {
            TenantId = tenant.Id,
            Nome = r.Nome.Trim(),
            Status = "PendenteAtivacao",
            TipoBanco = tipoBanco,
            BancoConfigJson = JsonSerializer.Serialize(bancoConfigObj),
            CodigoAtivacaoHash = codeHash,
            CodigoAtivacaoExpiracao = expiraEm,
            CodigoAtivacaoUsado = false,
            IntervaloEstoqueMin = r.IntervaloEstoqueMin is > 0 ? r.IntervaloEstoqueMin.Value : 5,
            IntervaloProdutosMin = r.IntervaloProdutosMin is > 0 ? r.IntervaloProdutosMin.Value : 30,
            IntervaloFornecedoresMin = r.IntervaloFornecedoresMin is > 0 ? r.IntervaloFornecedoresMin.Value : 30,
            IntervaloHeartbeatSeg = r.IntervaloHeartbeatSeg is > 0 ? r.IntervaloHeartbeatSeg.Value : 60
        };

        db.Agentes.Add(agente);
        audit.Add("AgenteInstalacaoCriada", "Agente", agente.Id.ToString(), new
        {
            agente.Nome,
            TipoBanco = tipoBanco,
            ExpiraEm = expiraEm
        }, tenant.Id);

        await db.SaveChangesAsync();

        return Ok(new CriarAgenteAdminResponse(
            agente.Id,
            tenant.Id,
            agente.Nome,
            rawCode,
            expiraEm,
            tipoBanco
        ));
    }

    [HttpGet("tenants/{tenantId:guid}/agentes")]
    public async Task<IActionResult> ListarAgentesTenant(Guid tenantId)
    {
        var agentes = await db.Agentes
            .Where(a => a.TenantId == tenantId)
            .OrderByDescending(a => a.DataCriacao)
            .Select(a => new
            {
                a.Id,
                a.TenantId,
                a.Nome,
                a.Status,
                a.TipoBanco,
                a.Versao,
                a.NomeMaquina,
                a.ChavePrefixo,
                a.Revogado,
                a.UltimoHeartbeat,
                a.UltimaSincronizacao,
                a.CodigoAtivacaoUsado,
                CodigoExpirado = a.CodigoAtivacaoExpiracao.HasValue && a.CodigoAtivacaoExpiracao.Value < DateTime.UtcNow,
                a.ChaveRotacionadaEm,
                a.DataCriacao
            })
            .ToListAsync();

        return Ok(agentes);
    }

    [HttpPost("sincronizadores/{id:guid}/revogar")]
    [HttpPost("agentes/{id:guid}/revogar")]
    public async Task<IActionResult> RevogarSincronizador(Guid id)
    {
        // 1. Tenta localizar por Id do Agente, por Id da Filial ou por Id do Tenant
        var agente = await db.Agentes.Include(a => a.Filial).Include(a => a.Tenant).FirstOrDefaultAsync(a => a.Id == id)
                     ?? await db.Agentes.Include(a => a.Filial).Include(a => a.Tenant).FirstOrDefaultAsync(a => a.FilialId == id)
                     ?? await db.Agentes.Include(a => a.Filial).Include(a => a.Tenant).FirstOrDefaultAsync(a => a.TenantId == id && !a.Revogado);

        if (agente == null)
        {
            // Verifica se o ID informado pertence a uma filial com token para revogaÃ§Ã£o
            var filial = await db.Filiais.FirstOrDefaultAsync(f => f.Id == id);
            if (filial != null)
            {
                filial.TokenRevogado = true;
                filial.DataAtualizacao = DateTime.UtcNow;
                await db.SaveChangesAsync();
                return Ok(new
                {
                    mensagem = $"Token de integraÃ§Ã£o da filial '{filial.Nome}' revogado com sucesso.",
                    status = "Revogado",
                    filialId = filial.Id
                });
            }

            return NotFound(new { erro = $"Sincronizador ou instalaÃ§Ã£o com identificador '{id}' nÃ£o foi encontrado no sistema." });
        }

        // IdempotÃªncia: se jÃ¡ estiver revogado, responde com sucesso coerente sem inconsistÃªncias
        if (agente.Revogado)
        {
            return Ok(new
            {
                mensagem = $"O sincronizador '{agente.Nome}' jÃ¡ se encontrava previamente revogado.",
                agenteId = agente.Id,
                status = "Revogado",
                revogado = true,
                revogadoEm = agente.RevogadoEm ?? agente.DataAtualizacao
            });
        }

        var responsavel = User.FindFirstValue(ClaimTypes.Name)
                          ?? User.FindFirstValue("name")
                          ?? User.FindFirstValue("uid")
                          ?? "Administrador Geral";

        var agora = DateTime.UtcNow;
        agente.Revogado = true;
        agente.Status = "Revogado";
        agente.RevogadoEm = agora;
        agente.RevogadoPor = responsavel;
        agente.DataAtualizacao = agora;

        // Invalida credenciais ativas para impedir qualquer uso posterior
        agente.ChaveHash = string.Empty;
        agente.CodigoAtivacaoHash = string.Empty;
        agente.CodigoAtivacaoExpiracao = null;

        // Se vinculado a uma filial, revoga tambÃ©m o token da filial
        if (agente.Filial != null)
        {
            agente.Filial.TokenRevogado = true;
            agente.Filial.DataAtualizacao = agora;
        }
        else if (agente.FilialId.HasValue)
        {
            var fil = await db.Filiais.FindAsync(agente.FilialId.Value);
            if (fil != null)
            {
                fil.TokenRevogado = true;
                fil.DataAtualizacao = agora;
            }
        }

        audit.Add("AgenteRevogado", "Agente", agente.Id.ToString(), new
        {
            agente.Nome,
            RevogadoEm = agora,
            Responsavel = responsavel,
            agente.TenantId
        }, agente.TenantId);

        await db.SaveChangesAsync();

        return Ok(new
        {
            mensagem = $"Sincronizador '{agente.Nome}' revogado com sucesso. Todas as sincronizaÃ§Ãµes foram bloqueadas imediatamente.",
            agenteId = agente.Id,
            status = "Revogado",
            revogado = true,
            revogadoEm = agora,
            responsavel
        });
    }

    [HttpPost("sincronizadores/{id:guid}/rotacionar")]
    [HttpPost("agentes/{id:guid}/rotacionar")]
    public async Task<IActionResult> RotacionarCredencialAgente(Guid id)
    {
        var agente = await db.Agentes.FirstOrDefaultAsync(a => a.Id == id)
                     ?? await db.Agentes.FirstOrDefaultAsync(a => a.FilialId == id)
                     ?? await db.Agentes.FirstOrDefaultAsync(a => a.TenantId == id && !a.Revogado);

        if (agente == null) return NotFound(new { erro = "InstalaÃ§Ã£o do sincronizador nÃ£o encontrada." });

        var (chave, hash, prefix) = Security.AgentKey.Generate(agente.Id);
        var agora = DateTime.UtcNow;
        agente.ChaveHash = hash;
        agente.ChavePrefixo = prefix;
        agente.ChaveRotacionadaEm = agora;
        agente.Revogado = false;
        agente.Status = "Online";
        agente.DataAtualizacao = agora;

        audit.Add("CredencialAgenteRotacionada", "Agente", agente.Id.ToString(), new { Prefixo = prefix }, agente.TenantId);
        await db.SaveChangesAsync();

        return Ok(new RotacionarCredencialResponse(
            agente.Id,
            chave,
            prefix,
            agente.ChaveRotacionadaEm.Value
        ));
    }

    [HttpPost("sincronizadores/{id:guid}/gerar-codigo-ativacao")]
    [HttpPost("sincronizadores/{id:guid}/novo-codigo")]
    [HttpPost("agentes/{id:guid}/novo-codigo")]
    public async Task<IActionResult> GerarNovoCodigoAtivacao(Guid id)
    {
        var agente = await db.Agentes.FirstOrDefaultAsync(a => a.Id == id)
                     ?? await db.Agentes.FirstOrDefaultAsync(a => a.FilialId == id)
                     ?? await db.Agentes.FirstOrDefaultAsync(a => a.TenantId == id && !a.Revogado);

        if (agente == null) return NotFound(new { erro = "InstalaÃ§Ã£o do sincronizador nÃ£o encontrada." });

        var rawCode = $"ACTV-{Secrets.AccessCode()[..9]}";
        var agora = DateTime.UtcNow;
        agente.CodigoAtivacaoHash = Secrets.Sha256Hex(Secrets.NormalizeCode(rawCode));
        agente.CodigoAtivacaoExpiracao = agora.AddHours(48);
        agente.CodigoAtivacaoUsado = false;
        agente.TentativasAtivacaoInvalidas = 0;
        agente.BloqueadoAte = null;
        agente.Status = "PendenteAtivacao";
        agente.Revogado = false;
        agente.DataAtualizacao = agora;

        audit.Add("NovoCodigoAtivacaoGerado", "Agente", agente.Id.ToString(), new { ExpiraEm = agente.CodigoAtivacaoExpiracao }, agente.TenantId);
        await db.SaveChangesAsync();

        return Ok(new
        {
            agente.Id,
            agente.TenantId,
            codigoAtivacao = rawCode,
            CodigoAtivacao = rawCode,
            expiraEm = agente.CodigoAtivacaoExpiracao.Value,
            ExpiraEm = agente.CodigoAtivacaoExpiracao.Value
        });
    }

    // =========================================================================
    // SEÃ‡ÃƒO G: Planos Comerciais
    // =========================================================================
    [HttpGet("plans")]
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
