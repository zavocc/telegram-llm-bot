import type { Telegraf, Context } from "telegraf";
import { GenerateContentGoogleGemini } from "./lib/llm/generateContentGemini.js";
import { loadInteractionID, saveInteractionID } from "./lib/llm/interactionIDLoader.js";

export function register(bot: Telegraf<Context>) {
  bot.on("message", async (ctx) => {
    const messageText = ctx.text;

    if (!messageText) {
      return;
    }

    let currentInteractionID = await loadInteractionID(ctx.from.id.toString());

    const response = await GenerateContentGoogleGemini(
      "gemini-3-flash-preview",
      messageText,
      currentInteractionID ?? undefined
    );

    // Save the new interaction ID for the user
    if (response.interactionID) {
      await saveInteractionID(ctx.from.id.toString(), response.interactionID);
    }

    for (const output of response.modelOutputs) {
      if (output.type === "text" && output.text) {
        await ctx.reply(output.text);
      } 
    }
  });
}
