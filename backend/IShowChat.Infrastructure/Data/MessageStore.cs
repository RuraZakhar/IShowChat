using IShowChat.Application;
using IShowChat.Models;
using Microsoft.EntityFrameworkCore;

namespace IShowChat.Data;

internal sealed class MessageStore(AppDbContext db) : IMessageStore
{
    private IQueryable<ChatMessage> Room(string room) => db.Database.IsSqlServer()
        ? db.ChatMessages.Where(m => EF.Functions.Collate(m.Room, "Latin1_General_100_BIN2") == room)
        : db.ChatMessages.Where(m => m.Room == room);

    public async Task AddAsync(ChatMessage message)
    {
        db.ChatMessages.Add(message);
        await db.SaveChangesAsync();
    }

    public Task<bool> DeleteAsync(string room, int id, string authorId) =>
        db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
        {
            await using var tx = await db.Database.BeginTransactionAsync();
            // The existing MessageFile FK cascades. Reactions and pin state live on the message.
            var deleted = await Room(room).Where(m => m.Id == id && m.AuthorId == authorId)
                .ExecuteDeleteAsync();
            if (deleted == 0) return false;

            await Room(room).Where(m => m.ReplyToId == id).ExecuteUpdateAsync(update => update
                .SetProperty(m => m.Quote, (string?)null)
                .SetProperty(m => m.QuoteUser, (string?)null)
                .SetProperty(m => m.Revision, m => m.Revision + 1));
            await tx.CommitAsync();
            return true;
        });

    public async Task<IReadOnlyList<ChatMessage>> GetHistoryAsync(string room, int limit) =>
        await Room(room).AsNoTracking()
            .OrderByDescending(m => m.Timestamp).ThenByDescending(m => m.Id).Take(limit)
            .OrderBy(m => m.Timestamp).ThenBy(m => m.Id).ToListAsync();

    public async Task<IReadOnlyList<ChatMessage>> FindAsync(string room, string? query, int before)
    {
        var rows = Room(room).AsNoTracking();
        if (before > 0) rows = rows.Where(m => m.Id < before);
        if (query == null) rows = rows.Where(m => m.IsPinned);
        else if (db.Database.IsNpgsql())
        {
            // Match literal text, including SQL pattern characters, regardless of case.
            var pattern = "%" + query.Replace("!", "!!").Replace("%", "!%").Replace("_", "!_") + "%";
            rows = rows.Where(m => EF.Functions.ILike(m.Message, pattern, "!") ||
                EF.Functions.ILike(m.UserName, pattern, "!") ||
                (m.FileName != null && EF.Functions.ILike(m.FileName, pattern, "!")));
        }
        else rows = rows.Where(m => m.Message.Contains(query) || m.UserName.Contains(query) ||
                (m.FileName != null && m.FileName.Contains(query)));
        return await rows.OrderByDescending(m => m.Id).Take(50).ToListAsync();
    }

    public Task<ChatMessage?> GetAsync(string room, int id, bool includeFile = false)
    {
        var rows = Room(room).AsNoTracking();
        if (includeFile) rows = rows.Include(m => m.File);
        return rows.SingleOrDefaultAsync(m => m.Id == id);
    }

    public async Task<ChatMessage?> ChangeAsync(string room, int id, Func<ChatMessage, bool> apply)
    {
        for (var retry = 0; ; retry++)
        {
            var item = await Room(room).SingleOrDefaultAsync(m => m.Id == id);
            if (item == null || !apply(item)) return null;
            item.Revision++;
            try
            {
                await db.SaveChangesAsync();
                return item;
            }
            catch (DbUpdateConcurrencyException) when (retry < 4)
            {
                // Reapply the change to the latest reactions/read state.
                db.Entry(item).State = EntityState.Detached;
            }
        }
    }
}
