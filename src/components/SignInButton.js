"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";

export default function SignInButton({ className = "hz-button hz-button-quiet", children = "Sign in with Google" }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function login() {
    setPending(true); setError("");
    try { await signIn("google", { callbackUrl: "/dashboard" }); }
    catch { setError("Sign-in could not start. Please try again."); }
    finally { setPending(false); }
  }
  return <span className="hz-signin"><button type="button" onClick={login} disabled={pending} className={className}>{pending ? "Connecting…" : children}</button>{error && <span role="alert" className="hz-form-error">{error}</span>}</span>;
}
