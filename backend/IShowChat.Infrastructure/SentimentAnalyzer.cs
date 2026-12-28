using Azure;
using Azure.AI.TextAnalytics;
using IShowChat.Application;

namespace IShowChat.Infrastructure;

internal sealed class SentimentAnalyzer(string? endpoint, string? key) : ISentimentAnalyzer
{
    private readonly TextAnalyticsClient? client =
        string.IsNullOrEmpty(endpoint) || string.IsNullOrEmpty(key)
            ? null
            : new TextAnalyticsClient(new Uri(endpoint), new AzureKeyCredential(key));

    public async Task<string> AnalyzeAsync(string text)
    {
        if (client is null) return "neutral";
        var response = await client.AnalyzeSentimentAsync(text);
        return response.Value.Sentiment.ToString().ToLowerInvariant();
    }
}
