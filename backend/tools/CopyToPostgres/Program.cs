using System.Data;
using IShowChat.Data;
using IShowChat.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;

// Offline, one-time copy for the small IShowChat dataset. Stop writers before --commit.
if (args is not ["--check" or "--commit" or "--verify"])
    throw new ArgumentException("Choose --check (rollback), --commit (empty target only), or --verify.");

var sourceConnection = Environment.GetEnvironmentVariable("ConnectionStrings__DefaultConnection")
    ?? throw new InvalidOperationException("Missing SQL Server source.");
var targetConnection = new NpgsqlConnectionStringBuilder(
    Environment.GetEnvironmentVariable("ConnectionStrings__Postgres")
    ?? throw new InvalidOperationException("Missing PostgreSQL target."));
if (targetConnection.Host is not ("127.0.0.1" or "localhost") && targetConnection.SslMode != SslMode.VerifyFull)
    throw new InvalidOperationException("Use SSL Mode=VerifyFull for remote targets.");

await using var source = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
    .UseSqlServer(sourceConnection).Options);
await using var target = new PostgresDbContext(new DbContextOptionsBuilder<PostgresDbContext>()
    .UseNpgsql(targetConnection.ConnectionString, o =>
        o.MigrationsHistoryTable("__EFMigrationsHistory", PostgresDbContext.Schema)).Options);
if ((await source.Database.GetPendingMigrationsAsync()).Any() ||
    (await target.Database.GetPendingMigrationsAsync()).Any())
    throw new InvalidOperationException("Check schema migrations before copying.");

var verifyOnly = args[0] == "--verify";
await using var read = await source.Database.BeginTransactionAsync(IsolationLevel.Snapshot);
await using var write = await target.Database.BeginTransactionAsync(IsolationLevel.Serializable);
await Copy<IdentityUser>();
await Copy<IdentityUserClaim<string>>();
await Copy<IdentityUserLogin<string>>();
await Copy<IdentityUserToken<string>>();
await Copy<ChatMessage>();
await Copy<MessageFile>();

if (!verifyOnly)
{
    // Keep gaps from deleted messages. Quoted IDs must never be reused.
    var nextMessage = await source.Database.SqlQueryRaw<long>(
        "SELECT CONVERT(bigint, IDENT_CURRENT('dbo.ChatMessages')) + 1 AS [Value]").SingleAsync();
    var nextClaim = await source.Database.SqlQueryRaw<long>(
        "SELECT CONVERT(bigint, IDENT_CURRENT('dbo.AspNetUserClaims')) + 1 AS [Value]").SingleAsync();
    // ALTER TABLE requires integer literals. Only interpolate the two typed sequence numbers.
    if (nextMessage is < 1 or > int.MaxValue || nextClaim is < 1 or > int.MaxValue)
        throw new InvalidOperationException("Unexpected identity value.");
    var reset = FormattableString.Invariant($"""
        ALTER TABLE ishowchat."ChatMessages" ALTER COLUMN "Id" RESTART WITH {nextMessage};
        ALTER TABLE ishowchat."AspNetUserClaims" ALTER COLUMN "Id" RESTART WITH {nextClaim};
        """);
    await target.Database.ExecuteSqlRawAsync(reset);
}
if (args[0] == "--commit") await write.CommitAsync();
else await write.RollbackAsync();
Console.WriteLine($"Finished {args[0]}.");

async Task Copy<T>() where T : class
{
    var entity = target.Model.FindEntityType(typeof(T))!;
    var table = entity.GetTableName();
    if (!verifyOnly && await target.Set<T>().AnyAsync())
        throw new InvalidOperationException($"Destination {table} must be empty.");
    var rows = await source.Set<T>().AsNoTracking().ToListAsync();
    foreach (var row in rows)
    {
        // SQL Server datetime2 stored UTC without a Kind. Postgres stores microseconds.
        if (row is ChatMessage message)
            message.Timestamp = new DateTime(message.Timestamp.Ticks / 10 * 10, DateTimeKind.Utc);
        if (row is IdentityUser { LockoutEnd: { } until } user)
            user.LockoutEnd = new DateTimeOffset(until.UtcTicks / 10 * 10, TimeSpan.Zero);
    }
    if (!verifyOnly)
    {
        target.AddRange(rows);
        await target.SaveChangesAsync();
        target.ChangeTracker.Clear();
    }

    string Key(T row) => System.Text.Json.JsonSerializer.Serialize(
        entity.FindPrimaryKey()!.Properties.Select(p => p.PropertyInfo!.GetValue(row)));
    var actual = (await target.Set<T>().AsNoTracking().ToListAsync()).ToDictionary(Key);
    if (actual.Count != rows.Count) throw new InvalidOperationException($"Count mismatch in {table}.");
    foreach (var row in rows)
    {
        var copied = actual[Key(row)];
        foreach (var property in entity.GetProperties())
        {
            var left = property.PropertyInfo!.GetValue(row);
            var right = property.PropertyInfo.GetValue(copied);
            if (!System.Collections.StructuralComparisons.StructuralEqualityComparer.Equals(left, right))
                throw new InvalidOperationException($"Mismatch in {table}.{property.Name}.");
        }
    }
    Console.WriteLine($"{table}: {rows.Count} verified");
}
