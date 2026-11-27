import Link from "next/link";
import PublicHeader from "./PublicHeader";
import Footer from "./Footer";
import ReadinessPreview from "./ReadinessPreview";
import SignInButton from "./SignInButton";

export default function LandingPage() {
  return (
    <div className="hz-public">
      <PublicHeader />
      <main id="main-content" className="hz-container hz-release-home">
        <section className="hz-release-intro">
          <div className="hz-release-copy">
            <h1>Ready for <br /><i>release?</i></h1>
            <p>Review open tasks, blockers and deadlines across every project heading for launch.</p>
            <div className="hz-hero-actions">
              <Link className="hz-button" href="/demo">Try the demo <span aria-hidden="true">↗</span></Link>
              <SignInButton />
            </div>
          </div>
          <ReadinessPreview />
        </section>
        <nav className="hz-release-links" aria-label="Explore Horizon">
          <Link href="/templates"><strong>Launch templates</strong><span>Build a checklist for your release. ↗</span></Link>
          <Link href="/demo/table"><strong>Task matrix</strong><span>Compare the same task across launches. ↗</span></Link>
          <Link href="/docs"><strong>Field guide</strong><span>How projects, tasks and archives work. ↗</span></Link>
        </nav>
      </main>
      <Footer />
    </div>
  );
}
