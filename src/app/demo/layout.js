import { DemoProvider } from "@/components/ProjectRepository";
export const metadata = { title: "Interactive demo — Horizon Tasks", description: "Explore a working launch-readiness workspace with fictional projects. No sign-in required.", robots: { index: false, follow: true } };
export default function DemoLayout({ children }) { return <DemoProvider>{children}</DemoProvider>; }
