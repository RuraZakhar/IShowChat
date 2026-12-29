using System.ComponentModel.DataAnnotations;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace IShowChat.Controllers;

[ApiController]
[Route("api/account")]
[EnableRateLimiting("accounts")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class AccountsController(UserManager<IdentityUser> users, SignInManager<IdentityUser> signIn) : ControllerBase
{
    public sealed class Credentials
    {
        [Required, RegularExpression(@"^[\p{L}\p{Nd}_.-]{3,32}$")]
        public required string Username { get; init; }

        [Required, StringLength(128, MinimumLength = 12)]
        public required string Password { get; init; }
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(Credentials input)
    {
        var name = input.Username.Normalize(NormalizationForm.FormC);
        if (name.Equals("System", StringComparison.OrdinalIgnoreCase)) return Conflict();
        try
        {
            var result = await users.CreateAsync(new IdentityUser(name), input.Password);
            if (result.Succeeded) return NoContent();
            return result.Errors.Any(e => e.Code == nameof(IdentityErrorDescriber.DuplicateUserName))
                ? Conflict() : BadRequest();
        }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 }
            or PostgresException { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "UserNameIndex" })
        {
            // Concurrent registrations may race the unique username index.
            return Conflict();
        }
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(Credentials input)
    {
        var user = await users.FindByNameAsync(input.Username);
        if (user == null || !(await signIn.CheckPasswordSignInAsync(user, input.Password, lockoutOnFailure: true)).Succeeded)
            return Unauthorized();

        var principal = await signIn.CreateUserPrincipalAsync(user);
        return SignIn(principal, IdentityConstants.BearerScheme);
    }
}
