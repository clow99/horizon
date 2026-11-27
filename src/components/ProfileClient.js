"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import HorizonBrand from "./HorizonBrand";
import Footer from "./Footer";
import ThemeToggle from "./ThemeToggle";
import { useTheme } from "./ThemeProvider";

export default function ProfileClient({ user }) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [name, setName] = useState(user.name || "");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function save(event) {
    event.preventDefault(); setMessage(""); setError("");
    if (!name.trim()) { setError("Enter a name before saving."); return; }
    setPending(true);
    try {
      const response = await fetch("/api/user/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim() }) });
      if (!response.ok) throw new Error("Profile save failed");
      setMessage("Your profile has been updated."); router.refresh();
    } catch { setError("Your profile could not be saved. Your previous details are unchanged. Please try again."); }
    finally { setPending(false); }
  }
  const memberSince = user.created_at ? new Date(user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : null;
  return <div className="hz-workspace hz-profile"><header className="hz-profile-header"><div className="hz-container"><HorizonBrand/><nav aria-label="Workspace navigation"><Link href="/dashboard">Launch overview</Link><Link href="/table">Task matrix</Link><ThemeToggle/><button type="button" onClick={() => signOut({ callbackUrl: "/" })}>Sign out ↗</button></nav></div></header><main id="main-content" className="hz-container hz-profile-main"><div className="hz-workspace-heading"><p>YOUR WORKSPACE, YOUR WAY</p><h1>A little space for you.</h1><p>Keep your details up to date and make the workspace feel like home.</p></div><div className="hz-profile-grid"><section className="hz-profile-card"><div className="hz-profile-identity">{user.image ? <Image src={user.image} width={54} height={54} alt="" unoptimized/> : <span aria-hidden="true">{(user.name || "H").slice(0,1)}</span>}<div><h2>{user.name || "Your profile"}</h2><p>{user.email}</p></div><span className="hz-profile-account-badge">GOOGLE ACCOUNT</span></div><form onSubmit={save}><label htmlFor="profile-name">Your name</label><input id="profile-name" name="name" autoComplete="name" value={name} onChange={event => setName(event.target.value)} maxLength={255} required disabled={pending}/><label htmlFor="profile-email">Email address</label><input id="profile-email" value={user.email || ""} readOnly type="email"/><p className="hz-profile-help">Your email is linked to your Google account and cannot be changed here.</p>{memberSince && <p className="hz-profile-since">Part of your launch routine since {memberSince}.</p>}<div className="hz-profile-form-actions"><button className="hz-button" type="submit" disabled={pending}>{pending ? "Saving…" : "Save your details"}<span aria-hidden="true">↗</span></button><button className="hz-text-button" type="button" onClick={() => { setName(user.name || ""); setError(""); setMessage(""); }} disabled={pending}>Reset changes</button></div>{error && <p role="alert" className="hz-profile-error">{error}</p>}{message && <p role="status" className="hz-profile-success">{message}</p>}</form></section><aside className="hz-profile-aside"><section className="hz-profile-card"><span className="hz-feature-number">SET THE MOOD</span><h2>Your working light.</h2><p>Early start or late-night launch? Choose the theme that works for you.</p><div className={`hz-theme-preview hz-theme-preview-${theme}`} aria-hidden="true"><span/><div><i/><i/><i/></div></div><div className="hz-profile-theme"><span>{theme === "dark" ? "After hours" : "Daylight"}<small>{theme === "dark" ? "Dark" : "Light"} theme is active</small></span><button type="button" onClick={toggleTheme}>Switch to {theme === "dark" ? "light" : "dark"} ↗</button></div></section><section className="hz-profile-note"><span className="hz-feature-number">A LITTLE GUIDANCE</span><p>Your projects, tasks, and launch history stay in your account workspace. The public demo is a separate space with fictional data.</p><Link href="/docs" className="hz-text-link">Open the field guide ↗</Link></section></aside></div></main><Footer/></div>;
}
