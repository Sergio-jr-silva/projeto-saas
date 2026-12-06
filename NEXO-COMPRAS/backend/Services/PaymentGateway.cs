using System.Globalization;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Nexo.Api.Security;

namespace Nexo.Api.Services;

public sealed record AsaasConfiguration(
    string? PaymentGateway,
    string ApiKey,
    string? BaseUrl,
    string Environment,
    string? WebhookToken)
{
    public static AsaasConfiguration From(IConfiguration configuration) => new(
        configuration["PAYMENT_GATEWAY"],
        configuration["ASAAS_API_KEY"] ?? string.Empty,
        configuration["ASAAS_BASE_URL"],
        configuration["ASAAS_ENVIRONMENT"] ?? "sandbox",
        FirstNonEmpty(configuration["ASAAS_WEBHOOK_TOKEN"], configuration["PAYMENT_WEBHOOK_SECRET"]));

    public Uri ResolveBaseAddress()
    {
        var rawBaseUrl = BaseUrl;
        if (string.IsNullOrWhiteSpace(rawBaseUrl))
        {
            rawBaseUrl = Environment.Trim().ToLowerInvariant() switch
            {
                "sandbox" => "https://api-sandbox.asaas.com/v3/",
                "production" => "https://api.asaas.com/v3/",
                _ => throw new InvalidOperationException("ASAAS_ENVIRONMENT deve ser 'sandbox' ou 'production'.")
            };
        }
        else
        {
            rawBaseUrl = rawBaseUrl.Trim().TrimEnd('/') + "/";
            if (Uri.TryCreate(rawBaseUrl, UriKind.Absolute, out var configuredUri)
                && configuredUri.AbsolutePath == "/")
                rawBaseUrl = new Uri(configuredUri, "v3/").AbsoluteUri;
        }

        if (!Uri.TryCreate(rawBaseUrl, UriKind.Absolute, out var baseAddress)
            || baseAddress.Scheme != Uri.UriSchemeHttps
            || !baseAddress.AbsolutePath.TrimEnd('/').EndsWith("/v3", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("ASAAS_BASE_URL deve ser uma URL HTTPS válida terminada em /v3.");

        return new Uri(baseAddress.AbsoluteUri.TrimEnd('/') + "/", UriKind.Absolute);
    }

    private static string? FirstNonEmpty(string? first, string? second) =>
        !string.IsNullOrWhiteSpace(first) ? first : second;
}

public sealed record PixChargeRequest(
    string Name,
    string Email,
    string Cnpj,
    string? Phone,
    decimal Value,
    string Description,
    string ExternalReference,
    DateTime DueDate,
    string? CustomerId = null);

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

public sealed class AsaasPaymentGateway(
    HttpClient httpClient,
    ILogger<AsaasPaymentGateway> logger,
    AsaasConfiguration configuration) : IPaymentGateway
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task<PixCharge> CreatePixChargeAsync(PixChargeRequest request, CancellationToken cancellationToken = default)
    {
        ConfigureClient();
        var cnpj = new string(request.Cnpj.Where(character => character is >= '0' and <= '9').ToArray());
        if (request.Value <= 0m || cnpj.Length != 14 || !CnpjValidator.IsValid(cnpj)
            || string.IsNullOrWhiteSpace(request.ExternalReference))
            throw new ArgumentException("Dados inválidos para criar uma cobrança Pix.");

        var usedStoredCustomer = !string.IsNullOrWhiteSpace(request.CustomerId);
        var customerId = usedStoredCustomer
            ? request.CustomerId!.Trim()
            : await FindOrCreateCustomerAsync(request, cnpj, cancellationToken);

        var paymentResponse = await CreatePaymentRequestAsync(customerId, request, cancellationToken);
        if (usedStoredCustomer && paymentResponse.StatusCode is System.Net.HttpStatusCode.BadRequest or System.Net.HttpStatusCode.NotFound)
        {
            logger.LogInformation("Cliente Asaas armazenado não encontrado no ambiente atual; recriando/buscando por CNPJ.");
            customerId = await FindOrCreateCustomerAsync(request, cnpj, cancellationToken);
            paymentResponse = await CreatePaymentRequestAsync(customerId, request, cancellationToken);
        }
        using var paymentBody = await ReadSuccessAsync(paymentResponse, cancellationToken);
        var paymentId = GetString(paymentBody.RootElement, "id");
        if (string.IsNullOrWhiteSpace(paymentId))
            throw new InvalidOperationException("O provedor não retornou o identificador da cobrança.");

        var pixResponse = await httpClient.GetAsync($"payments/{Uri.EscapeDataString(paymentId)}/pixQrCode", cancellationToken);
        using var pixBody = await ReadSuccessAsync(pixResponse, cancellationToken);
        var qrCode = GetString(pixBody.RootElement, "encodedImage") ?? string.Empty;
        if (!string.IsNullOrWhiteSpace(qrCode) && !qrCode.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
            qrCode = $"data:image/png;base64,{qrCode}";
        var copyPaste = GetString(pixBody.RootElement, "payload") ?? string.Empty;
        var expiresAt = DateTime.TryParse(
            GetString(pixBody.RootElement, "expirationDate"),
            CultureInfo.InvariantCulture,
            DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal,
            out var expires)
                ? expires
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
        using var body = await ReadSuccessAsync(response, cancellationToken);
        var json = body.RootElement;
        var id = GetString(json, "id") ?? string.Empty;
        if (!string.Equals(id, paymentId, StringComparison.Ordinal))
            throw new InvalidOperationException("O identificador de cobrança retornado pelo provedor não corresponde.");
        return new GatewayPaymentSnapshot(
            id,
            GetString(json, "customer") ?? string.Empty,
            GetString(json, "externalReference") ?? string.Empty,
            GetString(json, "status") ?? string.Empty,
            GetDecimal(json, "value"),
            GetNullableDecimal(json, "netValue"),
            GetString(json, "billingType") ?? string.Empty,
            DateTime.TryParse(
                GetString(json, "dueDate"),
                CultureInfo.InvariantCulture,
                DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal,
                out var due) ? due : null);
    }

    private Task<HttpResponseMessage> CreatePaymentRequestAsync(
        string customerId,
        PixChargeRequest request,
        CancellationToken cancellationToken) =>
        httpClient.PostAsJsonAsync("payments", new
        {
            customer = customerId,
            billingType = "PIX",
            value = decimal.Round(request.Value, 2),
            dueDate = request.DueDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
            description = request.Description,
            externalReference = request.ExternalReference
        }, JsonOptions, cancellationToken);

    private async Task<string> FindOrCreateCustomerAsync(
        PixChargeRequest request,
        string cnpj,
        CancellationToken cancellationToken)
    {
        var lookup = await httpClient.GetAsync($"customers?cpfCnpj={Uri.EscapeDataString(cnpj)}", cancellationToken);
        using var lookupBody = await ReadSuccessAsync(lookup, cancellationToken);
        if (lookupBody.RootElement.TryGetProperty("data", out var customers)
            && customers.ValueKind == JsonValueKind.Array)
        {
            foreach (var customer in customers.EnumerateArray())
            {
                var existingCnpj = CnpjValidator.Clean(GetString(customer, "cpfCnpj"));
                var existingId = GetString(customer, "id");
                if (string.Equals(existingCnpj, cnpj, StringComparison.Ordinal) && !string.IsNullOrWhiteSpace(existingId))
                    return existingId;
            }
        }

        var customerResponse = await httpClient.PostAsJsonAsync("customers", new
        {
            name = request.Name,
            email = request.Email,
            cpfCnpj = cnpj,
            mobilePhone = request.Phone,
            externalReference = request.ExternalReference
        }, JsonOptions, cancellationToken);
        using var customerBody = await ReadSuccessAsync(customerResponse, cancellationToken);
        var customerId = GetString(customerBody.RootElement, "id");
        if (string.IsNullOrWhiteSpace(customerId))
            throw new InvalidOperationException("O provedor não retornou o identificador do cliente.");
        return customerId;
    }

    private void ConfigureClient()
    {
        var provider = configuration.PaymentGateway;
        if (string.IsNullOrWhiteSpace(provider) && !string.IsNullOrWhiteSpace(configuration.ApiKey))
            provider = "Asaas";
        if (!string.Equals(provider, "Asaas", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("O gateway de pagamento não está configurado para Asaas.");
        if (string.IsNullOrWhiteSpace(configuration.ApiKey))
            throw new InvalidOperationException("ASAAS_API_KEY não está configurada.");

        httpClient.BaseAddress = configuration.ResolveBaseAddress();
        httpClient.DefaultRequestHeaders.Remove("access_token");
        httpClient.DefaultRequestHeaders.TryAddWithoutValidation("access_token", configuration.ApiKey);
        httpClient.DefaultRequestHeaders.Remove("User-Agent");
        httpClient.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "NexoCompras-API/1.0");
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
        return await JsonDocument.ParseAsync(
            await response.Content.ReadAsStreamAsync(cancellationToken),
            cancellationToken: cancellationToken);
    }

    private static string? GetString(JsonElement element, string property) =>
        element.TryGetProperty(property, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;

    private static decimal GetDecimal(JsonElement element, string property) =>
        element.TryGetProperty(property, out var value) && value.TryGetDecimal(out var result) ? result : 0m;

    private static decimal? GetNullableDecimal(JsonElement element, string property) =>
        element.TryGetProperty(property, out var value) && value.TryGetDecimal(out var result) ? result : null;
}
