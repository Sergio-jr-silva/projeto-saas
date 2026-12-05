using System.Net;
using System.Net.Mail;

namespace Nexo.Api.Services;

public enum EmailTemplate
{
    BoasVindas,
    ConfirmacaoCadastro,
    RecuperacaoSenha,
    ConfirmacaoPagamento,
    PagamentoPendente,
    AssinaturaAtivada,
    AvisoVencimento,
    PagamentoRecusado,
    Cancelamento,
    AberturaChamado,
    AtualizacaoChamado,
    RespostaSuporte,
    EncerramentoChamado,
    AvisoFimTeste,
    PeriodoTesteTerminado,
    AssinaturaRenovada
}

public sealed record EmailSendResult(bool Configurado, bool Enviado, string? Motivo = null);

public interface IEmailService
{
    Task<EmailSendResult> SendTemplateAsync(
        string destinatario,
        EmailTemplate template,
        IReadOnlyDictionary<string, string>? valores = null,
        CancellationToken cancellationToken = default);
}

public sealed class SmtpEmailService(ILogger<SmtpEmailService> logger) : IEmailService
{
    private static readonly IReadOnlyDictionary<EmailTemplate, (string Subject, string Title, string Body)> Templates =
        new Dictionary<EmailTemplate, (string, string, string)>
        {
            [EmailTemplate.BoasVindas] = ("Bem-vindo ao Nexo Compras!", "Boas-vindas", "Sua empresa já pode começar a organizar compras e cotações. Seu teste grátis de 7 dias foi ativado."),
            [EmailTemplate.ConfirmacaoCadastro] = ("Cadastro recebido", "Cadastro recebido", "Recebemos seu cadastro e os próximos passos estão abaixo."),
            [EmailTemplate.RecuperacaoSenha] = ("Recuperação de acesso", "Recuperação de acesso", "Use o link seguro abaixo para redefinir sua senha."),
            [EmailTemplate.ConfirmacaoPagamento] = ("Pagamento confirmado — Nexo Compras.", "Pagamento confirmado", "Confirmamos o recebimento do pagamento e liberamos seu acesso."),
            [EmailTemplate.PagamentoPendente] = ("Pagamento pendente", "Pagamento pendente", "A cobrança está aguardando confirmação."),
            [EmailTemplate.AssinaturaAtivada] = ("Assinatura ativada", "Assinatura ativada", "O plano contratado está disponível para sua empresa."),
            [EmailTemplate.AvisoVencimento] = ("Aviso de vencimento", "Aviso de vencimento", "Há uma cobrança próxima do vencimento."),
            [EmailTemplate.PagamentoRecusado] = ("Pagamento não confirmado", "Pagamento não confirmado", "Não recebemos a confirmação do pagamento. Verifique a cobrança no painel."),
            [EmailTemplate.Cancelamento] = ("Assinatura cancelada", "Assinatura cancelada", "A alteração da assinatura foi registrada."),
            [EmailTemplate.AberturaChamado] = ("Solicitação de suporte recebida", "Chamado aberto", "Registramos sua solicitação de suporte."),
            [EmailTemplate.AtualizacaoChamado] = ("Atualização da solicitação", "Chamado atualizado", "O status da sua solicitação foi atualizado."),
            [EmailTemplate.RespostaSuporte] = ("Resposta do suporte", "Resposta do suporte", "Há uma nova resposta para sua solicitação."),
            [EmailTemplate.EncerramentoChamado] = ("Solicitação encerrada", "Chamado encerrado", "Sua solicitação de suporte foi encerrada."),
            [EmailTemplate.AvisoFimTeste] = ("Seu teste grátis do Nexo Compras está chegando ao fim.", "Teste grátis quase terminando", "Restam poucos dias do seu período gratuito. Escolha um plano e renove seu acesso."),
            [EmailTemplate.PeriodoTesteTerminado] = ("Seu período gratuito terminou.", "Período gratuito encerrado", "Os dados da sua empresa foram preservados. Renove o plano para voltar a utilizar o sistema."),
            [EmailTemplate.AssinaturaRenovada] = ("Sua assinatura do Nexo Compras foi renovada.", "Assinatura renovada", "A assinatura foi renovada e seu acesso foi liberado.")
        };

    public async Task<EmailSendResult> SendTemplateAsync(
        string destinatario,
        EmailTemplate template,
        IReadOnlyDictionary<string, string>? valores = null,
        CancellationToken cancellationToken = default)
    {
        var host = Environment.GetEnvironmentVariable("SMTP_HOST");
        var user = Environment.GetEnvironmentVariable("SMTP_USER");
        var password = Environment.GetEnvironmentVariable("SMTP_PASS");
        var from = Environment.GetEnvironmentVariable("EMAIL_FROM");
        if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(user)
            || string.IsNullOrWhiteSpace(password) || string.IsNullOrWhiteSpace(from)
            || !int.TryParse(Environment.GetEnvironmentVariable("SMTP_PORT"), out var port)
            || port is < 1 or > 65535)
        {
            logger.LogWarning("E-mail não enviado: SMTP não configurado. Tipo de mensagem: {Template}", template);
            return new EmailSendResult(false, false, "Envio de e-mail não configurado.");
        }

        try
        {
            var content = Render(template, valores);
            using var message = new MailMessage(new MailAddress(from, "Nexo Compras"), new MailAddress(destinatario))
            {
                Subject = content.Subject,
                Body = content.Html,
                IsBodyHtml = true
            };
            using var client = new SmtpClient(host, port)
            {
                EnableSsl = true,
                Credentials = new NetworkCredential(user, password)
            };
            await client.SendMailAsync(message, cancellationToken);
            return new EmailSendResult(true, true);
        }
        catch (Exception ex) when (ex is SmtpException or FormatException or InvalidOperationException)
        {
            logger.LogError(ex, "Falha ao enviar e-mail de tipo {Template}.", template);
            return new EmailSendResult(true, false, "Falha ao enviar o e-mail; a operação foi registrada.");
        }
    }

    private static (string Subject, string Html) Render(EmailTemplate template, IReadOnlyDictionary<string, string>? values)
    {
        var content = Templates[template];
        string Value(string key) => WebUtility.HtmlEncode(values != null && values.TryGetValue(key, out var value) ? value : "");
        var detail = Value("mensagem");
        var link = values != null && values.TryGetValue("link", out var rawLink) ? rawLink : "";
        var safeLink = Uri.TryCreate(link, UriKind.Absolute, out var uri)
            && uri.Scheme == Uri.UriSchemeHttps
            ? $"<p><a href=\"{WebUtility.HtmlEncode(uri.AbsoluteUri)}\">Acessar Nexo Compras</a></p>"
            : "";
        var greeting = Value("nome");
        var extra = string.IsNullOrWhiteSpace(detail) ? "" : $"<p>{detail}</p>";
        return (content.Subject,
            $"<!doctype html><html lang=\"pt-BR\"><body style=\"margin:0;background:#f4f6fb;font-family:Arial,sans-serif;color:#1f2937\">" +
            $"<main style=\"max-width:620px;margin:32px auto;padding:32px;background:#fff;border-radius:12px\">" +
            $"<p style=\"color:#2563eb;font-weight:700\">NEXO COMPRAS</p><h1>{content.Title}</h1>" +
            $"{(string.IsNullOrEmpty(greeting) ? "" : $"<p>Olá, {greeting}.</p>")}<p>{content.Body}</p>{extra}{safeLink}" +
            "<hr><p style=\"font-size:12px;color:#6b7280\">Mensagem automática do Nexo Compras. Não envie senhas ou códigos de acesso por e-mail.</p></main></body></html>");
    }
}
