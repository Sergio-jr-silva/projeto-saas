using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Nexo.Api.Services;

public sealed record PixChargeRequest(
    string Name,
    string Email,
    string Cnpj,
    string? Phone,
    decimal Value,
    string Description,
    string ExternalReference,
    DateTime DueDate);

public sealed record PixCharge(
    string Gateway,
    string CustomerId,
    string PaymentId,
    string Status,
    string EncodedQrCode,
    string CopyAndPaste,
    string? InvoiceUrl,
    DateTime? ExpiresAt);

public sealed record GatewayPaymentSnapshot(
    string PaymentId,
    string CustomerId,
    string ExternalReference,
    string Status,
    decimal Value,
    decimal? NetValue,
    string BillingType,
    DateTime? DueDate);

public sealed record AsaasWebhookPayload(
    [property: JsonPropertyName("id")] string EventId,
    [property: JsonPropertyName("event")] string Event,
    [property: JsonPropertyName("payment")] AsaasWebhookPayment? Payment);

public sealed record AsaasWebhookPayment(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("externalReference")] string? ExternalReference);

public interface IPaymentGateway
{
    Task<PixCharge> CreatePixChargeAsync(PixChargeRequest request, CancellationToken cancellationToken = default);
    Task<GatewayPaymentSnapshot> GetPaymentAsync(string paymentId, CancellationToken cancellationToken = default);
}

public sealed class AsaasPaymentGateway(HttpClient httpClient, ILogger<AsaasPaymentGateway> logger) : IPaymentGateway
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task<PixCharge> CreatePixChargeAsync(PixChargeRequest request, CancellationToken cancellationToken = default)
    {
        ConfigureClient();
        if (request.Value <= 0m || string.IsNullOrWhiteSpace(request.Cnpj) || string.IsNullOrWhiteSpace(request.ExternalReference))
            throw new ArgumentException("Dados inválidos para criar uma cobrança Pix.");

        var customerResponse = await httpClient.PostAsJsonAsync("customers", new
        {
            name = request.Name,
            email = request.Email,
            cpfCnpj = request.Cnpj,
            mobilePhone = request.Phone,
            externalReference = request.ExternalReference
        }, JsonOptions, cancellationToken);
        var customerBody = await ReadSuccessAsync(customerResponse, cancellationToken);
        var customerId = GetString(customerBody.RootElement, "id");
        if (string.IsNullOrWhiteSpace(customerId))
            throw new InvalidOperationException("O provedor não retornou o identificador do cliente.");

        var paymentResponse = await httpClient.PostAsJsonAsync("payments", new
        {
            customer = customerId,
            billingType = "PIX",
            value = decimal.Round(request.Value, 2),
            dueDate = request.DueDate.ToString("yyyy-MM-dd"),
            description = request.Description,
            externalReference = request.ExternalReference
        }, JsonOptions, cancellationToken);
        var paymentBody = await ReadSuccessAsync(paymentResponse, cancellationToken);
        var paymentId = GetString(paymentBody.RootElement, "id");
        if (string.IsNullOrWhiteSpace(paymentId))
            throw new InvalidOperationException("O provedor não retornou o identificador da cobrança.");

        var pixResponse = await httpClient.GetAsync($"payments/{Uri.EscapeDataString(paymentId)}/pixQrCode", cancellationToken);
        var pixBody = await ReadSuccessAsync(pixResponse, cancellationToken);
        var qrCode = GetString(pixBody.RootElement, "encodedImage") ?? "";
        var copyPaste = GetString(pixBody.RootElement, "payload") ?? "";
        var expiresAt = DateTime.TryParse(GetString(pixBody.RootElement, "expirationDate"), out var expires)
            ? DateTime.SpecifyKind(expires, DateTimeKind.Utc)
            : (DateTime?)null;

        return new PixCharge(
            "Asaas",
            customerId,
            paymentId,
            GetString(paymentBody.RootElement, "status") ?? "PENDING",
            qrCode,
            copyPaste,
            GetString(paymentBody.RootElement, "invoiceUrl"),
            expiresAt);
    }

    public async Task<GatewayPaymentSnapshot> GetPaymentAsync(string paymentId, CancellationToken cancellationToken = default)
    {
        ConfigureClient();
        var response = await httpClient.GetAsync($"payments/{Uri.EscapeDataString(paymentId)}", cancellationToken);
        var body = await ReadSuccessAsync(response, cancellationToken);
        var json = body.RootElement;
        var id = GetString(json, "id") ?? "";
        if (!string.Equals(id, paymentId, StringComparison.Ordinal))
            throw new InvalidOperationException("O identificador de cobrança retornado pelo provedor não corresponde.");
        return new GatewayPaymentSnapshot(
            id,
            GetString(json, "customer") ?? "",
            GetString(json, "externalReference") ?? "",
            GetString(json, "status") ?? "",
            GetDecimal(json, "value"),
            GetNullableDecimal(json, "netValue"),
            GetString(json, "billingType") ?? "",
            DateTime.TryParse(GetString(json, "dueDate"), out var due) ? DateTime.SpecifyKind(due, DateTimeKind.Utc) : null);
    }

    private void ConfigureClient()
    {
        var provider = Environment.GetEnvironmentVariable("PAYMENT_GATEWAY");
        if (!string.Equals(provider, "Asaas", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("PAYMENT_GATEWAY deve ser configurado como Asaas para habilitar cobranças.");
        var apiKey = Environment.GetEnvironmentVariable("ASAAS_API_KEY");
        if (string.IsNullOrWhiteSpace(apiKey))
            throw new InvalidOperationException("ASAAS_API_KEY não está configurada.");
        var rawBaseUrl = Environment.GetEnvironmentVariable("ASAAS_BASE_URL");
        var baseUrl = string.IsNullOrWhiteSpace(rawBaseUrl) ? "https://api.asaas.com/v3/" : rawBaseUrl.TrimEnd('/') + "/";
        if (!Uri.TryCreate(baseUrl, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps)
            throw new InvalidOperationException("ASAAS_BASE_URL deve ser uma URL HTTPS válida.");
        httpClient.BaseAddress = uri;
        httpClient.DefaultRequestHeaders.Remove("access_token");
        httpClient.DefaultRequestHeaders.TryAddWithoutValidation("access_token", apiKey);
        httpClient.DefaultRequestHeaders.Accept.Clear();
        httpClient.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
    }

    private async Task<JsonDocument> ReadSuccessAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("Gateway Pix retornou HTTP {StatusCode}.", (int)response.StatusCode);
            throw new InvalidOperationException($"Gateway Pix indisponível (HTTP {(int)response.StatusCode}).");
        }
        return await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(cancellationToken), cancellationToken: cancellationToken);
    }

    private static string? GetString(JsonElement element, string property) =>
        element.TryGetProperty(property, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;

    private static decimal GetDecimal(JsonElement element, string property) =>
        element.TryGetProperty(property, out var value) && value.TryGetDecimal(out var result) ? result : 0m;

    private static decimal? GetNullableDecimal(JsonElement element, string property) =>
        element.TryGetProperty(property, out var value) && value.TryGetDecimal(out var result) ? result : null;
}
