using System.Security.Cryptography;
using System.Text;

namespace Nexo.Api.Security;

public static class Secrets
{
    private const string Alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O, 1/I

    public static string Sha256Hex(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value))).ToLowerInvariant();

    public static bool FixedEquals(string a, string b) =>
        CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(a), Encoding.UTF8.GetBytes(b));

    public static string RandomToken(int bytes = 24) => Convert.ToBase64String(RandomNumberGenerator.GetBytes(bytes)).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    /// <summary>Código de acesso legível (12 caracteres, ~60 bits): XXXX-XXXX-XXXX.</summary>
    public static string AccessCode()
    {
        var sb = new StringBuilder();
        for (var i = 0; i < 12; i++)
        {
            sb.Append(Alphabet[RandomNumberGenerator.GetInt32(Alphabet.Length)]);
            if (i % 4 == 3 && i < 11) sb.Append('-');
        }
        return sb.ToString();
    }

    public static string NormalizeCode(string? code) => new((code ?? string.Empty).ToUpperInvariant().Where(char.IsLetterOrDigit).ToArray());

    private static readonly HashSet<string> SenhasComuns = new(StringComparer.OrdinalIgnoreCase)
    { "senha12345", "password123", "12345678910", "qwerty12345", "admin12345", "mudar12345", "senha@12345", "password@123" };

    /// <summary>Política: 10–128 caracteres, com maiúscula, minúscula e número; rejeita senhas triviais conhecidas.</summary>
    public static bool PasswordIsStrong(string? pwd) =>
        !string.IsNullOrEmpty(pwd) && pwd.Length is >= 10 and <= 128 && pwd.Any(char.IsUpper) && pwd.Any(char.IsLower) && pwd.Any(char.IsDigit)
        && !SenhasComuns.Contains(pwd);

    /// <summary>Senha temporária criptograficamente aleatória (16 caracteres) que atende à política.</summary>
    public static string GeneratePassword()
    {
        const string upper = "ABCDEFGHJKLMNPQRSTUVWXYZ", lower = "abcdefghijkmnopqrstuvwxyz", digits = "23456789", all = upper + lower + digits + "#@!$%";
        var chars = new List<char> { upper[RandomNumberGenerator.GetInt32(upper.Length)], lower[RandomNumberGenerator.GetInt32(lower.Length)], digits[RandomNumberGenerator.GetInt32(digits.Length)] };
        while (chars.Count < 16) chars.Add(all[RandomNumberGenerator.GetInt32(all.Length)]);
        for (var i = chars.Count - 1; i > 0; i--) { var j = RandomNumberGenerator.GetInt32(i + 1); (chars[i], chars[j]) = (chars[j], chars[i]); }
        return new string(chars.ToArray());
    }

    public const string PasswordPolicyMessage = "A senha deve ter de 10 a 128 caracteres, com letra maiúscula, minúscula e número.";

    /// <summary>BCrypt com fator de custo 12 (hashes antigos continuam válidos e são verificados normalmente).</summary>
    public static string HashPassword(string pwd) => BCrypt.Net.BCrypt.HashPassword(pwd, 12);
    private static readonly string DummyHash = BCrypt.Net.BCrypt.HashPassword("nexo-dummy-password", 12);
    /// <summary>Verifica a senha gastando o mesmo tempo mesmo quando o usuário não existe (evita enumeração por tempo de resposta).</summary>
    public static bool VerifyPassword(string pwd, string? hash)
    {
        try { return BCrypt.Net.BCrypt.Verify(pwd, string.IsNullOrEmpty(hash) ? DummyHash : hash) && !string.IsNullOrEmpty(hash); }
        catch { return false; }
    }
}

