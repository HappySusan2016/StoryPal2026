import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { requiredAgreementVersion } from "../../lib/accountPolicy";
import { getAdminApp } from "../../lib/firebaseAdmin";

export const runtime = "nodejs";

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

// All operations address the caller's account. No UID or email is accepted from the request body.
async function withAccount(request, operation) {
  const token = request.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return json({ code: "UNAUTHORIZED" }, 401);
  try {
    const app = getAdminApp();
    const auth = getAuth(app);
    let caller;
    try {
      caller = await auth.verifyIdToken(token, true);
    } catch (error) {
      if (/^auth\/(argument-error|invalid-argument|invalid-id-token|id-token-expired|id-token-revoked|user-disabled|user-not-found)$/.test(error.code)) {
        return json({ code: "UNAUTHORIZED" }, 401);
      }
      throw error;
    }
    const db = getFirestore(app);
    return await operation({
      auth, db, caller,
      account: db.doc(`users/${caller.uid}`),
      deletion: db.doc(`accountDeletions/${caller.uid}`),
    });
  } catch (error) {
    console.error("Account operation failed", error.code || error.name);
    return json({ code: "ACCOUNT_OPERATION_FAILED" }, 503);
  }
}

export function GET(request) {
  return withAccount(request, async ({ account, deletion }) => {
    const [profile, pending] = await Promise.all([account.get(), deletion.get()]);
    return json({
      agreed: profile.get("policyAgreement.version") === requiredAgreementVersion,
      deleting: pending.exists,
    });
  });
}

export function POST(request) {
  return withAccount(request, async ({ db, account, deletion }) => {
    const body = await request.json().catch(() => null);
    if (body?.version !== requiredAgreementVersion) {
      return json({ code: "INVALID_AGREEMENT_VERSION" }, 400);
    }
    const result = await db.runTransaction(async (transaction) => {
      if ((await transaction.get(deletion)).exists) return false;
      const profile = await transaction.get(account);
      if (profile.get("policyAgreement.version") !== requiredAgreementVersion) {
        transaction.set(account, {
          policyAgreement: {
            version: requiredAgreementVersion,
            acceptedAt: FieldValue.serverTimestamp(),
          },
        }, { merge: true });
      }
      return true;
    });
    return result
      ? new Response(null, { status: 204 })
      : json({ code: "ACCOUNT_DELETION_PENDING" }, 409);
  });
}

export function DELETE(request) {
  return withAccount(request, async ({ auth, db, caller, account, deletion }) => {
    if (!Number.isFinite(caller.auth_time) || Date.now() / 1000 - caller.auth_time > 300) {
      return json({ code: "RECENT_SIGN_IN_REQUIRED" }, 403);
    }
    await deletion.set({ requestedAt: FieldValue.serverTimestamp() }, { merge: true });
    await db.recursiveDelete(account);
    await auth.deleteUser(caller.uid).catch((error) => {
      if (error.code !== "auth/user-not-found") throw error;
    });
    // Keep the write lock until all already-issued ID tokens have expired.
    await deletion.set({ expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000) }, { merge: true })
      .catch((error) => console.error("Could not set account deletion marker expiry", error.code || error.name));
    return new Response(null, { status: 204 });
  });
}
