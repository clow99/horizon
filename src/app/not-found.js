import Link from "next/link";
import PageLayout from "@/components/PageLayout";
export default function NotFound() { return <PageLayout title={<>A little off course.<br/><em>Let's find your way back.</em></>} description="That page isn't on the horizon. The workspace and field guide are right here." kicker="404 / PAGE NOT FOUND"><div className="hz-inline-actions"><Link href="/" className="hz-button">Back to home ↗</Link><Link href="/demo" className="hz-text-link">Open the demo ↗</Link></div></PageLayout>; }
