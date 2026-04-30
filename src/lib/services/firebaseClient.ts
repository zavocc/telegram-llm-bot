import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const currentDir = dirname(fileURLToPath(import.meta.url));

const serviceAccountPath =
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH ??
  join(currentDir, "../../../keys/firebase-service-account-admin.json");

const serviceAccount = JSON.parse(
  await readFile(serviceAccountPath, "utf8"),
);

initializeApp({
  credential: cert(serviceAccount),
});

export const dbFireStoreClient = getFirestore(process.env.FIREBASE_DATABASE_NAME ?? "(default)");