using Microsoft.EntityFrameworkCore;

namespace IShowChat.Data;

// Separate context keeps the Azure SQL migration history and snapshot intact.
public sealed class PostgresDbContext(DbContextOptions<PostgresDbContext> options) : AppDbContext(options)
{
    public const string Schema = "ishowchat";

    protected override void OnModelCreating(ModelBuilder model)
    {
        base.OnModelCreating(model);
        model.HasDefaultSchema(Schema);
    }
}
