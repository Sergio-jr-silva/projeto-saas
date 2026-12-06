using Nexo.Api.Security;
using Xunit;

namespace Nexo.Api.Tests;

public class InputValidationAndPrivacyTests
{
    [Theory]
    [InlineData("usuario@gmail.com", true)]
    [InlineData("empresa@outlook.com", true)]
    [InlineData("compras@minhaempresa.ind.br", true)]
    [InlineData("  usuario@empresa.com.br  ", true)]
    [InlineData("aaaaaaaaa", false)]
    [InlineData("usuario@", false)]
    [InlineData("@gmail.com", false)]
    [InlineData("usuario.gmail.com", false)]
    [InlineData("usuario@@gmail.com", false)]
    [InlineData("usuario@localhost", false)]
    [InlineData("", false)]
    public void EmailValidation_HandlesValidAndInvalidInputs(string email, bool expected)
    {
        Assert.Equal(expected, InputValidators.IsValidEmail(email));
    }

    [Theory]
    [InlineData("(81) 99999-9999", true, "5581999999999")]
    [InlineData("(81) 3333-3333", true, "558133333333")]
    [InlineData("(11) 98765-4321", true, "5511987654321")]
    [InlineData("1133334444", true, "551133334444")]
    [InlineData("5581988887777", true, "5581988887777")]
    [InlineData("aaaaaaaaaaaa", false, "")]
    [InlineData("12345", false, "")]
    [InlineData("(00) 99999-9999", false, "")]
    [InlineData("(10) 99999-9999", false, "")]
    [InlineData("(81) 99999-99999", false, "")]
    [InlineData("99999999999", false, "")]
    [InlineData("(81) 1234-5678", false, "")]
    public void PhoneValidation_NormalizesValidBrazilianPhonesAndRejectsInvalid(string phone, bool expected, string expectedNormalized)
    {
        var ok = InputValidators.TryNormalizePhoneBR(phone, out var normalized);
        Assert.Equal(expected, ok);
        if (expected)
            Assert.Equal(expectedNormalized, normalized);
    }

    [Theory]
    [InlineData("nexo2026", true)]
    [InlineData("SenhaForte@2026!", true)]
    [InlineData("abc12345", true)]
    [InlineData("12345678", false)]
    [InlineData("abcdefgh", false)]
    [InlineData("nexo12", false)]
    [InlineData("senha12345", false)]
    [InlineData("", false)]
    public void PasswordPolicy_EnforcesMinimumRequirementsWithoutArbitraryMax(string password, bool expected)
    {
        Assert.Equal(expected, Secrets.PasswordIsStrong(password));
    }
}
