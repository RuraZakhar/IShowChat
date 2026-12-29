using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace IShowChat.Models;

public record Reaction(string Actor, string User, string Type);

public class ChatMessage
{
    public int Id { get; set; }
    public string UserName { get; set; } = "";
    public string Message { get; set; } = "";
    public string Room { get; set; } = "";
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public string? Sentiment { get; set; } = "neutral";
    public string? AuthorId { get; set; }
    public int? ReplyToId { get; set; }
    public string? Quote { get; set; }
    public string? QuoteUser { get; set; }
    public bool IsRead { get; set; }
    public bool IsPinned { get; set; }
    public bool Edited { get; set; }
    [ConcurrencyCheck] public int Revision { get; set; }
    public string? FileName { get; set; }
    public int FileSize { get; set; }
    public string? ImageType { get; set; }
    [JsonIgnore] public MessageFile? File { get; set; }
    [JsonIgnore] public string? ReactionJson { get; set; }
    public List<Reaction> Reactions => ReactionJson is null ? [] :
        JsonSerializer.Deserialize<List<Reaction>>(ReactionJson) ?? [];

    public void ToggleReaction(string actor, string user, string type)
    {
        var entries = Reactions;
        var previous = entries.Find(r => r.Actor == actor);
        entries.RemoveAll(r => r.Actor == actor);
        if (previous?.Type != type) entries.Add(new(actor, user, type));
        ReactionJson = JsonSerializer.Serialize(entries);
    }
}

public class MessageFile
{
    [Key] public int MessageId { get; set; }
    public byte[] Bytes { get; set; } = [];
}
