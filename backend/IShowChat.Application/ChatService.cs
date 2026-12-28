using IShowChat.Models;

namespace IShowChat.Application;

public sealed class ChatService(IMessageStore messages, ISentimentAnalyzer analyzer)
{
    public Task<IReadOnlyList<ChatMessage>> GetHistoryAsync(string room) =>
        messages.GetHistoryAsync(room, 50);

    public Task<IReadOnlyList<ChatMessage>> GetAllAsync() => messages.GetAllAsync();

    public async Task<ChatMessage> SendAsync(UserConnection sender, string text)
    {
        var sentiment = await analyzer.AnalyzeAsync(text);
        var message = new ChatMessage
        {
            UserName = sender.UserName,
            Room = sender.Room,
            Message = text,
            Sentiment = sentiment
        };
        await messages.AddAsync(message);
        return message;
    }
}
