"use client";
import DashboardClient from "@/components/DashboardClient";
import TableClient from "@/components/TableClient";
import { useDemoWorkspace } from "@/components/ProjectRepository";

export default function DemoWorkspace({ view = "dashboard" }) {
  const { snapshot, session } = useDemoWorkspace();
  return view === "table"
    ? <TableClient initialProjects={snapshot.projects} session={session} />
    : <DashboardClient initialProjects={snapshot.projects.filter((project) => !project.archived)} session={session} />;
}
