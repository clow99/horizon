import Link from "next/link";
import { createDemoState } from "@/lib/demo/model";

const launches = createDemoState(0).projects.filter((project) => !project.archived);
const statusClass = { Completed: "done", Blocked: "blocked", "In Progress": "started" };

export default function ReadinessPreview() {
  return (
    <section className="hz-flight-board" aria-label="Sample launch board">
      <header><span className="hz-small-label">Sample workspace</span><h2>Launch board</h2></header>
      <ol>
        {launches.map((project) => {
          const done = project.tasks.filter((task) => task.status === "Completed").length;
          const blocked = project.tasks.filter((task) => task.status === "Blocked").length;
          return (
            <li key={project.id}>
              <div className="hz-flight-title"><strong>{project.name}</strong><span>{done} / {project.tasks.length}</span></div>
              <div className="hz-flight-track" aria-hidden="true">
                {project.tasks.map((task) => <span key={task.id} className={statusClass[task.status]} />)}
              </div>
              <div className="hz-flight-foot"><span>{project.client}</span><span className={blocked ? "hz-flight-alert" : ""}>{blocked ? blocked + " blocked" : done === project.tasks.length ? "Complete" : "In progress"}</span></div>
            </li>
          );
        })}
      </ol>
      <Link href="/demo">Open the editable board <span aria-hidden="true">↗</span></Link>
    </section>
  );
}
