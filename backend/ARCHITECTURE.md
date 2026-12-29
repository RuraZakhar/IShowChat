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
dotnet ef migrations has-pending-model-changes --context AppDbContext --project IShowChat.Infrastructure --startup-project IShowChat
```

For new migrations, use the same project and startup project arguments. The existing migration files and entity namespace are preserved.

## Hosting

Publish IShowChat/IShowChat.csproj with the sibling projects available at build time. Configure ConnectionStrings__DefaultConnection and Azure__SignalR__ConnectionString in the hosting environment. AzureLanguage__Endpoint and AzureLanguage__Key are optional. Without them, sentiment defaults to neutral.

The existing React client uses the deployed SignalR endpoint. Running the backend locally does not redirect that client.

## PostgreSQL

Production has used Neon PostgreSQL since 29 December 2026. The previous Azure SQL
database is kept as a backup and no longer receives new data.

With no `DatabaseProvider` setting, the API uses the existing SQL Server connection.
For PostgreSQL, set `DatabaseProvider=PostgreSQL` and `ConnectionStrings__Postgres` to an
Npgsql connection string. Use `SSL Mode=VerifyFull` for remote connections and keep
credentials in environment settings. PostgreSQL has its own migrations in the
`ishowchat` schema. The API does not apply them on startup.

From `backend`, with both connection strings available to the migration process:

```sh
dotnet ef database update --context PostgresDbContext --project IShowChat.Infrastructure --startup-project IShowChat
dotnet run --project tools/CopyToPostgres -- --check
```

The check copies into empty tables, compares every field including files and Identity
hashes, and rolls back. It requires snapshot isolation on the SQL Server source.
The tool loads one table at a time into memory and is intended for small datasets.
Deploy the dual-provider build first. Stop all writers, run the same command with
`--commit`, then `--verify`, and switch the API settings before restarting it.
The tool reads the migration history, so run it with the PostgreSQL owner role. The
API role has access only to the data tables.
If validation fails before writes resume, keep SQL Server active. After new writes
on PostgreSQL, reconcile changes before switching back.

For the optional local integration test, set `ISHOWCHAT_TEST_POSTGRES` to an Npgsql
connection to a local test instance. It creates and drops its own temporary database.

```sh
dotnet test --filter FullyQualifiedName~PostgresAccountsAndRoomSearch
```
