/* Server-side Firebase setup for service identity, development proxies, and Admin instance reuse. */
import { getAuth } from "firebase-admin/auth";
import { HttpsProxyAgent } from "https-proxy-agent";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

/** Get a dedicated server-side Firebase instance using managed identity or environment-provided credentials. */
export function getAdminApp() {
  const existing = getApps().find((app) => app.name === "storypal-server");
  if (existing) return existing;
  const credentials = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  // Read proxy settings only in development. Proxy both public-key fetches and credential-to-token requests.
  const httpAgent = process.env.NODE_ENV === "development" && process.env.DEV_PROXY_URL
    ? new HttpsProxyAgent(process.env.DEV_PROXY_URL)
    : undefined;
  return initializeApp({
    credential: credentials ? cert(JSON.parse(credentials), httpAgent) : applicationDefault(httpAgent),
    httpAgent,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  }, "storypal-server");
}


/** Verify the Firebase ID token and optionally check whether the session was revoked. */
export async function verifyFirebaseAccount(req, checkRevoked = false) {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) throw Object.assign(new Error("Please sign in to generate a step."), { status: 401, code: "UNAUTHORIZED" });
  const app = getAdminApp();
  let account;
  try {
    account = await getAuth(app).verifyIdToken(token, checkRevoked);
  } catch (error) {
    // Treat only invalid tokens as sign-in errors and let the caller handle infrastructure failures.
    if (/^auth\/(argument-error|invalid-id-token|id-token-expired|id-token-revoked|user-disabled|user-not-found)$/.test(error.code || "")) {
      throw Object.assign(new Error("Please sign in again."), { status: 401, code: "UNAUTHORIZED" });
    }
    throw error;
  }
  return { app, account };
}

/** Reference the deletion marker outside the user data tree so it survives recursive cleanup. */
export function getAccountDeletionRef(db, uid) {
  return db.collection("accountDeletions").doc(uid);
}

/** Block generation requests once account deletion begins. */
export async function verifyGenerationAccount(req) {
  const { app, account: { uid } } = await verifyFirebaseAccount(req);
  if ((await getAccountDeletionRef(getFirestore(app), uid).get()).exists) {
    throw Object.assign(new Error("Account deletion is in progress or complete."), { status: 403, code: "ACCOUNT_DELETING" });
  }
  return { app, uid };
}
