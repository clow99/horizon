import Link from "next/link";
import HorizonBrand from "./HorizonBrand";

export default function Footer() {
  return <footer className="hz-footer"><div className="hz-container">
    <div className="hz-footer-top"><div><HorizonBrand/><p>A clear path from almost ready<br/>to ready for the real world.</p></div><div className="hz-footer-links"><div><span>THE PRODUCT</span><Link href="/features">Features</Link><Link href="/templates">Launch templates</Link><Link href="/demo">Interactive demo ↗</Link></div><div><span>THE DETAILS</span><Link href="/docs">Field guide</Link><Link href="/support">Help & support</Link><Link href="/changelog">Changelog</Link></div><div><span>THE SMALL PRINT</span><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/api-docs">API & integrations</Link></div></div></div>
    <div className="hz-footer-bottom"><span>© {new Date().getFullYear()} Horizon Tasks</span><span>Designed & built by <a href="https://cameronlow.com">Cameron Low ↗</a></span><Link href="/status">Service availability</Link></div>
  </div></footer>;
}
