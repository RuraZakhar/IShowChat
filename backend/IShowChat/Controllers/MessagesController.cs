using IShowChat.Application;
using Microsoft.AspNetCore.Mvc;

namespace IShowChat.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MessagesController(ChatService chat) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetMessages() => Ok(await chat.GetAllAsync());
}
