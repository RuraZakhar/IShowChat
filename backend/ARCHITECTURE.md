# IShowChat backend

Open IShowChat.sln in Rider. The startup project is IShowChat.

| Project | Responsibility | Project references |
| --- | --- | --- |
| IShowChat.Domain | ChatMessage and its defaults | None |
| IShowChat.Application | ChatService, UserConnection, IMessageStore, ISentimentAnalyzer | Domain |
| IShowChat.Infrastructure | EF Core, migrations, Azure AI Language | Application |
| IShowChat | HTTP, SignalR, connection registry and dependency injection | Application, Infrastructure |
| IShowChat.Tests | NUnit tests using in-memory test doubles | Application |

## Sending a message

ChatHub resolves the sender from the connection ID. ChatService asks ISentimentAnalyzer for the tone and saves a ChatMessage through IMessageStore. After the save succeeds, the hub broadcasts ReceiveMessage to the room. Program.cs wires the infrastructure implementations into the application. The connection registry is a singleton local to each server process.

## Local checks

Run from backend with the .NET 10 SDK. The migration check also requires dotnet-ef.

```sh
dotnet build IShowChat.sln
dotnet test IShowChat.sln
dotnet ef migrations has-pending-model-changes --project IShowChat.Infrastructure --startup-project IShowChat
```

For new migrations, use the same project and startup project arguments. The existing migration files and entity namespace are preserved.

## Hosting

Publish IShowChat/IShowChat.csproj with the sibling projects available at build time. Configure ConnectionStrings__DefaultConnection and Azure__SignalR__ConnectionString in the hosting environment. AzureLanguage__Endpoint and AzureLanguage__Key are optional. Without them, sentiment defaults to neutral.

The existing React client uses the deployed SignalR endpoint. Running the backend locally does not redirect that client.
