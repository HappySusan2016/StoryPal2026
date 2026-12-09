"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import PortalShell from "../components/PortalShell";
import { useTranslation } from "../hooks/useTranslation";
import { auth } from "../lib/firebaseClient";

export default function ForgotPasswordPage() {
  const { t, language } = useTranslation();
  const emailInput = useRef(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const email = sessionStorage.getItem("sp.resetEmail");
    sessionStorage.removeItem("sp.resetEmail");
    if (email && emailInput.current && !emailInput.current.value) emailInput.current.value = email;
  }, []);

  async function sendReset(event) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email").trim();
    setBusy(true);
    setError("");
    try {
      auth.languageCode = language;
      await sendPasswordResetEmail(auth, email, { url: new URL("/login", window.location.origin).href });
      setSent(true);
    } catch (error) {
      if (error.code === "auth/user-not-found") setSent(true);
      else setError({
        "auth/invalid-email": "Enter a valid email address.",
        "auth/too-many-requests": "Too many attempts. Please try again later.",
        "auth/network-request-failed": "Network unavailable. Please try again.",
      }[error.code] || "Could not request a password reset. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PortalShell>
      <main className="auth-wrap">
        <section className="form-panel">
          <h1>{t("Reset your password")}</h1>
          {sent ? (
            <p role="status">{t("If this email has an account, you’ll receive a password reset link.")}</p>
          ) : (
            <form onSubmit={sendReset}>
              {error && <p className="notice error" role="alert">{t(error)}</p>}
              <label htmlFor="reset-email">{t("Email address")}</label>
              <input id="reset-email" ref={emailInput} name="email" type="email" autoComplete="email" maxLength={254} required />
              <button className="primary" disabled={busy}>{t(busy ? "Working..." : "Send reset link")}</button>
            </form>
          )}
          <p className="switch"><Link href="/login">{t("Back to sign in")}</Link></p>
        </section>
      </main>
    </PortalShell>
  );
}
