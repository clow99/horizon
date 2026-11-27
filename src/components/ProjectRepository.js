"use client";

import { createContext, useContext, useEffect, useState, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { createDemoStore, DEMO_USER } from "@/lib/demo/model.js";

const liveRepository = { request: (...args) => fetch(...args), isDemo: false };
const ProjectRepositoryContext = createContext(null);

export function useProjectRepository() {
  return useContext(ProjectRepositoryContext)?.repository || liveRepository;
}

export function useWorkspaceMode() {
  const context = useContext(ProjectRepositoryContext);
  return {
    isDemo: Boolean(context),
    dashboardHref: context ? "/demo" : "/dashboard",
    tableHref: context ? "/demo/table" : "/table",
    profileHref: context ? "/features" : "/profile",
  };
}

function ReadyDemoProvider({ store, children }) {
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const [generation, setGeneration] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const reset = () => {
    store.reset();
    setGeneration((value) => value + 1);
    setAnnouncement("Demo reset. The sample workspace has been restored.");
  };
  const repository = useMemo(() => ({ request: store.request, isDemo: true }), [store]);
  return (
    <ProjectRepositoryContext.Provider value={{ repository, snapshot, generation }}>
      <aside className="hz-demo-banner" aria-label="Demo workspace">
        <div className="hz-demo-label"><span className="hz-demo-dot" /><strong>Interactive demo</strong><span>Fictional data · {store.isMemoryOnly() ? "changes last until you leave this page" : "changes stay in this tab"}</span></div>
        <div className="hz-demo-actions"><Link href="/">Back to website</Link><button type="button" onClick={reset}>Reset demo <span aria-hidden="true">↺</span></button></div>
        <span className="sr-only" role="status" aria-live="polite">{announcement}</span>
      </aside>
      <div key={generation}>{children}</div>
    </ProjectRepositoryContext.Provider>
  );
}

export function DemoProvider({ children }) {
  const [store, setStore] = useState(null);
  useEffect(() => {
    let storage = null;
    try { storage = window.sessionStorage; } catch { /* Keep the demo usable in memory. */ }
    setStore(createDemoStore({ storage }));
  }, []);
  if (!store) return <main className="hz-demo-loading" aria-busy="true"><p>Opening your sample workspace…</p></main>;
  return <ReadyDemoProvider store={store}>{children}</ReadyDemoProvider>;
}

export function useDemoWorkspace() {
  const context = useContext(ProjectRepositoryContext);
  if (!context) throw new Error("Demo workspace requires DemoProvider.");
  return { ...context, session: { user: DEMO_USER } };
}
