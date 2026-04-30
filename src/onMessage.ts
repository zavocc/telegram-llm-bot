import type { Telegraf, Context } from "telegraf";
import type { Interactions } from '@google/genai';
import { GenerateContentGoogleGemini } from "./lib/llm/generateContentGemini.js";
import { loadInteractionID, saveInteractionID, acquireInteractionLock, unlockInteractionLock } from "./lib/llm/interactionIDLoader.js";
import { uploadToGoogleFilesAPI } from "./lib/llm/fileUploadService.js";
import { collectPhotoAlbum } from "./lib/core/photoAlbumStore.js";

export function register(bot: Telegraf<Context>) {
  bot.on("message", async (ctx) => {
    let textPrompt: string | undefined;
    let hasAttachments: boolean = false;
    let photoFileIds: string[] = [];
    // determine modality type
    if ("text" in ctx.message) {
      textPrompt = ctx.message.text;
    }

    if ("caption" in ctx.message) {
      textPrompt = ctx.message.caption;
    }

    if ("photo" in ctx.message) {
      hasAttachments = true;
      const photo = ctx.message.photo.at(-1)!;

      // Handle photo albums by collecting all photos with the same media_group_id
      // Because the albums are treated as single message of photos each, we check if the image is part of the group then aggregate it into global photoAlbums cache
      if ("media_group_id" in ctx.message && ctx.message.media_group_id) {
        const album = await collectPhotoAlbum({
          chatId: ctx.chat.id,
          mediaGroupId: ctx.message.media_group_id,
          messageId: ctx.message.message_id,
          fileId: photo.file_id,
          caption: ctx.message.caption,
        });

        if (!album) {
          return;
        }

        photoFileIds = album.fileIds;
        textPrompt = album.caption;
      } else {
        photoFileIds = [photo.file_id];
      }
    }

    // Return if neither text prompt nor attachments are present
    if (!(textPrompt) && !hasAttachments) return;

    const finalProcessedPrompt: Interactions.Content[] = [];

    // Check if we have photo
    if (hasAttachments) {
      if ("photo" in ctx.message) {
        for (const fileId of photoFileIds) {
          const fileURL = await ctx.telegram.getFileLink(fileId);
          const fileContent = await uploadToGoogleFilesAPI(fileURL.toString());
          finalProcessedPrompt.push({ type: "image", uri: fileContent.toString(), mime_type: 'image/jpeg'});
        }
      } else {
        // Unsupported attachment type
        await ctx.reply("Sorry, I can only process photos for now.");
        return;
      }
    }

    // Add the text prompt to the processed prompt
    if (textPrompt) {
      finalProcessedPrompt.push({ type: "text", text: textPrompt });
    }

    const userId = ctx.from.id.toString();
    const locked = await acquireInteractionLock(userId);

    if (!locked) {
      console.warn(`User ${userId} has another ongoing interaction. Ignoring this message.`);
      return;
    }

    try {
      const currentInteractionID = await loadInteractionID(userId);

      const response = await GenerateContentGoogleGemini(
        "gemini-3-flash-preview",
        finalProcessedPrompt,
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
