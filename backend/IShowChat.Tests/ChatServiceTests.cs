using IShowChat.Application;
using IShowChat.Models;
using NUnit.Framework;

namespace IShowChat.Tests;

public class ChatServiceTests
{
    [Test]
    public async Task SendPersistsAnalyzedMessageAndReturnsStoredInstance()
    {
        var store = new Store();
        var service = new ChatService(store, new Analyzer());
        var result = await service.SendAsync(new UserConnection("Alex", "general"), "Hello");
        Assert.That(result, Is.SameAs(store.Saved));
        Assert.That(result.UserName, Is.EqualTo("Alex"));
        Assert.That(result.Room, Is.EqualTo("general"));
        Assert.That(result.Message, Is.EqualTo("Hello"));
        Assert.That(result.Sentiment, Is.EqualTo("positive"));
        Assert.That(result.Timestamp.Kind, Is.EqualTo(DateTimeKind.Utc));
    }

    [Test]
    public async Task HistoryRequestsFiftyMessagesFromSelectedRoom()
    {
        var store = new Store();
        await new ChatService(store, new Analyzer()).GetHistoryAsync("team");
        Assert.That(store.Query, Is.EqualTo(("team", 50)));
    }

    [Test]
    public void FailedAnalysisDoesNotPersistMessage()
    {
        var store = new Store();
        var service = new ChatService(store, new Analyzer());
        Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.SendAsync(new UserConnection("Alex", "team"), "fail"));
        Assert.That(store.Saved, Is.Null);
    }

    private sealed class Analyzer : ISentimentAnalyzer
    {
        public Task<string> AnalyzeAsync(string text) => text switch
        {
            "Hello" => Task.FromResult("positive"),
            _ => throw new InvalidOperationException()
        };
    }

    private sealed class Store : IMessageStore
    {
        public ChatMessage? Saved { get; private set; }
        public (string Room, int Limit) Query { get; private set; }

        public Task AddAsync(ChatMessage message)
        {
            Saved = message;
            return Task.CompletedTask;
        }

        public Task<IReadOnlyList<ChatMessage>> GetHistoryAsync(string room, int limit)
        {
            Query = (room, limit);
            return Task.FromResult<IReadOnlyList<ChatMessage>>([]);
        }

        public Task<IReadOnlyList<ChatMessage>> GetAllAsync() => throw new NotSupportedException();
    }
}
