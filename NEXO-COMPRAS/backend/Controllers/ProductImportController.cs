using System.Globalization;
using System.IO.Compression;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Xml.Linq;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nexo.Api.Data;
using Nexo.Api.Models;
using Nexo.Api.MultiTenancy;
using Nexo.Api.Services;

namespace Nexo.Api.Controllers;

[ApiController]
[Route("api/produtos/importacoes")]
[Authorize(Roles = "TenantAdmin,Buyer")]
public sealed class ProductImportController(
    NexoDbContext db,
    ITenantContext tenant,
    IAssinaturaService assinaturaService,
    IAuditService audit) : ControllerBase
{
    private const int MaxFileBytes = 10 * 1024 * 1024;
    private const int MaxRows = 10_000;

    [HttpGet("modelo")]
    public IActionResult DownloadTemplate()
    {
        const string csv = "codigo;descricao;codigo_barras;categoria;unidade;custo;preco_venda;estoque_atual;estoque_minimo;fornecedor;ativo\r\n" +
                           "SKU-001;Exemplo de produto;;Geral;UN;0,00;0,00;0;0;;sim\r\n";
        return File(Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(csv)).ToArray(), "text/csv; charset=utf-8", "modelo-importacao-produtos.csv");
    }

    [HttpPost("previa")]
    [RequestSizeLimit(MaxFileBytes)]
    public async Task<IActionResult> Preview([FromForm] IFormFile? arquivo, CancellationToken cancellationToken)
    {
        if (tenant.CurrentTenantId is not Guid tenantId) return Forbid();
        if (arquivo == null || arquivo.Length == 0 || arquivo.Length > MaxFileBytes)
            return BadRequest(new { erro = "Envie um arquivo não vazio de até 10 MB." });

        var extension = Path.GetExtension(arquivo.FileName).ToLowerInvariant();
        if (extension is not (".csv" or ".xlsx"))
            return BadRequest(new { erro = "Formato inválido. Envie um arquivo CSV ou XLSX." });

        List<List<string>> table;
        try
        {
            await using var stream = arquivo.OpenReadStream();
            table = extension == ".csv"
                ? await ReadCsvAsync(stream, cancellationToken)
                : await ReadXlsxAsync(stream, cancellationToken);
        }
        catch (InvalidDataException ex)
        {
            return BadRequest(new { erro = ex.Message });
        }

        if (table.Count < 2) return BadRequest(new { erro = "A planilha precisa conter cabeçalho e ao menos uma linha de dados." });
        if (table.Count - 1 > MaxRows) return BadRequest(new { erro = $"O arquivo excede o limite de {MaxRows} linhas." });

        var headers = table[0].Select(NormalizeHeader).ToList();
        var codeColumn = FindColumn(headers, "codigo", "codigoerp", "codigodoproduto");
        var descriptionColumn = FindColumn(headers, "descricao", "nome", "produto");
        if (codeColumn < 0 || descriptionColumn < 0)
            return BadRequest(new { erro = "As colunas 'codigo' e 'descricao' são obrigatórias." });

        var existingProducts = await db.Produtos.Where(p => p.TenantId == tenantId).ToListAsync(cancellationToken);
        var existingByCode = existingProducts
            .Where(p => !string.IsNullOrWhiteSpace(p.CodigoErp))
            .GroupBy(p => p.CodigoErp, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(group => group.Key, group => group.First(), StringComparer.OrdinalIgnoreCase);
        var suppliers = await db.Fornecedores.Where(f => f.TenantId == tenantId && f.Ativo).ToListAsync(cancellationToken);
        var seenCodes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var rows = new List<ImportRow>();
        var errors = new List<ImportError>();

        for (var index = 1; index < table.Count; index++)
        {
            var cells = table[index];
            if (cells.All(string.IsNullOrWhiteSpace)) continue;
            string Cell(int column) => column >= 0 && column < cells.Count ? cells[column].Trim() : string.Empty;
            var lineNumber = index + 1;
            var code = Cell(codeColumn);
            var description = Cell(descriptionColumn);
            if (string.IsNullOrWhiteSpace(code) || code.Length > 100)
                errors.Add(new(lineNumber, "codigo", code, "Código obrigatório (máximo 100 caracteres)."));
            if (string.IsNullOrWhiteSpace(description) || description.Length > 255)
                errors.Add(new(lineNumber, "descricao", description, "Descrição obrigatória (máximo 255 caracteres)."));
            if (!string.IsNullOrWhiteSpace(code) && !seenCodes.Add(code))
                errors.Add(new(lineNumber, "codigo", code, "Código duplicado no próprio arquivo."));

            var cost = ReadDecimal(Cell(FindColumn(headers, "custo", "custoatual", "custodecompra")), lineNumber, "custo", errors);
            var salePrice = ReadDecimal(Cell(FindColumn(headers, "precovenda", "preco")), lineNumber, "preco_venda", errors);
            var stock = ReadNullableDecimal(Cell(FindColumn(headers, "estoqueatual", "estoque")), lineNumber, "estoque_atual", errors);
            var minimum = ReadDecimal(Cell(FindColumn(headers, "estoqueminimo")), lineNumber, "estoque_minimo", errors);
            var barcode = Cell(FindColumn(headers, "codigobarras", "ean"));
            var category = Cell(FindColumn(headers, "categoria", "grupo"));
            var unit = Cell(FindColumn(headers, "unidade"));
            var supplierName = Cell(FindColumn(headers, "fornecedor"));
            var activeText = Cell(FindColumn(headers, "ativo", "status"));
            var active = ParseActive(activeText, lineNumber, errors);
            Guid? supplierId = null;
            if (!string.IsNullOrWhiteSpace(supplierName))
            {
                var supplier = suppliers.FirstOrDefault(s =>
                    string.Equals(s.NomeFantasia, supplierName, StringComparison.OrdinalIgnoreCase)
                    || string.Equals(s.RazaoSocial, supplierName, StringComparison.OrdinalIgnoreCase));
                if (supplier == null)
                    errors.Add(new(lineNumber, "fornecedor", supplierName, "Fornecedor não encontrado nesta empresa."));
                else supplierId = supplier.Id;
            }

            if (barcode.Length > 50 || category.Length > 100 || unit.Length > 10)
                errors.Add(new(lineNumber, "campos", string.Empty, "Código de barras, categoria ou unidade excede o tamanho permitido."));
            if (!string.IsNullOrWhiteSpace(code) && existingByCode.TryGetValue(code, out var existing))
                rows.Add(new(lineNumber, code, description, barcode, unit, category, cost, salePrice, stock, minimum, supplierId, active, existing.Id));
            else
                rows.Add(new(lineNumber, code, description, barcode, unit, category, cost, salePrice, stock, minimum, supplierId, active, null));
        }

        var import = new ImportacaoProduto
        {
            TenantId = tenantId,
            UsuarioId = tenant.CurrentUserId,
            NomeArquivo = Path.GetFileName(arquivo.FileName),
            TipoArquivo = extension.TrimStart('.'),
            Status = "Pendente",
            TotalLinhas = rows.Count,
            LinhasComSucesso = rows.Count - errors.Select(e => e.Line).Distinct().Count(),
            LinhasComErro = errors.Select(e => e.Line).Distinct().Count(),
            Mensagem = "Prévia gerada; confirme para aplicar somente as linhas válidas.",
            ResumoJson = JsonSerializer.Serialize(rows)
        };
        foreach (var error in errors)
        {
            import.Erros.Add(new ImportacaoProdutoErro
            {
                TenantId = tenantId,
                NumeroLinha = error.Line,
                Coluna = error.Column,
                Valor = error.Value,
                Mensagem = error.Message,
                DadosLinhaJson = "{}"
            });
        }
        db.ImportacoesProduto.Add(import);
        await db.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            import.Id,
            import.Status,
            import.TotalLinhas,
            import.LinhasComSucesso,
            import.LinhasComErro,
            Atualizacoes = rows.Count(r => r.ExistingProductId.HasValue),
            Erros = errors
        });
    }

    [HttpPost("{id:guid}/confirmar")]
    public async Task<IActionResult> Confirm(Guid id, CancellationToken cancellationToken)
    {
        if (tenant.CurrentTenantId is not Guid tenantId) return Forbid();
        var import = await db.ImportacoesProduto.Include(x => x.Erros)
            .FirstOrDefaultAsync(x => x.Id == id && x.TenantId == tenantId, cancellationToken);
        if (import == null) return NotFound(new { erro = "Importação não encontrada." });
        if (import.Status != "Pendente") return Conflict(new { erro = "Esta importação já foi processada." });

        var rows = JsonSerializer.Deserialize<List<ImportRow>>(import.ResumoJson) ?? [];
        var invalidLines = import.Erros.Select(e => e.NumeroLinha).ToHashSet();
        var validRows = rows.Where(r => !invalidLines.Contains(r.Line)).ToList();
        var newRows = validRows.Count(r => r.ExistingProductId == null);
        if (newRows > 0)
        {
            var (allowed, message) = await assinaturaService.ValidarLimiteAsync(tenantId, "Produto", newRows);
            if (!allowed)
            {
                var plano = await db.Tenants.Include(t => t.Plano).Where(t => t.Id == tenantId)
                    .Select(t => t.Plano).FirstOrDefaultAsync();
                var atual = await db.Produtos.CountAsync(p => p.TenantId == tenantId && p.Ativo);
                var limite = plano?.MaxProdutos ?? 0;
                return StatusCode(StatusCodes.Status403Forbidden, new
                {
                    codigo = "PLAN_LIMIT_REACHED",
                    recurso = "produtos",
                    limite,
                    atual,
                    mensagem = message,
                    upgradeDisponivel = true
                });
            }
        }

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var codes = validRows.Select(r => r.Code).ToHashSet(StringComparer.OrdinalIgnoreCase);
        var current = await db.Produtos.Where(p => p.TenantId == tenantId && codes.Contains(p.CodigoErp))
            .ToListAsync(cancellationToken);
        var currentByCode = current.ToDictionary(p => p.CodigoErp, StringComparer.OrdinalIgnoreCase);
        var inserted = 0;
        var updated = 0;
        foreach (var row in validRows)
        {
            if (!currentByCode.TryGetValue(row.Code, out var product))
            {
                product = new Produto { TenantId = tenantId, CodigoErp = row.Code, Origem = "importacao" };
                db.Produtos.Add(product);
                currentByCode.Add(row.Code, product);
                inserted++;
            }
            else updated++;

            product.Descricao = row.Description;
            product.CodigoBarras = row.Barcode;
            product.Unidade = string.IsNullOrWhiteSpace(row.Unit) ? "UN" : row.Unit.ToUpperInvariant();
            product.Grupo = row.Category;
            product.Categoria = row.Category;
            product.CustoAtual = row.Cost;
            product.UltimoCusto = row.Cost;
            product.PrecoVenda = row.SalePrice;
            product.EstoqueAtual = row.Stock;
            product.EstoqueMinimo = row.MinimumStock;
            product.FornecedorVinculadoId = row.SupplierId;
            product.Ativo = row.Active;
        }

        import.Status = import.LinhasComErro == 0 ? "Concluida" : "ConcluidaComErros";
        import.LinhasProcessadas = rows.Count;
        import.LinhasComSucesso = validRows.Count;
        import.ConcluidaEm = DateTime.UtcNow;
        import.Mensagem = $"Importação aplicada: {inserted} criados, {updated} atualizados e {import.LinhasComErro} com erro.";
        audit.Add("ProdutosImportados", "ImportacaoProduto", import.Id.ToString(),
            new { inserted, updated, import.LinhasComErro }, tenantId, tenant.CurrentUserId);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return Ok(new { import.Id, import.Status, inserted, updated, import.LinhasComErro, import.Mensagem });
    }

    [HttpGet]
    public async Task<IActionResult> History(CancellationToken cancellationToken)
    {
        if (tenant.CurrentTenantId is not Guid tenantId) return Forbid();
        var history = await db.ImportacoesProduto.AsNoTracking().Where(x => x.TenantId == tenantId)
            .OrderByDescending(x => x.DataCriacao)
            .Select(x => new { x.Id, x.NomeArquivo, x.TipoArquivo, x.Status, x.TotalLinhas, x.LinhasComSucesso, x.LinhasComErro, x.Mensagem, x.DataCriacao, x.ConcluidaEm })
            .ToListAsync(cancellationToken);
        return Ok(history);
    }

    [HttpGet("{id:guid}/erros")]
    public async Task<IActionResult> Errors(Guid id, CancellationToken cancellationToken)
    {
        if (tenant.CurrentTenantId is not Guid tenantId) return Forbid();
        if (!await db.ImportacoesProduto.AnyAsync(x => x.Id == id && x.TenantId == tenantId, cancellationToken))
            return NotFound(new { erro = "Importação não encontrada." });
        return Ok(await db.ImportacaoProdutoErros.AsNoTracking()
            .Where(x => x.ImportacaoProdutoId == id && x.TenantId == tenantId)
            .OrderBy(x => x.NumeroLinha)
            .ToListAsync(cancellationToken));
    }

    private static async Task<List<List<string>>> ReadCsvAsync(Stream stream, CancellationToken cancellationToken)
    {
        using var reader = new StreamReader(stream, Encoding.UTF8, true, 1024, true);
        var content = await reader.ReadToEndAsync(cancellationToken);
        var firstLine = content.Split('\n', 2)[0];
        var delimiter = firstLine.Count(c => c == ';') > firstLine.Count(c => c == ',') ? ';' : ',';
        return ParseCsv(content, delimiter);
    }

    private static List<List<string>> ParseCsv(string content, char delimiter)
    {
        var rows = new List<List<string>>();
        var row = new List<string>();
        var cell = new StringBuilder();
        var quoted = false;
        for (var i = 0; i < content.Length; i++)
        {
            var c = content[i];
            if (c == '"')
            {
                if (quoted && i + 1 < content.Length && content[i + 1] == '"') { cell.Append('"'); i++; }
                else quoted = !quoted;
            }
            else if (c == delimiter && !quoted) { row.Add(cell.ToString()); cell.Clear(); }
            else if ((c == '\r' || c == '\n') && !quoted)
            {
                if (c == '\r' && i + 1 < content.Length && content[i + 1] == '\n') i++;
                row.Add(cell.ToString()); cell.Clear();
                if (row.Any(x => !string.IsNullOrWhiteSpace(x))) rows.Add(row);
                row = [];
            }
            else cell.Append(c);
        }
        if (quoted) throw new InvalidDataException("CSV inválido: aspas sem fechamento.");
        if (cell.Length > 0 || row.Count > 0) { row.Add(cell.ToString()); rows.Add(row); }
        return rows;
    }

    private static async Task<List<List<string>>> ReadXlsxAsync(Stream stream, CancellationToken cancellationToken)
    {
        using var archive = new ZipArchive(stream, ZipArchiveMode.Read, leaveOpen: true);
        if (archive.Entries.Sum(e => e.Length) > 20 * 1024 * 1024)
            throw new InvalidDataException("A planilha XLSX excede o limite descompactado permitido.");
        var workbook = archive.GetEntry("xl/workbook.xml") ?? throw new InvalidDataException("Arquivo XLSX inválido.");
        var relationships = archive.GetEntry("xl/_rels/workbook.xml.rels") ?? throw new InvalidDataException("Arquivo XLSX inválido.");
        var workbookXml = await LoadXmlAsync(workbook, cancellationToken);
        var relationshipsXml = await LoadXmlAsync(relationships, cancellationToken);
        XNamespace relNs = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
        XNamespace packageRelNs = "http://schemas.openxmlformats.org/package/2006/relationships";
        var relationId = workbookXml.Descendants().FirstOrDefault(e => e.Name.LocalName == "sheet")?.Attribute(relNs + "id")?.Value;
        var target = relationshipsXml.Descendants(packageRelNs + "Relationship")
            .FirstOrDefault(e => (string?)e.Attribute("Id") == relationId)?.Attribute("Target")?.Value;
        if (string.IsNullOrWhiteSpace(target) || target.Contains("..", StringComparison.Ordinal))
            throw new InvalidDataException("A primeira planilha do XLSX não pôde ser localizada.");
        var sheetPath = target.StartsWith('/') ? target.TrimStart('/') : $"xl/{target.TrimStart('/')}";
        var sheetEntry = archive.GetEntry(sheetPath) ?? throw new InvalidDataException("A primeira planilha do XLSX não pôde ser aberta.");
        var sheet = await LoadXmlAsync(sheetEntry, cancellationToken);
        var shared = archive.GetEntry("xl/sharedStrings.xml");
        var sharedStrings = shared == null
            ? []
            : (await LoadXmlAsync(shared, cancellationToken)).Descendants()
                .Where(e => e.Name.LocalName == "si")
                .Select(si => string.Concat(si.Descendants().Where(t => t.Name.LocalName == "t").Select(t => t.Value)))
                .ToList();

        var table = new List<List<string>>();
        foreach (var row in sheet.Descendants().Where(e => e.Name.LocalName == "row"))
        {
            var cells = new List<string>();
            foreach (var cell in row.Elements().Where(e => e.Name.LocalName == "c"))
            {
                var address = (string?)cell.Attribute("r") ?? "";
                var column = ColumnIndex(address);
                while (cells.Count <= column) cells.Add(string.Empty);
                var value = cell.Elements().FirstOrDefault(e => e.Name.LocalName == "v")?.Value ?? "";
                if ((string?)cell.Attribute("t") == "s" && int.TryParse(value, out var sharedIndex))
                    value = sharedIndex >= 0 && sharedIndex < sharedStrings.Count ? sharedStrings[sharedIndex] : "";
                else if ((string?)cell.Attribute("t") == "inlineStr")
                    value = string.Concat(cell.Descendants().Where(e => e.Name.LocalName == "t").Select(e => e.Value));
                cells[column] = value;
            }
            if (cells.Any(x => !string.IsNullOrWhiteSpace(x))) table.Add(cells);
        }
        return table;
    }

    private static async Task<XDocument> LoadXmlAsync(ZipArchiveEntry entry, CancellationToken cancellationToken)
    {
        await using var entryStream = entry.Open();
        return await XDocument.LoadAsync(entryStream, LoadOptions.None, cancellationToken);
    }

    private static int ColumnIndex(string address)
    {
        var letters = new string(address.TakeWhile(char.IsLetter).ToArray());
        var result = 0;
        foreach (var letter in letters) result = result * 26 + char.ToUpperInvariant(letter) - 'A' + 1;
        return Math.Max(0, result - 1);
    }

    private static int FindColumn(IReadOnlyList<string> headers, params string[] aliases)
    {
        for (var i = 0; i < headers.Count; i++)
            if (aliases.Contains(headers[i], StringComparer.Ordinal)) return i;
        return -1;
    }

    private static string NormalizeHeader(string value)
    {
        var normalized = value.Normalize(NormalizationForm.FormD);
        var plain = new string(normalized.Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark).ToArray());
        return Regex.Replace(plain.ToLowerInvariant(), "[^a-z0-9]", "");
    }

    private static decimal ReadDecimal(string value, int line, string column, List<ImportError> errors)
    {
        if (string.IsNullOrWhiteSpace(value)) return 0m;
        if (TryDecimal(value, out var result) && result >= 0m && result <= 999_999_999m) return result;
        errors.Add(new(line, column, value, "Valor numérico inválido ou negativo."));
        return 0m;
    }

    private static decimal? ReadNullableDecimal(string value, int line, string column, List<ImportError> errors)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        if (TryDecimal(value, out var result)) return result;
        errors.Add(new(line, column, value, "Valor numérico inválido."));
        return null;
    }

    private static bool TryDecimal(string value, out decimal result)
    {
        var culture = value.Contains(',') ? CultureInfo.GetCultureInfo("pt-BR") : CultureInfo.InvariantCulture;
        return decimal.TryParse(value, NumberStyles.Number, culture, out result);
    }

    private static bool ParseActive(string value, int line, List<ImportError> errors)
    {
        if (string.IsNullOrWhiteSpace(value) || value.Equals("sim", StringComparison.OrdinalIgnoreCase)
            || value.Equals("true", StringComparison.OrdinalIgnoreCase) || value == "1") return true;
        if (value.Equals("não", StringComparison.OrdinalIgnoreCase) || value.Equals("nao", StringComparison.OrdinalIgnoreCase)
            || value.Equals("false", StringComparison.OrdinalIgnoreCase) || value == "0") return false;
        errors.Add(new(line, "ativo", value, "Use sim/não ou true/false."));
        return true;
    }

    private sealed record ImportRow(
        int Line,
        string Code,
        string Description,
        string Barcode,
        string Unit,
        string Category,
        decimal Cost,
        decimal SalePrice,
        decimal? Stock,
        decimal MinimumStock,
        Guid? SupplierId,
        bool Active,
        Guid? ExistingProductId);

    private sealed record ImportError(int Line, string Column, string Value, string Message);
}
