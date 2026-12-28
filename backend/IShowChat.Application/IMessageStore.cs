using IShowChat.Models;

namespace IShowChat.Application;

public interface IMessageStore
{
    Task AddAsync(ChatMessage message);
    Task<IReadOnlyList<ChatMessage>> GetHistoryAsync(string room, int limit);
    Task<IReadOnlyList<ChatMessage>> GetAllAsync();
}
