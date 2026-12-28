using IShowChat.Application;
using IShowChat.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace IShowChat.Infrastructure;

public static class DependencyInjection
{
    public static Task<bool> IsDatabaseReadyAsync(this IServiceProvider services, CancellationToken token) =>
        services.GetRequiredService<AppDbContext>().Database.CanConnectAsync(token);

    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<AppDbContext>(options =>
            options.UseSqlServer(config.GetConnectionString("DefaultConnection"),
                sql => sql.EnableRetryOnFailure(5, TimeSpan.FromSeconds(30), null)));
        services.AddScoped<IMessageStore, MessageStore>();
        services.AddSingleton<ISentimentAnalyzer>(_ =>
            new SentimentAnalyzer(config["AzureLanguage:Endpoint"], config["AzureLanguage:Key"]));
        return services;
    }
}
