using IShowChat.Application;
using IShowChat.Models;
using Microsoft.EntityFrameworkCore;

namespace IShowChat.Data;

internal sealed class MessageStore(AppDbContext db) : IMessageStore
{
    public async Task AddAsync(ChatMessage message)
    {
        db.ChatMessages.Add(message);
        await db.SaveChangesAsync();
    }

    public async Task<IReadOnlyList<ChatMessage>> GetHistoryAsync(string room, int limit) =>
        await db.ChatMessages.AsNoTracking().Where(m => m.Room == room)
            .OrderByDescending(m => m.Timestamp).ThenByDescending(m => m.Id).Take(limit)
            .OrderBy(m => m.Timestamp).ThenBy(m => m.Id).ToListAsync();

    public async Task<IReadOnlyList<ChatMessage>> GetAllAsync() =>
        await db.ChatMessages.AsNoTracking().ToListAsync();
}
