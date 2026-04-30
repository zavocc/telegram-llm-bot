import type { Telegraf, Context } from "telegraf";
import { GenerateContentGoogleGemini } from "./lib/llm/generateContentGemini.js";
import { loadInteractionID, saveInteractionID, acquireInteractionLock, unlockInteractionLock } from "./lib/llm/interactionIDLoader.js";

export function register(bot: Telegraf<Context>) {
  bot.on("message", async (ctx) => {
    const messageText = ctx.text;

    if (!messageText) {
      return;
    }

    const userId = ctx.from.id.toString();
    const locked = await acquireInteractionLock(userId);

    if (!locked) {
      console.warn(`User ${userId} has another ongoing interaction. Ignoring this message.`);
      return;
    }

    try {
      let currentInteractionID = await loadInteractionID(userId);

      const response = await GenerateContentGoogleGemini(
        "gemini-3-flash-preview",
        messageText,
        currentInteractionID ?? undefined
      );

      // Save the new interaction ID for the user
      if (response.interactionID) {
        await saveInteractionID(userId, response.interactionID);
      }

      for (const output of response.modelOutputs) {
        if (output.type === "text" && output.text) {
          await ctx.reply(output.text);
        } 
      }
    } finally {
      await unlockInteractionLock(userId);
    }
  });
}
