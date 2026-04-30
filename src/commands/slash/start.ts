import type { Telegraf, Context } from "telegraf";

export function register(bot: Telegraf<Context>) {
  bot.command("start", async (ctx) => {
    await ctx.reply("Bot Loaded");
  });
}
