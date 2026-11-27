import Link from "next/link";
import PageLayout from "@/components/PageLayout";
import ReadinessPreview from "@/components/ReadinessPreview";

export const metadata = { title: "The product", description: "Explore Horizon's project checklists, launch overview, blockers, deadlines, and cross-project task matrix." };
const features = [
  ["01", "The launch overview", "The whole picture, at a glance.", "Every project has a home: its client, target date, checklist progress, and blocker count. Sort by deadline, name, or completion, or put projects in your own order.", "Projects overview", "/demo"],
  ["02", "Project checklists", "Details that don't disappear.", "Move each task through Not Started, In Progress, Completed, or Blocked. Add notes and custom tasks, filter by category, and see who last made an update.", "Explore a checklist", "/demo"],
  ["03", "The task matrix", "Across projects, without the tab hopping.", "Line up your launches against the same task list. Change statuses inline, group by category, and add missing tasks to a project from the table.", "Open the task matrix", "/demo/table"],
  ["04", "Launch templates", "A familiar starting point. Every time.", "Production deployments, websites, APIs, mobile apps, SaaS launches, or a blank canvas. Edit the preset checklist before you create the project.", "Browse templates", "/templates"],
];
export default function FeaturesPage() { return <PageLayout title={<>A clear view.<br/><em>A considered workflow.</em></>} description="Less time piecing together what's happening. More room to focus on what ships next." kicker="THE PRODUCT"><ReadinessPreview compact/><div className="hz-feature-rows">{features.map(([n,label,title,body,cta,href]) => <article key={n}><div><span className="hz-feature-number">{n} / {label.toUpperCase()}</span><h2>{title}</h2></div><div><p>{body}</p><Link href={href} className="hz-text-link">{cta} ↗</Link></div></article>)}</div><aside className="hz-callout"><h2>Your workspace, your pace.</h2><p>Light and dark themes. Archived projects when the work is done. A private account workspace when you sign in, and an isolated fictional workspace when you try the demo.</p><Link href="/demo" className="hz-button">Try it for yourself ↗</Link></aside></PageLayout>; }
