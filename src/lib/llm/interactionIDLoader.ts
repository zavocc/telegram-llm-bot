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

// Acquire per-user lock, to ensure even if the user spams messages, only one request is processed at a time.
// While it is overkill for single local polling bot, it should be helpful.
// To avoid race conditions, we perform read/write operations in a transaction.
export async function acquireInteractionLock(userId: string): Promise<boolean> {
  const docRef = dbFireStoreClient.collection(COLLECTION_NAME).doc(userId);

  // Perform operations in transaction mode
  return await dbFireStoreClient.runTransaction(async (transaction) => {
    const doc = await transaction.get(docRef);

    // Return false to indicate we cannot acquie lock if the document exists and is currently locked
    if (doc.exists && doc.data()?.isLocked === true) {
      return false;
    }

    transaction.set(
      docRef,
      {
        isLocked: true,
        lockModified: FieldValue.serverTimestamp(),
        lastModified: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    return true;
  });
}

// Release the lock for successful request
export async function unlockInteractionLock(userId: string): Promise<void> {
  const docRef = dbFireStoreClient.collection(COLLECTION_NAME).doc(userId);

  await docRef.set(
    {
      isLocked: false,
      lockModified: FieldValue.serverTimestamp(),
      lastModified: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
}
