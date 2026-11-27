import Link from "next/link";

export default function HorizonBrand({ compact = false }) {
  return <Link href="/" className="hz-brand" aria-label="Horizon home">
    <span className="hz-brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M5 22h22M8 18a8 8 0 0 1 16 0M16 3v3M5 8l2 2M27 8l-2 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg></span>
    <span>horizon<span className="hz-brand-dot">.</span>{!compact && <small>LAUNCH MANAGEMENT</small>}</span>
  </Link>;
}
