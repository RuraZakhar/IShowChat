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
using NUnit.Framework;

namespace IShowChat.Tests;

public class AccountTests
{
    [Test]
    public async Task AccountOwnsMessagesAcrossSignInsAndCannotImpersonateAnotherUser()
    {
        using var db = new SqliteConnection("Data Source=:memory:");
        db.Open();
        db.CreateCollation("Latin1_General_100_BIN2", string.CompareOrdinal);
        await using var app = new WebApplicationFactory<ChatHub>().WithWebHostBuilder(builder =>
        {
            builder.UseSetting("Azure:SignalR:ConnectionString", "");
            builder.UseSetting("AzureLanguage:Endpoint", "");
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
                services.AddDbContext<AppDbContext>(options => options.UseSqlite(db));
            });
        });
        using var client = app.CreateClient();
        using var scope = app.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await context.Database.EnsureCreatedAsync();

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
    }
}
