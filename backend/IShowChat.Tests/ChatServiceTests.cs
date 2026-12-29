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

    [Test]
    public async Task SameDisplayNameDoesNotGrantEditOrSelfRead()
    {
        var service = new ChatService(new Store(), new Analyzer());
        var owner = new UserConnection("Alex", "project", "a");
        var other = owner with { AuthorId = "b" };
        var item = await service.SendAsync(owner, "Hello");
        Assert.That(await service.EditAsync(other, item.Id, "Hello"), Is.Null);
        Assert.That(await service.MarkReadAsync(owner, item.Id), Is.Null);
        Assert.That(await service.MarkReadAsync(other, item.Id), Is.Not.Null);
        Assert.That(await service.MarkReadAsync(other, item.Id), Is.Null);
        Assert.That((await service.EditAsync(owner, item.Id, "Hello"))!.Edited, Is.True);
    }

    [Test]
    public async Task ReactionsReplaceAndToggleIndependently()
    {
        var service = new ChatService(new Store(), new Analyzer());
        var one = new UserConnection("Alex", "team", "a");
        var two = one with { AuthorId = "b" };
        var m = await service.SendAsync(one, "Hello");
        await service.ReactAsync(one, m.Id, "👍");
        await service.ReactAsync(two, m.Id, "👍");
        await service.ReactAsync(one, m.Id, "🔥");
        Assert.That(m.Reactions.Count, Is.EqualTo(2));
        await service.ReactAsync(two, m.Id, "👍");
        Assert.That(m.Reactions.Single().Type, Is.EqualTo("🔥"));
        Assert.That(await service.ReactAsync(one, m.Id, "invalid"), Is.Null);
    }

    [Test]
    public async Task RoomBoundariesApplyToRepliesFilesAndUpdates()
    {
        var service = new ChatService(new Store(), new Analyzer());
        var user = new UserConnection("Alex", "one", "a");
        var other = user with { Room = "two" };
        var file = await service.SendAsync(user, "", null, new("notes.txt", [42], null));
        Assert.That(await service.FileAsync(other.Room, file.Id), Is.Null);
        Assert.That(await service.ReactAsync(other, file.Id, "👍"), Is.Null);
        Assert.That(await service.PinAsync(other.Room, file.Id, true), Is.Null);
        Assert.ThrowsAsync<ArgumentException>(() => service.SendAsync(other, "Hello", file.Id));
        var reply = await service.SendAsync(user, "Hello", file.Id);
        Assert.That(reply.Quote, Is.EqualTo("notes.txt"));
        Assert.That(reply.QuoteUser, Is.EqualTo(user.UserName));
    }

    [Test]
    public async Task OnlyTheOriginalGuestCanDeleteInTheOriginalRoom()
    {
        var service = new ChatService(new Store(), new Analyzer());
        var owner = new UserConnection("Alex", "general", "a");
        var item = await service.SendAsync(owner, "Hello");
        Assert.That(await service.DeleteAsync(owner with { AuthorId = null }, item.Id), Is.False);
        Assert.That(await service.DeleteAsync(owner with { AuthorId = "b" }, item.Id), Is.False);
        Assert.That(await service.DeleteAsync(owner with { Room = "other" }, item.Id), Is.False);
        Assert.That(await service.DeleteAsync(owner, item.Id), Is.True);
        Assert.That(await service.DeleteAsync(owner, item.Id), Is.False);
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

        public async Task<bool> DeleteAsync(string room, int id, string authorId)
        {
            if ((await GetAsync(room, id))?.AuthorId != authorId) return false;
            Saved = null;
            return true;
        }

        public Task AddAsync(ChatMessage message)
        {
            message.Id = (Saved?.Id ?? 0) + 1;
            Saved = message;
            return Task.CompletedTask;
        }

        public Task<IReadOnlyList<ChatMessage>> GetHistoryAsync(string room, int limit)
        {
            Query = (room, limit);
            return Task.FromResult<IReadOnlyList<ChatMessage>>([]);
        }

        public Task<ChatMessage?> GetAsync(string room, int id, bool includeFile = false) =>
            Task.FromResult(Saved?.Room == room && Saved.Id == id ? Saved : null);

        public async Task<ChatMessage?> ChangeAsync(string room, int id, Func<ChatMessage, bool> apply)
        {
            var item = await GetAsync(room, id);
            return item != null && apply(item) ? item : null;
        }

        public Task<IReadOnlyList<ChatMessage>> FindAsync(string room, string? query, int before) =>
            throw new NotSupportedException();
    }
}
