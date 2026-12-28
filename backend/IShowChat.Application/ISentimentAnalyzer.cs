namespace IShowChat.Application;

public interface ISentimentAnalyzer
{
    Task<string> AnalyzeAsync(string text);
}
