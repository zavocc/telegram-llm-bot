import { dbFireStoreClient } from "../services/firebaseClient.js";
import { FieldValue } from "firebase-admin/firestore";

const COLLECTION_NAME = "user_interactions";

export async function loadInteractionID(userId: string): Promise<string|undefined> {
  const docRef = dbFireStoreClient.collection(COLLECTION_NAME).doc(userId);
  const doc = await docRef.get();

  if (doc.exists) {
      const data = doc.data();
      if (data && data.interactionID) {
          return data.interactionID;
      }
  } else {
      return undefined;
  }
}

export async function saveInteractionID(userId: string, interactionID: string): Promise<void> {
  const docRef = dbFireStoreClient.collection(COLLECTION_NAME).doc(userId);
  await docRef.set({ interactionID, lastModified: FieldValue.serverTimestamp() }, { merge: true });
}