using IShowChat.Models;

namespace IShowChat.Application;

public interface IMessageStore
{
    Task<bool> DeleteAsync(string room, int id, string authorId);
    Task AddAsync(ChatMessage message);
    Task<IReadOnlyList<ChatMessage>> GetHistoryAsync(string room, int limit);
    Task<IReadOnlyList<ChatMessage>> FindAsync(string room, string? query, int before);
    Task<ChatMessage?> GetAsync(string room, int id, bool includeFile = false);
    Task<ChatMessage?> ChangeAsync(string room, int id, Func<ChatMessage, bool> apply);
}
