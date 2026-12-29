using IShowChat.Models;
using Microsoft.EntityFrameworkCore;

namespace IShowChat.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    protected override void OnModelCreating(ModelBuilder model)
    {
        var message = model.Entity<ChatMessage>();
        message.Ignore(m => m.Reactions);
        message.HasOne(m => m.File).WithOne().HasForeignKey<MessageFile>(f => f.MessageId);
    }

    public DbSet<ChatMessage> ChatMessages { get; set; }
}
