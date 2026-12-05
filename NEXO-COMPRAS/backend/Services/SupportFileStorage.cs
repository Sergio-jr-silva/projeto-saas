namespace Nexo.Api.Services;

public interface ISupportFileStorage
{
    Task<string> SaveAsync(Guid tenantId, Guid ticketId, string extension, Stream content, CancellationToken cancellationToken);
    Stream Open(string relativePath);
}

public sealed class SupportFileStorage : ISupportFileStorage
{
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
        { ".pdf", ".png", ".jpg", ".jpeg", ".txt" };

    public async Task<string> SaveAsync(Guid tenantId, Guid ticketId, string extension, Stream content, CancellationToken cancellationToken)
    {
        var rootValue = Environment.GetEnvironmentVariable("STORAGE_ROOT");
        if (string.IsNullOrWhiteSpace(rootValue))
            throw new InvalidOperationException("STORAGE_ROOT não está configurado para anexos persistentes.");
        if (!AllowedExtensions.Contains(extension))
            throw new ArgumentException("Extensão de anexo não permitida.", nameof(extension));

        var root = Path.GetFullPath(rootValue);
        var relative = Path.Combine("tenants", tenantId.ToString("N"), "support", ticketId.ToString("N"), $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}");
        var fullPath = Resolve(root, relative);
        Directory.CreateDirectory(Path.GetDirectoryName(fullPath)!);
        await using var target = new FileStream(fullPath, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, FileOptions.Asynchronous);
        await content.CopyToAsync(target, cancellationToken);
        return relative;
    }

    public Stream Open(string relativePath)
    {
        var rootValue = Environment.GetEnvironmentVariable("STORAGE_ROOT");
        if (string.IsNullOrWhiteSpace(rootValue))
            throw new InvalidOperationException("STORAGE_ROOT não está configurado para anexos persistentes.");
        return File.OpenRead(Resolve(Path.GetFullPath(rootValue), relativePath));
    }

    private static string Resolve(string root, string relative)
    {
        if (Path.IsPathRooted(relative))
            throw new InvalidOperationException("Caminho de anexo inválido.");
        var full = Path.GetFullPath(Path.Combine(root, relative));
        var rootWithSeparator = root.TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar) + Path.DirectorySeparatorChar;
        if (!full.StartsWith(rootWithSeparator, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Caminho de anexo inválido.");
        return full;
    }
}
