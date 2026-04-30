import { setTimeout as sleep } from "node:timers/promises";

type PhotoAlbum = {
  photos: { messageId: number; fileId: string }[];
  caption?: string;
};

// This is cached
const photoAlbums = new Map<string, PhotoAlbum>();

export async function collectPhotoAlbum(params: {
  chatId: number | string;
  mediaGroupId: string;
  messageId: number;
  fileId: string;
  caption?: string;
}) {
  // check if the album associated with the user ID exists from global photoAlbums cache
  const albumKey = `${params.chatId}:${params.mediaGroupId}`;
  const existingAlbum = photoAlbums.get(albumKey);

  // if the album exists, add the photo to it, and return to prevent creating a new album and continue with this check again
  if (existingAlbum) {
    existingAlbum.photos.push({ messageId: params.messageId, fileId: params.fileId });
    if (params.caption) existingAlbum.caption = params.caption;
    return; // Return so the next message can continue this check
  }

  const album = {
    photos: [{ messageId: params.messageId, fileId: params.fileId }],
    caption: params.caption,
  };

  photoAlbums.set(albumKey, album);
  await sleep(1200);

  const completedAlbum = photoAlbums.get(albumKey);
  if (!completedAlbum) return;

  photoAlbums.delete(albumKey);

  return {
    fileIds: completedAlbum.photos
      .sort((a, b) => a.messageId - b.messageId)
      .map((photo) => photo.fileId),
    caption: completedAlbum.caption,
  };
}
