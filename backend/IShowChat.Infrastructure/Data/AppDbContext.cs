using IShowChat.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace IShowChat.Data;

public class AppDbContext : IdentityUserContext<IdentityUser>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }
    protected AppDbContext(DbContextOptions options) : base(options) { }

    protected override void OnModelCreating(ModelBuilder model)
    {
        base.OnModelCreating(model);
        var message = model.Entity<ChatMessage>();
        message.Ignore(m => m.Reactions);
        message.HasOne(m => m.File).WithOne().HasForeignKey<MessageFile>(f => f.MessageId);
    }

    public DbSet<ChatMessage> ChatMessages { get; set; }
}
