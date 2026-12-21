import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { existsSync, readFileSync } from "node:fs";

const loadServiceAccount = () => {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
  }

  const localCredentials = new URL("../serviceAccountKey.json", import.meta.url)
  if (existsSync(localCredentials)) {
    return JSON.parse(readFileSync(localCredentials, "utf8"))
  }

  throw new Error("Firebase service account credentials are not configured")
}

export const app = getApps().length
  ? getApp()
  : initializeApp({ credential: cert(loadServiceAccount()) })
