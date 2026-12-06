using System.Net.Mail;

namespace Nexo.Api.Security;

public static class InputValidators
{
    public static bool IsValidEmail(string? email)
    {
        if (string.IsNullOrWhiteSpace(email)) return false;
        var trimmed = email.Trim();
        if (trimmed.Length > 254 || trimmed.Any(char.IsWhiteSpace)) return false;

        try
        {
            var parsed = new MailAddress(trimmed);
            if (!string.Equals(parsed.Address, trimmed, StringComparison.OrdinalIgnoreCase))
                return false;

            var atIndex = trimmed.IndexOf('@');
            if (atIndex <= 0 || atIndex != trimmed.LastIndexOf('@')) return false;

            var domain = trimmed[(atIndex + 1)..];
            if (domain.StartsWith('.') || domain.EndsWith('.') || domain.Contains("..")) return false;

            var parts = domain.Split('.');
            if (parts.Length < 2) return false;

            var tld = parts[^1];
            return tld.Length >= 2 && tld.All(char.IsLetter);
        }
        catch (FormatException)
        {
            return false;
        }
    }

    public static bool TryNormalizePhoneBR(string? phone, out string normalized)
    {
        normalized = string.Empty;
        if (string.IsNullOrWhiteSpace(phone)) return false;

        var digits = new string(phone.Where(char.IsDigit).ToArray());
        if ((digits.Length == 12 || digits.Length == 13) && digits.StartsWith("55", StringComparison.Ordinal))
            digits = digits[2..];

        if (digits.Length is not (10 or 11)) return false;

        if (!int.TryParse(digits[..2], out var ddd) || ddd < 11 || ddd > 99 || ddd % 10 == 0)
            return false;

        if (digits.Distinct().Count() <= 1) return false;
        var subscriber = digits[2..];
        if (subscriber.All(c => c == '0')) return false;

        if (digits.Length == 11 && digits[2] != '9') return false;
        if (digits.Length == 10 && digits[2] is not ('2' or '3' or '4' or '5')) return false;

        normalized = $"55{digits}";
        return true;
    }
}
