using IShowChat.Application;
using IShowChat.Hubs;
using IShowChat.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins("http://localhost:5173") 
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddScoped<ChatService>();
builder.Services.AddSingleton<ConnectionRegistry>();

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();         

var signalRConnectionString = builder.Configuration["Azure:SignalR:ConnectionString"];
builder.Services.AddSignalR().AddAzureSignalR(signalRConnectionString);

builder.Services.AddControllers();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors(); 

// Liveness must stay independent of the serverless database.
app.MapGet("/health/live", () => Results.NoContent());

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
