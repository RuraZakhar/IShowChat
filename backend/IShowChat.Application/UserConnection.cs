namespace IShowChat.Application;

public record UserConnection(string UserName, string Room, string? AuthorId = null);
