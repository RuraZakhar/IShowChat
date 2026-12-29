using IShowChat.Models;
using Microsoft.AspNetCore.SignalR;
using IShowChat.Application;

namespace IShowChat.Hubs;

public interface IChatClient
{
    Task ReceiveMessage(string userName, string message, string sentiment, DateTime? timestamp = null);
    Task JoinedRoom(string room);
    Task UserTyping(string userName);
    Task UpdateUserList(IEnumerable<string> users);
    Task ReceiveReaction(string messageId, string reactionType, string userName);
    Task NotifyMessageRead(string messageId);
    Task ReceiveHistory(IEnumerable<ChatMessage> history);
}

public class ChatHub(ChatService chat, ConnectionRegistry connections) : Hub<IChatClient>
{
    public async Task JoinRoom(UserConnection userConnection)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, userConnection.Room);
        connections.Join(Context.ConnectionId, userConnection);
        var history = await chat.GetHistoryAsync(userConnection.Room);

        await Clients.Caller.ReceiveHistory(history);

        await Clients.Group(userConnection.Room)
            .ReceiveMessage("System", $"{userConnection.UserName} joined the group", sentiment: "Neutral");

        await Clients.Caller.JoinedRoom(userConnection.Room);
        await UpdateUsersInRoom(userConnection.Room);
    }

    public async Task SendMessage(string message)
    {
        if (connections.Find(Context.ConnectionId) is { } userConnection)
        {
            var saved = await chat.SendAsync(userConnection, message);
            await Clients.Group(userConnection.Room)
                .ReceiveMessage(saved.UserName, saved.Message, saved.Sentiment ?? "neutral", saved.Timestamp);
        }
    }

    public async Task SendTypingNotification(string room, string user)
    {
        await Clients.OthersInGroup(room).UserTyping(user);
    }

    private async Task UpdateUsersInRoom(string room)
    {
        var users = connections.UsersIn(room);

        await Clients.Group(room).UpdateUserList(users);
    }

    public async Task SendReaction(string room, string messageId, string reactionType)
    {
        if (connections.Find(Context.ConnectionId) is { } userConnection)
        {
            await Clients.Group(room).ReceiveReaction(messageId, reactionType, userConnection.UserName);
        }
    }

    public async Task MessageRead(string room, string messageId)
    {
        await Clients.Group(room).NotifyMessageRead(messageId);
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        if (connections.Leave(Context.ConnectionId) is { } userConnection)
        {

            await Clients.Group(userConnection.Room)
                .ReceiveMessage("System", $"{userConnection.UserName} leaved the group", sentiment: "neutral");

            await UpdateUsersInRoom(userConnection.Room);
        }

        await base.OnDisconnectedAsync(exception);
    }
}
