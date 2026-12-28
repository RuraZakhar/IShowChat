using System.Collections.Concurrent;
using IShowChat.Application;

namespace IShowChat.Hubs;

public sealed class ConnectionRegistry
{
    private readonly ConcurrentDictionary<string, UserConnection> connections = new();

    public void Join(string id, UserConnection user) => connections[id] = user;
    public UserConnection? Find(string id) => connections.GetValueOrDefault(id);
    public UserConnection? Leave(string id) => connections.TryRemove(id, out var user) ? user : null;
    public IEnumerable<string> UsersIn(string room) =>
        connections.Values.Where(c => c.Room == room).Select(c => c.UserName);
}
