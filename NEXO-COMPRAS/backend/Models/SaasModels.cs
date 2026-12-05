namespace Nexo.Api.Models;

public static class Perfis
{
    public const string PlatformAdmin = "PlatformAdmin";
    public const string AdministradorGeral = "AdministradorGeral";
    public const string TenantAdmin = "TenantAdmin";
    public const string Administrador = "Administrador";
    public const string Comprador = "Comprador";
    public const string Gerente = "Gerente";
    public const string Financeiro = "Financeiro";
    public const string Estoquista = "Estoquista";
    public const string Operador = "Operador";
    public const string Visualizador = "Visualizador";
    public const string Buyer = "Buyer";
    public const string Viewer = "Viewer";

    public static readonly string[] Todos =
    {
        PlatformAdmin, AdministradorGeral, TenantAdmin, Administrador,
        Comprador, Gerente, Financeiro, Estoquista, Operador, Visualizador, Buyer, Viewer
    };
}

/// <summary>Evento de webhook/pagamento para idempotência estrita por gateway.</summary>
public class EventoPagamento : BaseEntity
{
    public Guid? TenantId { get; set; }
    public Tenant? Tenant { get; set; }
    public Guid? FaturaId { get; set; }
    public Fatura? Fatura { get; set; }
    public Guid? TransacaoPagamentoId { get; set; }
    public TransacaoPagamento? TransacaoPagamento { get; set; }
    public string Gateway { get; set; } = string.Empty;
    public string GatewayEventId { get; set; } = string.Empty;
    public string TipoEvento { get; set; } = string.Empty;
    public string StatusProcessamento { get; set; } = "Recebido"; // Recebido, Processado, Ignorado, Erro
    public DateTime RecebidoEm { get; set; } = DateTime.UtcNow;
    public DateTime? ProcessadoEm { get; set; }
    public string PayloadJson { get; set; } = "{}";
    public string ErroProcessamento { get; set; } = string.Empty;
}

public class CadastroPendente : BaseEntity
{
    public string RazaoSocial { get; set; } = string.Empty;
    public string NomeFantasia { get; set; } = string.Empty;
    public string Cnpj { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Telefone { get; set; } = string.Empty;
    public string AdminNome { get; set; } = string.Empty;
    public string AdminEmail { get; set; } = string.Empty;
    public string AdminSenhaHash { get; set; } = string.Empty;
    public Guid PlanoId { get; set; }
    public string Uf { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public decimal Valor { get; set; }
    public string Status { get; set; } = "Pendente";
    public string GatewayPaymentId { get; set; } = string.Empty;
    public string GatewayCustomerId { get; set; } = string.Empty;
    public string PixQrCode { get; set; } = string.Empty;
    public string PixCopiaECola { get; set; } = string.Empty;
    public string UrlPagamento { get; set; } = string.Empty;
    public DateTime ExpiraEm { get; set; }
    public Guid? TenantProvisionadoId { get; set; }
    public string Erro { get; set; } = string.Empty;
}

public static class StatusChamadoSuporte
{
    public const string Aberto = "Aberto";
    public const string EmAnalise = "EmAnalise";
    public const string AguardandoCliente = "AguardandoCliente";
    public const string Respondido = "Respondido";
    public const string Resolvido = "Resolvido";
    public const string Encerrado = "Encerrado";
}

public class ChamadoSuporte : BaseEntity, ITenantEntity
{
    public Guid TenantId { get; set; }
    public Tenant? Tenant { get; set; }
    public Guid? UsuarioId { get; set; }
    public Usuario? Usuario { get; set; }
    public string Protocolo { get; set; } = string.Empty; // NX-AAAA-NNNNNN
    public string Assunto { get; set; } = string.Empty;
    public string Categoria { get; set; } = string.Empty;
    public string Descricao { get; set; } = string.Empty;
    public string Status { get; set; } = StatusChamadoSuporte.Aberto;
    public string Prioridade { get; set; } = "Normal"; // Baixa, Normal, Alta, Critica
    public string EmpresaNome { get; set; } = string.Empty;
    public string EmpresaCnpj { get; set; } = string.Empty;
    public string UsuarioNome { get; set; } = string.Empty;
    public string UsuarioEmail { get; set; } = string.Empty;
    public string PaginaOrigem { get; set; } = string.Empty;
    public string VersaoApp { get; set; } = string.Empty;
    public string ObservacoesInternas { get; set; } = string.Empty;
    public DateTime? UltimaRespostaEm { get; set; }
    public DateTime? EncerradoEm { get; set; }

    public ICollection<MensagemChamadoSuporte> Mensagens { get; set; } = new List<MensagemChamadoSuporte>();
    public ICollection<AnexoChamadoSuporte> Anexos { get; set; } = new List<AnexoChamadoSuporte>();
}

public class MensagemChamadoSuporte : BaseEntity, ITenantEntity
{
    public Guid TenantId { get; set; }
    public Guid ChamadoSuporteId { get; set; }
    public ChamadoSuporte? Chamado { get; set; }
    public Guid? UsuarioId { get; set; }
    public string AutorNome { get; set; } = string.Empty;
    public string AutorEmail { get; set; } = string.Empty;
    public string TipoAutor { get; set; } = "Cliente"; // Cliente, Suporte, Sistema
    public string Mensagem { get; set; } = string.Empty;
    public bool Interna { get; set; }
    public string Canal { get; set; } = "Sistema"; // Sistema, Email
    public string MetadataJson { get; set; } = "{}";
}

public class AnexoChamadoSuporte : BaseEntity, ITenantEntity
{
    public Guid TenantId { get; set; }
    public Guid ChamadoSuporteId { get; set; }
    public ChamadoSuporte? Chamado { get; set; }
    public Guid? MensagemChamadoSuporteId { get; set; }
    public MensagemChamadoSuporte? Mensagem { get; set; }
    public string NomeArquivo { get; set; } = string.Empty;
    public string ContentType { get; set; } = string.Empty;
    public long Tamanho { get; set; }
    public string CaminhoStorage { get; set; } = string.Empty;
}

public class ImportacaoProduto : BaseEntity, ITenantEntity
{
    public Guid TenantId { get; set; }
    public Tenant? Tenant { get; set; }
    public Guid? UsuarioId { get; set; }
    public string NomeArquivo { get; set; } = string.Empty;
    public string TipoArquivo { get; set; } = string.Empty; // csv, xlsx
    public string Status { get; set; } = "Pendente"; // Pendente, Validando, Processando, Concluida, ConcluidaComErros, Falhou
    public int TotalLinhas { get; set; }
    public int LinhasProcessadas { get; set; }
    public int LinhasComSucesso { get; set; }
    public int LinhasComErro { get; set; }
    public DateTime? IniciadaEm { get; set; }
    public DateTime? ConcluidaEm { get; set; }
    public string Mensagem { get; set; } = string.Empty;
    public string ResumoJson { get; set; } = "{}";

    public ICollection<ImportacaoProdutoErro> Erros { get; set; } = new List<ImportacaoProdutoErro>();
}

public class ImportacaoProdutoErro : BaseEntity, ITenantEntity
{
    public Guid TenantId { get; set; }
    public Guid ImportacaoProdutoId { get; set; }
    public ImportacaoProduto? Importacao { get; set; }
    public int NumeroLinha { get; set; }
    public string Coluna { get; set; } = string.Empty;
    public string Valor { get; set; } = string.Empty;
    public string Mensagem { get; set; } = string.Empty;
    public string DadosLinhaJson { get; set; } = "{}";
}

public class Notificacao : BaseEntity, ITenantEntity
{
    public Guid TenantId { get; set; }
    public Tenant? Tenant { get; set; }
    public Guid? UsuarioId { get; set; }
    public Usuario? Usuario { get; set; }
    public string Tipo { get; set; } = string.Empty;
    public string Titulo { get; set; } = string.Empty;
    public string Mensagem { get; set; } = string.Empty;
    public string Link { get; set; } = string.Empty;
    public bool Lida { get; set; }
    public DateTime? LidaEm { get; set; }
    public string ReferenciaTipo { get; set; } = string.Empty;
    public string ReferenciaId { get; set; } = string.Empty;
    public string MetadataJson { get; set; } = "{}";
}
