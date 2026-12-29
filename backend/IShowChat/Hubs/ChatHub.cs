using System.Security.Cryptography;
using System.Text;
using IShowChat.Models;
using Microsoft.AspNetCore.SignalR;
using IShowChat.Application;

namespace IShowChat.Hubs;

public record JoinRequest(string UserName, string Room, string? GuestKey);

public interface IChatClient
{
    Task ReceiveMessage(string userName, string message, string sentiment, DateTime? timestamp = null, ChatMessage? item = null);
    Task MessageDeleted(int id);
    Task MessageChanged(ChatMessage item);
    Task SessionReady(string authorId, string ticket);
    Task JoinedRoom(string room);
    Task UserTyping(string userName);
    Task UpdateUserList(IEnumerable<string> users);
    Task ReceiveHistory(IEnumerable<ChatMessage> history);
}

public class ChatHub(ChatService chat, ConnectionRegistry connections) : Hub<IChatClient>
{
    private UserConnection Member => connections.Find(Context.ConnectionId) ?? throw new HubException("Join a room first");

    public async Task JoinRoom(JoinRequest request)
    {
        var name = request.UserName.Trim();
        var room = request.Room.Trim();
        if (name.Length is 0 or > 80 || room.Length is 0 or > 120) throw new HubException("Invalid name or room");
        // Only the browser holds the random guest key. The public author ID cannot be replayed as a key.
        var key = Guid.TryParse(request.GuestKey, out var guest) ? guest : Guid.NewGuid();
        var authorId = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{key:N}:{room.Length}:{room}:{name}")));
        var ticket = connections.Join(Context.ConnectionId, new(name, room, authorId));
        await Clients.Caller.SessionReady(authorId, ticket);
        await Groups.AddToGroupAsync(Context.ConnectionId, room);
        await Clients.Caller.ReceiveHistory(await chat.GetHistoryAsync(room));
        await Clients.Group(room).ReceiveMessage("System", $"{name} joined the group", "neutral");
        await Clients.Caller.JoinedRoom(room);
        await UpdateUsersInRoom(room);
    }

    public Task SendMessage(string message) => PostMessage(message, null);

    public async Task PostMessage(string message, int? replyTo)
    {
        var saved = await chat.SendAsync(Member, message, replyTo);
        await Clients.Group(saved.Room).ReceiveMessage(saved.UserName, saved.Message,
            saved.Sentiment ?? "neutral", saved.Timestamp, saved);
    }

    public Task SendTypingNotification(string room, string user) =>
        Clients.OthersInGroup(Member.Room).UserTyping(Member.UserName);

    private Task UpdateUsersInRoom(string room) =>
        Clients.Group(room).UpdateUserList(connections.UsersIn(room));

    private async Task Publish(Task<ChatMessage?> task)
    {
        var m = await task ?? throw new HubException("Message unavailable or action not allowed");
        await Clients.Group(m.Room).MessageChanged(m);
    }

    public async Task DeleteMessage(int id)
    {
        var user = Member;
        if (!await chat.DeleteAsync(user, id))
            throw new HubException("Message unavailable or action not allowed");
        await Clients.Group(user.Room).MessageDeleted(id);
    }

    public Task EditMessage(int id, string text) => Publish(chat.EditAsync(Member, id, text));
    public Task PinMessage(int id, bool pinned) => Publish(chat.PinAsync(Member.Room, id, pinned));
    public Task SendReaction(string room, string messageId, string reactionType) =>
        Publish(chat.ReactAsync(Member, int.Parse(messageId), reactionType));

    public async Task MessageRead(string room, string messageId)
    {
        if (int.TryParse(messageId, out var id) && await chat.MarkReadAsync(Member, id) is { } m)
            await Clients.Group(m.Room).MessageChanged(m);
    }

    public Task<IReadOnlyList<ChatMessage>> SearchMessages(string? query, int before)
    {
        if (query != null && query.Trim().Length is 0 or > 120) throw new HubException("Invalid query");
        return chat.FindAsync(Member.Room, query?.Trim(), before);
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        if (connections.Leave(Context.ConnectionId) is { } user)
        {
            await Clients.Group(user.Room).ReceiveMessage("System", $"{user.UserName} left the group", "neutral");
            await UpdateUsersInRoom(user.Room);
        }
        await base.OnDisconnectedAsync(exception);
    }
}
