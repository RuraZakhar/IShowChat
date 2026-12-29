using IShowChat.Models;

namespace IShowChat.Application;

public record Attachment(string Name, byte[] Bytes, string? ImageType);

public sealed class ChatService(IMessageStore messages, ISentimentAnalyzer analyzer)
{
    public Task<IReadOnlyList<ChatMessage>> GetHistoryAsync(string room) =>
        messages.GetHistoryAsync(room, 50);

    public Task<IReadOnlyList<ChatMessage>> FindAsync(string room, string? query, int before) =>
        messages.FindAsync(room, query, before);

    public Task<ChatMessage?> FileAsync(string room, int id) => messages.GetAsync(room, id, true);

    public async Task<ChatMessage> SendAsync(UserConnection sender, string text, int? replyTo = null,
        Attachment? file = null)
    {
        text = text.Trim();
        if (text.Length > 4000 || (text.Length == 0 && file == null)) throw new ArgumentException("Invalid message");
        var parent = replyTo.HasValue ? await messages.GetAsync(sender.Room, replyTo.Value)
            ?? throw new ArgumentException("Reply target unavailable") : null;
        var quote = parent?.Message is { Length: > 0 } ? parent.Message : parent?.FileName;
        var message = new ChatMessage
        {
            AuthorId = sender.AuthorId, UserName = sender.UserName, Room = sender.Room,
            Message = text, Sentiment = text.Length == 0 ? "neutral" : await analyzer.AnalyzeAsync(text),
            ReplyToId = parent?.Id, QuoteUser = parent?.UserName,
            Quote = quote?.Length > 160 ? quote[..160] + "…" : quote,
            FileName = file?.Name, ImageType = file?.ImageType, FileSize = file?.Bytes.Length ?? 0,
            File = file == null ? null : new MessageFile { Bytes = file.Bytes }
        };
        await messages.AddAsync(message);
        return message;
    }

    public Task<bool> DeleteAsync(UserConnection user, int id) =>
        id > 0 && !string.IsNullOrEmpty(user.AuthorId)
            ? messages.DeleteAsync(user.Room, id, user.AuthorId)
            : Task.FromResult(false);

    public async Task<ChatMessage?> EditAsync(UserConnection user, int id, string text)
    {
        text = text.Trim();
        if (text.Length is 0 or > 4000 || user.AuthorId == null) return null;
        var original = await messages.GetAsync(user.Room, id);
        if (original?.AuthorId != user.AuthorId) return null;
        var sentiment = await analyzer.AnalyzeAsync(text);
        return await messages.ChangeAsync(user.Room, id, m =>
        {
            if (m.AuthorId != user.AuthorId || m.Message != original.Message) return false;
            m.Message = text;
            m.Sentiment = sentiment;
            m.Edited = true;
            return true;
        });
    }

    public Task<ChatMessage?> ReactAsync(UserConnection user, int id, string emoji) =>
        messages.ChangeAsync(user.Room, id, m =>
        {
            if (user.AuthorId == null || emoji is not ("👍" or "❤️" or "😂" or "🔥" or "😮" or "😢")) return false;
            m.ToggleReaction(user.AuthorId, user.UserName, emoji);
            return true;
        });

    public Task<ChatMessage?> MarkReadAsync(UserConnection user, int id) =>
        messages.ChangeAsync(user.Room, id, m =>
        {
            if (m.IsRead || m.AuthorId == null || m.AuthorId == user.AuthorId) return false;
            m.IsRead = true;
            return true;
        });

    public Task<ChatMessage?> PinAsync(string room, int id, bool pinned) =>
        messages.ChangeAsync(room, id, m => { m.IsPinned = pinned; return true; });
}
