import "./envLoader.js"; 

import { Telegraf } from "telegraf";
import { dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import fg from "fast-glob";

// Main events
import { register as registerOnMessage } from "./onMessage.js";


// check
if (!process.env.BOT_TOKEN) {
  throw new Error("BOT_TOKEN is not defined in environment variables");
}

// types
type BotModuleRegistration = {
  register: (bot: Telegraf) => void | Promise<void>;
}
const bot = new Telegraf(process.env.BOT_TOKEN);

// file search
const currentDir = dirname(fileURLToPath(import.meta.url));
const commandDir = "commands/**/*.{ts,js}";
const modFiles = await fg(commandDir, {
  cwd: currentDir,
  absolute: true,
  ignore: ["**/*.d.ts"]
});

// Import modules
for (const file of modFiles) {
  const mod = (await import(pathToFileURL(file).href)) as Partial<BotModuleRegistration>;

  if (typeof mod.register !== "function") {
    throw new Error(`Module ${file} must have register(bot: Telegraf) function`);
  }
  
  await mod.register(bot);
}

// We only register on message and other register functions outside commands/ folder, the commands takes precedence over the on message event
registerOnMessage(bot);

// Catch unhandled rejections and exceptions
bot.catch(async (err, ctx) => {
  console.error(`Error while handling update ${ctx.update.update_id}:`, err);
  await ctx.reply("Sorry, something went wrong while processing your request.");
});

// TODO: import and register commands here
bot.launch();

// Enable graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'))
process.once('SIGTERM', () => bot.stop('SIGTERM'))