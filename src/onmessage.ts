import type { Telegraf, Context } from "telegraf";

export function register(bot: Telegraf<Context>) {
  bot.on("message", async (ctx) => {
    await ctx.reply("You sent a message!");
  });
}
