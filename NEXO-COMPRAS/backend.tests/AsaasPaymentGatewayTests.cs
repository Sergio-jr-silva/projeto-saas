using System.Net;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Nexo.Api.Services;

namespace Nexo.Api.Tests;

public class AsaasPaymentGatewayTests
{
    [Fact]
    public void ConfigurationDefaultsToSandboxAndSupportsWebhookTokenFallback()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ASAAS_API_KEY"] = "test-key",
                ["PAYMENT_WEBHOOK_SECRET"] = "legacy-token"
            })
            .Build();

        var settings = AsaasConfiguration.From(configuration);

        Assert.Equal("https://api-sandbox.asaas.com/v3/", settings.ResolveBaseAddress().AbsoluteUri);
        Assert.Equal("legacy-token", settings.WebhookToken);

        var productionSettings = settings with { Environment = "production" };
        Assert.Equal("https://api.asaas.com/v3/", productionSettings.ResolveBaseAddress().AbsoluteUri);
    }

    [Fact]
    public async Task ReusesMatchingAsaasCustomerAndReturnsDisplayablePixQrCode()
    {
        var handler = new StubHttpMessageHandler(request =>
        {
            if (request.RequestUri!.AbsolutePath.EndsWith("/customers", StringComparison.Ordinal))
                return Json(HttpStatusCode.OK, """{"data":[{"id":"cus-existing","cpfCnpj":"11222333000181"}]}""");
            if (request.RequestUri.AbsolutePath.EndsWith("/payments", StringComparison.Ordinal))
            {
                Assert.Equal(HttpMethod.Post, request.Method);
                using var body = JsonDocument.Parse(request.Content!.ReadAsStringAsync().GetAwaiter().GetResult());
                Assert.Equal("cus-existing", body.RootElement.GetProperty("customer").GetString());
                Assert.Equal("PIX", body.RootElement.GetProperty("billingType").GetString());
                return Json(HttpStatusCode.OK, """{"id":"pay-1","status":"PENDING","invoiceUrl":"https://asaas.example/invoice"}""");
            }
            if (request.RequestUri.AbsolutePath.EndsWith("/pixQrCode", StringComparison.Ordinal))
                return Json(HttpStatusCode.OK, """{"encodedImage":"aGVsbG8=","payload":"pix-copy","expirationDate":"2026-12-07 12:00:00"}""");
            throw new InvalidOperationException($"Unexpected request path: {request.RequestUri.AbsolutePath}");
        });
        var gateway = CreateGateway(handler);

        var charge = await gateway.CreatePixChargeAsync(CreateRequest());

        Assert.Equal("cus-existing", charge.CustomerId);
        Assert.Equal("pay-1", charge.PaymentId);
        Assert.Equal("data:image/png;base64,aGVsbG8=", charge.EncodedQrCode);
        Assert.Equal("pix-copy", charge.CopyAndPaste);
        Assert.Contains(handler.Requests, request => request.Method == HttpMethod.Get
            && request.RequestUri!.Query.Contains("cpfCnpj=11222333000181", StringComparison.Ordinal));
        Assert.DoesNotContain(handler.Requests, request => request.Method == HttpMethod.Post
            && request.RequestUri!.AbsolutePath.EndsWith("/customers", StringComparison.Ordinal));
    }

    [Fact]
    public async Task CreatesCustomerWhenNoMatchingAsaasCustomerExists()
    {
        var handler = new StubHttpMessageHandler(request =>
        {
            if (request.RequestUri!.AbsolutePath.EndsWith("/customers", StringComparison.Ordinal)
                && request.Method == HttpMethod.Get)
                return Json(HttpStatusCode.OK, """{"data":[]}""");
            if (request.RequestUri!.AbsolutePath.EndsWith("/customers", StringComparison.Ordinal)
                && request.Method == HttpMethod.Post)
            {
                using var body = JsonDocument.Parse(request.Content!.ReadAsStringAsync().GetAwaiter().GetResult());
                Assert.Equal("11222333000181", body.RootElement.GetProperty("cpfCnpj").GetString());
                return Json(HttpStatusCode.OK, """{"id":"cus-new"}""");
            }
            if (request.RequestUri!.AbsolutePath.EndsWith("/payments", StringComparison.Ordinal))
                return Json(HttpStatusCode.OK, """{"id":"pay-new","status":"PENDING"}""");
            if (request.RequestUri!.AbsolutePath.EndsWith("/pixQrCode", StringComparison.Ordinal))
                return Json(HttpStatusCode.OK, """{"encodedImage":"data:image/png;base64,ready","payload":"pix-copy"}""");
            throw new InvalidOperationException($"Unexpected request path: {request.RequestUri!.AbsolutePath}");
        });
        var gateway = CreateGateway(handler);

        var charge = await gateway.CreatePixChargeAsync(CreateRequest());

        Assert.Equal("cus-new", charge.CustomerId);
        Assert.Equal("data:image/png;base64,ready", charge.EncodedQrCode);
        Assert.Contains(handler.Requests, request => request.Method == HttpMethod.Post
            && request.RequestUri!.AbsolutePath.EndsWith("/customers", StringComparison.Ordinal));
    }

    private static AsaasPaymentGateway CreateGateway(StubHttpMessageHandler handler)
    {
        var client = new HttpClient(handler);
        var configuration = new AsaasConfiguration(null, "api-key-placeholder", null, "sandbox", "hook-token-placeholder");
        return new AsaasPaymentGateway(client, NullLogger<AsaasPaymentGateway>.Instance, configuration);
    }

    private static PixChargeRequest CreateRequest() => new(
        "Empresa Teste",
        "financeiro@example.test",
        "11.222.333/0001-81",
        null,
        35m,
        "Assinatura mensal",
        "fatura:00000000-0000-0000-0000-000000000001",
        new DateTime(2026, 12, 7));

    private static HttpResponseMessage Json(HttpStatusCode status, string content) =>
        new(status) { Content = new StringContent(content, System.Text.Encoding.UTF8, "application/json") };

    private sealed class StubHttpMessageHandler(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
    {
        public List<HttpRequestMessage> Requests { get; } = [];

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests.Add(request);
            return Task.FromResult(respond(request));
        }
    }
}
