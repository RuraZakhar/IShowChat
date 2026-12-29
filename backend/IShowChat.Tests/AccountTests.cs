using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using IShowChat.Data;
using IShowChat.Hubs;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.SignalR.Client;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Npgsql;
using NUnit.Framework;

namespace IShowChat.Tests;

public class AccountTests
{
    [Test]
    public async Task AccountOwnsMessagesAcrossSignInsAndCannotImpersonateAnotherUser()
    {
        using var db = new SqliteConnection("Data Source=:memory:");
        db.Open();
        await ExerciseChat(builder =>
        {
            builder.UseSetting("DatabaseProvider", "SqlServer");
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
                services.AddDbContext<AppDbContext>(options => options.UseSqlite(db));
            });
        });
    }

    [Test]
    [Explicit("Requires a local PostgreSQL test server with CREATE DATABASE privileges.")]
    public async Task PostgresAccountsAndRoomSearch()
    {
        var server = new NpgsqlConnectionStringBuilder(Environment.GetEnvironmentVariable("ISHOWCHAT_TEST_POSTGRES"));
        Assert.That(server.Host, Is.AnyOf("127.0.0.1", "localhost"));
        var database = "ishowchat_test_" + Guid.NewGuid().ToString("N");
        await using var admin = new NpgsqlConnection(server.ConnectionString);
        await admin.OpenAsync();
        await new NpgsqlCommand($"CREATE DATABASE {database}", admin).ExecuteNonQueryAsync();
        try
        {
            server.Database = database;
            server.Pooling = false;
            await ExerciseChat(builder =>
            {
                builder.UseSetting("DatabaseProvider", "PostgreSQL");
                builder.UseSetting("ConnectionStrings:Postgres", server.ConnectionString);
            });
        }
        finally
        {
            await new NpgsqlCommand($"DROP DATABASE {database}", admin).ExecuteNonQueryAsync();
        }
    }

    private static async Task ExerciseChat(Action<IWebHostBuilder> configureDatabase)
    {
        await using var app = new WebApplicationFactory<ChatHub>().WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Azure:SignalR:ConnectionString", "");
            builder.UseSetting("AzureLanguage:Endpoint", "");
            configureDatabase(builder);
        });
        using var client = app.CreateClient();
        using var scope = app.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        if (context.Database.IsSqlite()) await context.Database.EnsureCreatedAsync();
        else
        {
            Assert.That(context, Is.TypeOf<PostgresDbContext>());
            await context.Database.MigrateAsync();
        }

        var credentials = new { username = "Захар", password = "my test passphrase" };
        const string register = "/api/account/register";
        const string login = "/api/account/login";
        Assert.That((await client.PostAsync("/chat/negotiate", null)).StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
        Assert.That((await client.GetAsync("/api/messages")).StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
        Assert.That((await client.PostAsJsonAsync(register, credentials with { password = "short" })).StatusCode,
            Is.EqualTo(HttpStatusCode.BadRequest));
        Assert.That((await client.PostAsJsonAsync(register, credentials)).StatusCode, Is.EqualTo(HttpStatusCode.NoContent));
        Assert.That((await client.PostAsJsonAsync(register, credentials with { username = "захар" })).StatusCode,
            Is.EqualTo(HttpStatusCode.Conflict));
        Assert.That((await client.PostAsJsonAsync(login, credentials with { password = "incorrect password" })).StatusCode,
            Is.EqualTo(HttpStatusCode.Unauthorized));
        var account = await context.Users.SingleAsync();
        Assert.That(account.PasswordHash, Is.Not.Null.And.Not.EqualTo(credentials.password));

        async Task<HubConnection> Join()
        {
            var response = await client.PostAsJsonAsync(login, credentials);
            response.EnsureSuccessStatusCode();
            var token = (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("accessToken").GetString();
            var hub = new HubConnectionBuilder().WithUrl(new Uri(client.BaseAddress!, "chat"), options =>
            {
                options.HttpMessageHandlerFactory = _ => app.Server.CreateHandler();
                options.Transports = HttpTransportType.LongPolling;
                options.AccessTokenProvider = () => Task.FromResult(token);
            }).Build();
            await hub.StartAsync();
            await hub.InvokeAsync("JoinRoom", new { room = "test", userName = "SomeoneElse" });
            return hub;
        }

        await using (var hub = await Join())
            await hub.InvokeAsync("SendMessage", "hello");
        var message = await context.ChatMessages.AsNoTracking().SingleAsync();
        Assert.That(message.UserName, Is.EqualTo(credentials.username));
        Assert.That(message.AuthorId, Is.EqualTo(account.Id));
        await using var next = await Join();
        await next.InvokeAsync("EditMessage", message.Id, "updated");
        Assert.That((await context.ChatMessages.AsNoTracking().SingleAsync()).Message, Is.EqualTo("updated"));
        if (context.Database.IsNpgsql())
        {
            var store = scope.ServiceProvider.GetRequiredService<IShowChat.Application.IMessageStore>();
            Assert.That(await store.FindAsync("test", "UPDATED", 0), Has.Count.EqualTo(1));
            Assert.That(await store.FindAsync("test", "%", 0), Is.Empty);
            Assert.That(await store.GetHistoryAsync("Test", 50), Is.Empty);
        }
        await next.InvokeAsync("DeleteMessage", message.Id);
        Assert.That(await context.ChatMessages.AnyAsync(), Is.False);
    }
}
