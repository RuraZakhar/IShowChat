using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;
using IShowChat.Data;
using Microsoft.AspNetCore.Identity;
using IShowChat.Application;
using IShowChat.Hubs;
using IShowChat.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins("http://localhost:5173",
            "https://blue-bush-06f7b2303.7.azurestaticapps.net",
            "https://blue-bush-06f7b2303-preview.westeurope.7.azurestaticapps.net")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddAuthentication(IdentityConstants.BearerScheme)
    .AddBearerToken(IdentityConstants.BearerScheme, options =>
        options.BearerTokenExpiration = TimeSpan.FromHours(8));
builder.Services.AddAuthorization();
builder.Services.AddIdentityCore<IdentityUser>(options =>
{
    // The account endpoint validates Unicode letters, digits and punctuation.
    options.User.AllowedUserNameCharacters = string.Empty;
    options.Stores.MaxLengthForKeys = 128;
    options.Password.RequiredLength = 12;
    options.Password.RequireDigit = false;
    options.Password.RequireLowercase = false;
    options.Password.RequireUppercase = false;
    options.Password.RequireNonAlphanumeric = false;
})
    .AddEntityFrameworkStores<AppDbContext>()
    .AddSignInManager();
builder.Services.AddScoped<ChatService>();
builder.Services.AddSingleton<ConnectionRegistry>();

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var signalRConnectionString = builder.Configuration["Azure:SignalR:ConnectionString"];
var signalR = builder.Services.AddSignalR();
if (!string.IsNullOrWhiteSpace(signalRConnectionString))
    signalR.AddAzureSignalR(signalRConnectionString);

builder.Services.AddControllers();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = 429;
    options.AddPolicy("accounts", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(1) }));
    options.AddFixedWindowLimiter("uploads", limiter =>
    {
        limiter.PermitLimit = 20;
        limiter.Window = TimeSpan.FromMinutes(1);
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

// Liveness must stay independent of the serverless database.
app.MapMethods("/health/live", [HttpMethods.Get, HttpMethods.Head], () => Results.NoContent());

app.MapGet("/health/ready", async (HttpContext context) =>
{
    using var timeout = CancellationTokenSource.CreateLinkedTokenSource(context.RequestAborted);
    timeout.CancelAfter(TimeSpan.FromSeconds(25));
    return await context.RequestServices.IsDatabaseReadyAsync(timeout.Token)
        ? Results.NoContent()
        : Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
});

app.MapControllers();
app.MapHub<ChatHub>("/chat");

app.Run();
