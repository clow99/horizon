"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import HorizonBrand from "./HorizonBrand";
import ThemeToggle from "./ThemeToggle";
import SignInButton from "./SignInButton";

const links = [["/features", "Product"], ["/templates", "Templates"], ["/docs", "The field guide"]];
export default function PublicHeader() {
  const pathname = usePathname();
  const menu = useRef(null);
  return <header className="hz-public-header"><div className="hz-container hz-header-inner">
    <HorizonBrand />
    <nav aria-label="Main navigation" className="hz-desktop-nav">{links.map(([href, label]) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>)}</nav>
    <div className="hz-header-actions"><ThemeToggle/><SignInButton className="hz-text-button">Sign in <span aria-hidden="true">↗</span></SignInButton><Link href="/demo" className="hz-button hz-button-small">Try the demo <span aria-hidden="true">↗</span></Link></div>
    <details className="hz-mobile-nav" ref={menu} onKeyDown={event => { if (event.key === "Escape") { menu.current.open = false; menu.current.querySelector("summary").focus(); } }}><summary aria-label="Open navigation">Menu <span aria-hidden="true">＋</span></summary><nav aria-label="Mobile navigation">{links.map(([href, label]) => <Link key={href} href={href} onClick={() => { menu.current.open = false; }}>{label}</Link>)}<Link href="/demo" onClick={() => { menu.current.open = false; }}>Try the demo ↗</Link><SignInButton>Sign in with Google</SignInButton></nav></details>
  </div></header>;
}
