using IShowChat.Application;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using IShowChat.Hubs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.AspNetCore.RateLimiting;

namespace IShowChat.Controllers;

[ApiController]
[Authorize]
[Route("api/messages")]
public class MessagesController(ChatService chat, ConnectionRegistry connections, IHubContext<ChatHub, IChatClient> hub) : ControllerBase
{
    private const int MaxFile = 5 * 1024 * 1024;
    private UserConnection? Member =>
        connections.FromTicket(Request.Headers["X-Chat-Session"].FirstOrDefault()) is { } user &&
        user.AuthorId == User.FindFirstValue(ClaimTypes.NameIdentifier) ? user : null;

    [HttpGet]
    public async Task<IActionResult> GetMessages() =>
        Member is { } user ? Ok(await chat.GetHistoryAsync(user.Room)) : Unauthorized();

    [HttpPost("files")]
    [EnableRateLimiting("uploads")]
    [RequestSizeLimit(MaxFile + 65536)]
    public async Task<IActionResult> Upload(IFormFile file, [FromForm] string? text, [FromForm] int? replyTo)
    {
        if (Member is not { } user) return Unauthorized();
        var name = Path.GetFileName(file.FileName.Replace('\\', '/')).Trim();
        if (name.Length is 0 or > 180 || name.Any(char.IsControl) || file.Length is 0 or > MaxFile ||
            text?.Length > 4000) return BadRequest();
        var extension = Path.GetExtension(name).ToLowerInvariant();
        if (extension is not (".jpg" or ".jpeg" or ".png" or ".webp" or ".gif" or ".pdf" or ".txt" or
            ".csv" or ".docx" or ".xlsx" or ".pptx" or ".zip" or ".mp3" or ".mp4")) return BadRequest();
        using var buffer = new MemoryStream((int)file.Length);
        await file.CopyToAsync(buffer, HttpContext.RequestAborted);
        var bytes = buffer.ToArray();
        var type = ImageType(bytes);
        if (type == null && extension is ".jpg" or ".jpeg" or ".png" or ".webp" or ".gif") return BadRequest();
        var saved = await chat.SendAsync(user, text ?? "", replyTo, new(name, bytes, type));
        await hub.Clients.Group(saved.Room).ReceiveMessage(saved.UserName, saved.Message,
            saved.Sentiment ?? "neutral", saved.Timestamp, saved);
        return NoContent();
    }

    private static string? ImageType(ReadOnlySpan<byte> bytes)
    {
        if (bytes.StartsWith(new byte[] { 255, 216, 255 })) return "image/jpeg";
        if (bytes.StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 })) return "image/png";
        if (bytes.StartsWith("GIF89a"u8) || bytes.StartsWith("GIF87a"u8)) return "image/gif";
        if (bytes.Length >= 12 && bytes.StartsWith("RIFF"u8) && bytes[8..].StartsWith("WEBP"u8)) return "image/webp";
        return null;
    }

    [HttpGet("{id:int}/file")]
    public async Task<IActionResult> Download(int id)
    {
        if (Member is not { } user) return Unauthorized();
        var m = await chat.FileAsync(user.Room, id);
        if (m?.File == null) return NotFound();
        Response.Headers.CacheControl = "private, no-store";
        Response.Headers.XContentTypeOptions = "nosniff";
        return File(m.File.Bytes, m.ImageType ?? "application/octet-stream", m.FileName);
    }
}
