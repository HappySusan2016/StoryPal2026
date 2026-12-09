"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import PortalShell from "./PortalShell";
import PortalText from "./PortalText";
import { useTranslation } from "../hooks/useTranslation";
import { accountRequest } from "../lib/accountClient";
import { agreementSummary, requiredAgreementVersion, signupAgreement } from "../lib/accountPolicy";
import { auth } from "../lib/firebaseClient";

const accessiblePages = new Set(["/login", "/signup", "/forgot-password", "/terms", "/privacy", "/settings"]);

export default function AccountAgreementGate({ children }) {
  const pathname = usePathname();
  const { t } = useTranslation();
  const [status, setStatus] = useState({ state: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    let sequence = 0;
    async function check(user) {
      const request = ++sequence;
      if (!user) {
        setStatus({ state: "ready" });
        return;
      }
      try {
        const result = await accountRequest(user);
        if (request === sequence) {
          setStatus({
            user,
            state: result.deleting ? "deleting" : result.agreed ? "ready" : "agreement",
          });
        }
      } catch {
        if (request === sequence) setStatus({ user, state: "error" });
      }
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setStatus({ state: "loading", user });
      check(user);
    });
    const refresh = () => check(auth.currentUser);
    window.addEventListener("storypal:account-changed", refresh);
    return () => {
      sequence++;
      unsubscribe();
      window.removeEventListener("storypal:account-changed", refresh);
    };
  }, [attempt]);

  async function accept(event) {
    event.preventDefault();
    const { user } = status;
    setSaving(true);
    setSaveFailed(false);
    try {
      await accountRequest(user, "POST", { version: requiredAgreementVersion });
      if (auth.currentUser?.uid === user.uid) setStatus({ state: "ready", user });
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  }

  if (accessiblePages.has(pathname) || status.state === "ready") return children;
  return (
    <PortalShell>
      <main className="auth-wrap">
        <section className="form-panel">
          {status.state === "loading" && <p role="status">{t("Loading…")}</p>}
          {status.state === "error" && (
            <>
              <p role="alert">{t("Could not check your account. Please try again.")}</p>
              <button className="primary" onClick={() => setAttempt(attempt + 1)}>{t("Try again")}</button>
            </>
          )}
          {status.state === "deleting" && (
            <>
              <h1>{t("Account deletion is pending")}</h1>
              <p>{t("Go to Settings to retry deleting your account.")}</p>
              <Link href="/settings">{t("Settings")}</Link>
            </>
          )}
          {status.state === "agreement" && (
            <>
              <h1>{t("Review the StoryPal terms")}</h1>
              <ul className="list-disc pl-5">
                {agreementSummary.map((item) => <li key={item}>{t(item)}</li>)}
              </ul>
              <form onSubmit={accept}>
                {saveFailed && <p role="alert">{t("Could not save your agreement. Please try again.")}</p>}
                <label className="consent">
                  <input type="checkbox" required />
                  <span><PortalText text={t(signupAgreement)} /></span>
                </label>
                <button className="primary" disabled={saving}>{t(saving ? "Working..." : "Agree and continue")}</button>
              </form>
            </>
          )}
        </section>
      </main>
    </PortalShell>
  );
}
