using System.Collections.Concurrent;
using System.Security.Cryptography;
using IShowChat.Application;

namespace IShowChat.Hubs;

public sealed class ConnectionRegistry
{
    private record Session(UserConnection User, string Ticket);
    private readonly ConcurrentDictionary<string, Session> sessions = new();

    public string Join(string id, UserConnection user)
    {
        var ticket = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        if (!sessions.TryAdd(id, new(user, ticket))) throw new InvalidOperationException("Already joined");
        return ticket;
    }

    public UserConnection? Find(string id) => sessions.GetValueOrDefault(id)?.User;
    public UserConnection? FromTicket(string? ticket) =>
        ticket?.Length == 64 ? sessions.Values.FirstOrDefault(s => s.Ticket == ticket)?.User : null;
    public UserConnection? Leave(string id) => sessions.TryRemove(id, out var session) ? session.User : null;
    public IEnumerable<string> UsersIn(string room) =>
        sessions.Values.Where(s => s.User.Room == room).Select(s => s.User.UserName);
}
