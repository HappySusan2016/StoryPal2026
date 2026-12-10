/* Permanently delete the current account and its Firebase data. */
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getAccountDeletionRef, verifyFirebaseAccount } from "../../lib/firebaseAdmin";

export const maxDuration = 60;

/** Require recent authentication before users can delete their own account. */
export async function DELETE(request) {
  try {
    const { app, account: { uid, auth_time: authTime } } = await verifyFirebaseAccount(request, true);
    const authenticationAge = Math.floor(Date.now() / 1000) - authTime;
    if (!Number.isInteger(authTime) || authenticationAge < 0 || authenticationAge > 300) {
      return Response.json({ code: "RECENT_LOGIN_REQUIRED" }, { status: 401 });
    }
    const db = getFirestore(app);
    // Keep a marker keyed by the old UID to block existing tokens from writing. Cleanup can be retried.
    await getAccountDeletionRef(db, uid).set({ deleting: true });
    await db.recursiveDelete(db.collection("users").doc(uid));
    try {
      await getAuth(app).deleteUser(uid);
    } catch (error) {
      // Another request may have already deleted this account.
      if (error.code !== "auth/user-not-found") throw error;
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error.status === 401) {
      return Response.json({ code: "RECENT_LOGIN_REQUIRED" }, { status: 401 });
    }
    console.error("Account deletion failed", error.code || error.name);
    return Response.json({ code: "DELETION_FAILED" }, { status: 500 });
  }
}
