using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Nexo.Api.Controllers;
using Nexo.Api.Data;
using Nexo.Api.DTOs;
using Nexo.Api.Models;
using Nexo.Api.MultiTenancy;

namespace Nexo.Api.Tests;

public class UpgradesV2BackendContractTests
{
    [Fact]
    public void Produto_Persists_PrecoAnterior_WithTwoDecimalPlaces_AndZeroDefault()
    {
        using var db = CreateMetadataContext();
        var property = db.Model.FindEntityType(typeof(Produto))!.FindProperty(nameof(Produto.PrecoAnterior))!;

        Assert.Equal(18, property.GetPrecision());
        Assert.Equal(2, property.GetScale());
        Assert.Equal(0m, property.GetDefaultValue());
        Assert.Equal(0m, new Produto().PrecoAnterior);
    }

    [Fact]
    public void CreateProdutoRequest_Defaults_PrecoAnterior_ToZero()
    {
        var request = new CreateProdutoRequest(null, "Produto", null, null, null, null, 0m, 0m, null, 0m, null);

        Assert.Equal(0m, request.PrecoAnterior);
    }

    [Fact]
    public void LeadComercial_IsNotTenantScoped_AndMapsRequestedFields()
    {
        using var db = CreateMetadataContext();
        var entity = db.Model.FindEntityType(typeof(LeadComercial))!;

        Assert.Equal("LeadsComerciais", entity.GetTableName());
        Assert.Null(entity.GetQueryFilter());
        Assert.Null(entity.FindProperty("TenantId"));
        Assert.NotNull(entity.FindProperty(nameof(LeadComercial.ConsentimentoLgpd)));
        Assert.NotNull(entity.FindProperty(nameof(LeadComercial.Dificuldade)));
        Assert.NotNull(entity.FindProperty(nameof(LeadComercial.CriadoEmUtc)));
    }

    [Fact]
    public async Task LeadsController_RejectsHoneypot_AndMissingConsent_WithoutPersistence()
    {
        using var db = CreateMetadataContext();
        var controller = new LeadsController(db);
        var validFields = new LeadComercialRequest(
            "Nome", "Empresa", "11987654321", "Serviços", "Recife, PE", "Desafio", true, null);

        var honeypot = await controller.Create(validFields with { Website = "bot" });
        var missingConsent = await controller.Create(validFields with { ConsentimentoLgpd = false });

        Assert.IsType<BadRequestObjectResult>(honeypot);
        Assert.IsType<BadRequestObjectResult>(missingConsent);
        Assert.Empty(db.LeadsComerciais.Local);
    }

    [Fact]
    public void NewMutationEndpoints_RequireExpectedAuthorizationAndLeadProtections()
    {
        var product = typeof(ProdutosController).GetMethod(nameof(ProdutosController.Update))!;
        var recommendation = typeof(CotacoesController).GetMethod(nameof(CotacoesController.AplicarRecomendacao))!;
        var lead = typeof(LeadsController).GetMethod(nameof(LeadsController.Create))!;

        Assert.Equal("TenantAdmin,Buyer", product.GetCustomAttributes(typeof(AuthorizeAttribute), true)
            .Cast<AuthorizeAttribute>().Single().Roles);
        Assert.Equal("TenantAdmin,Buyer", recommendation.GetCustomAttributes(typeof(AuthorizeAttribute), true)
            .Cast<AuthorizeAttribute>().Single().Roles);
        Assert.NotNull(typeof(LeadsController).GetCustomAttributes(typeof(AllowAnonymousAttribute), true).SingleOrDefault());
        Assert.Equal("leads", lead.GetCustomAttributes(typeof(EnableRateLimitingAttribute), true)
            .Cast<EnableRateLimitingAttribute>().Single().PolicyName);
        Assert.Equal("landing-leads", lead.GetCustomAttributes(typeof(EnableCorsAttribute), true)
            .Cast<EnableCorsAttribute>().Single().PolicyName);
        Assert.Equal("{id:guid}/aplicar-recomendacao", recommendation.GetCustomAttributes(typeof(HttpPostAttribute), true)
            .Cast<HttpPostAttribute>().Single().Template);
    }

    private static NexoDbContext CreateMetadataContext()
    {
        var options = new DbContextOptionsBuilder<NexoDbContext>()
            .UseNpgsql("Host=127.0.0.1;Database=metadata_only")
            .Options;
        return new NexoDbContext(options, new TenantContext());
    }
}
