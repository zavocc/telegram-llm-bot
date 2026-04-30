import type { Telegraf, Context } from "telegraf";

export function register(bot: Telegraf<Context>) {
  bot.command("seggs", async (ctx) => {
    await ctx.reply("Seggs");
  });
}
