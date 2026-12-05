namespace Nexo.Api.Tests;

internal static class TestCredentials
{
    public static string MasterAdminPassword
    {
        get
        {
            var password = Environment.GetEnvironmentVariable("ADMIN_BOOTSTRAP_PASSWORD");
            if (string.IsNullOrWhiteSpace(password))
                password = Environment.GetEnvironmentVariable("NEXO_SEED_MASTER_ADMIN_PASSWORD");
            return !string.IsNullOrWhiteSpace(password)
                ? password
                : throw new InvalidOperationException(
                    "Set ADMIN_BOOTSTRAP_PASSWORD or NEXO_SEED_MASTER_ADMIN_PASSWORD to run platform-admin tests.");
        }
    }
}
