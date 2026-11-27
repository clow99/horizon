import { PROJECT_TYPES } from "../../config/projectTypes.js";

export const DEMO_STORAGE_KEY = "horizon.demo.v1";
export const DEMO_USER = Object.freeze({ id: "demo-riley", name: "Riley Morgan", email: "riley@example.com", image: null });
const VERSION = 1;
const STATUSES = new Set(["Not Started", "In Progress", "Completed", "Blocked"]);
const clone = (value) => JSON.parse(JSON.stringify(value));
const dateAt = (start, days) => new Date(start + days * 86400000).toISOString().slice(0, 10);

export function createDemoState(now = Date.now()) {
  const examples = [
    ["larkspur", "Larkspur Booking Portal", "Larkspur Studio", "deployment", 18, "Online booking and appointment reminders replacing a legacy site."],
    ["northline", "Northline Storefront", "Northline Supply", "website", 7, "A faster storefront and clearer product discovery for an independent retailer."],
    ["ledgerly", "Ledgerly Billing API", "Ledgerly", "api", 4, "A billing service ready for its final smoke tests."],
    ["fieldwork", "Fieldwork Client Portal", "Fieldwork", "saas", -2, "The launch needs one security review before the team can proceed."],
    ["trailhead", "Trailhead Mobile", "Trailhead Collective", "mobile", 23, "A companion app for planning and sharing local outdoor trips."],
    ["atlas", "Atlas Knowledge Base", "Atlas Workshop", "website", -16, "A completed documentation launch, retained in the archive."],
  ];
  return {
    version: VERSION,
    startedAt: new Date(now).toISOString(),
    projects: examples.map(([id, name, client, type, days, description], projectIndex) => {
      const archived = projectIndex === 5;
      return {
        id: `demo-${id}`, name, client, description, project_type: type,
        target_date: dateAt(now, days), status: archived ? "Deployed" : "In Progress",
        archived, archived_at: archived ? new Date(now - 14 * 86400000).toISOString() : null,
        display_order: projectIndex, created_at: new Date(now - (20 - projectIndex) * 86400000).toISOString(),
        tasks: PROJECT_TYPES[type].tasks.map((task, taskIndex) => {
          const status = archived || projectIndex === 2 || taskIndex < (projectIndex === 0 ? 7 : 4)
            ? "Completed" : taskIndex === 7 && projectIndex !== 4 ? "Blocked" : taskIndex % 3 === 0 ? "In Progress" : "Not Started";
          return {
            ...task, id: `demo-${id}-${task.id}`, project_id: `demo-${id}`, status,
            required: true,
            notes: status === "Blocked" ? "Waiting for the final review. Confirm with the project owner before launch." : "",
            completed_at: status === "Completed" ? new Date(now - 86400000).toISOString() : null,
            updated_at: new Date(now - 3600000).toISOString(),
            updated_by_user_id: DEMO_USER.id, updated_by_user_name: DEMO_USER.name, updated_by_user_image: null,
          };
        }),
      };
    }),
  };
}

function validState(value) {
  return value?.version === VERSION && typeof value.startedAt === "string" && Array.isArray(value.projects)
    && value.projects.every((project) => typeof project.id === "string" && typeof project.name === "string"
      && Array.isArray(project.tasks) && project.tasks.every((task) => typeof task.id === "string" && STATUSES.has(task.status)));
}

/** Browser-local persistence only. This module deliberately has no HTTP or database dependency. */
export function createDemoStore({ storage = null, now = () => Date.now(), idFactory } = {}) {
  let sequence = 0;
  const makeId = idFactory || (() => `demo-new-${globalThis.crypto?.randomUUID?.() || `${now()}-${++sequence}`}`);
  let state = createDemoState(now());
  let memoryOnly = !storage;
  const listeners = new Set();
  try {
    const saved = storage?.getItem(DEMO_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (validState(parsed)) state = parsed;
    }
  } catch { memoryOnly = true; }
  const persist = () => {
    if (!storage || memoryOnly) return;
    try { storage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state)); }
    catch { memoryOnly = true; }
  };
  persist();
  const commit = (projects) => {
    state = { ...state, projects };
    persist();
    listeners.forEach((listener) => listener());
  };
  const response = (body, status = 200) => Response.json(body, { status });
  const taskWithTracking = (task, projectId, previous = {}) => {
    const status = task.status || previous.status || "Not Started";
    if (!STATUSES.has(status)) throw new Error("Choose a valid task status.");
    if (!(task.name || previous.name || "").trim()) throw new Error("Give the task a name.");
    return {
      ...previous, ...task, id: task.id || previous.id || makeId(), project_id: projectId,
      name: (task.name || previous.name).trim(), status,
      required: Boolean(task.required ?? previous.required), notes: task.notes ?? previous.notes ?? "",
      completed_at: status === "Completed" ? task.completed_at || previous.completed_at || new Date(now()).toISOString() : null,
      updated_at: new Date(now()).toISOString(), updated_by_user_id: DEMO_USER.id,
      updated_by_user_name: DEMO_USER.name, updated_by_user_image: null,
    };
  };
  const request = async (input, options = {}) => {
    try {
      const url = new URL(input, "https://demo.horizon.local");
      const method = (options.method || "GET").toUpperCase();
      const body = options.body ? JSON.parse(options.body) : {};
      if (url.pathname === "/api/projects" && method === "GET") {
        const archived = url.searchParams.get("archived");
        return response(clone(state.projects.filter((project) => archived === "include" || (archived === "only" ? project.archived : !project.archived))));
      }
      if (url.pathname === "/api/projects" && method === "POST") {
        if (!body.name?.trim()) return response({ error: "Give the project a name." }, 400);
        const id = makeId();
        const project = {
          id, name: body.name.trim(), description: body.description || "", client: body.client || "",
          target_date: body.target_date || "", status: body.status || "Planning", project_type: body.project_type || "custom",
          archived: false, archived_at: null, display_order: 0, created_at: new Date(now()).toISOString(),
          tasks: (body.tasks || []).map((task) => taskWithTracking({ ...task, id: makeId() }, id)),
        };
        commit([project, ...state.projects.map((item, index) => ({ ...item, display_order: index + 1 }))]);
        return response(clone(project), 201);
      }
      if (url.pathname === "/api/projects/order" && method === "PUT") {
        const ids = Array.isArray(body.projectOrder) ? [...new Set(body.projectOrder)] : [];
        const ordered = ids.map((id) => state.projects.find((project) => project.id === id)).filter(Boolean);
        const remaining = state.projects.filter((project) => !ids.includes(project.id));
        commit([...ordered, ...remaining].map((project, index) => ({ ...project, display_order: index })));
        return response({ success: true });
      }
      const match = url.pathname.match(/^\/api\/projects\/([^/]+)(?:\/tasks\/([^/]+))?$/);
      if (!match) return response({ error: "This action is unavailable in the demo." }, 404);
      const project = state.projects.find((item) => item.id === match[1]);
      if (!project) return response({ error: "Project not found." }, 404);
      if (match[2] && method === "PATCH") {
        const previous = project.tasks.find((task) => task.id === match[2]);
        if (!previous) return response({ error: "Task not found." }, 404);
        const task = taskWithTracking({ ...body, id: previous.id }, project.id, previous);
        commit(state.projects.map((item) => item.id === project.id ? { ...item, tasks: item.tasks.map((itemTask) => itemTask.id === task.id ? task : itemTask) } : item));
        return response({ project: null, updatedTasks: [clone(task)], deletedTaskIds: [], fullProject: false });
      }
      if (!match[2] && method === "DELETE") {
        commit(state.projects.filter((item) => item.id !== project.id));
        return response({ success: true });
      }
      if (!match[2] && method === "PUT") {
        const next = { ...project };
        for (const key of ["name", "description", "client", "target_date", "status", "project_type"]) {
          if (body[key] !== undefined) next[key] = body[key];
        }
        if (!String(next.name).trim()) return response({ error: "Give the project a name." }, 400);
        if (body.archived !== undefined) {
          next.archived = Boolean(body.archived);
          next.archived_at = next.archived ? body.archived_at || new Date(now()).toISOString() : null;
        }
        const deletedIds = new Set(body.deletedTaskIds || []);
        const changedIds = new Set(body.changedTaskIds || []);
        let tasks = project.tasks.filter((task) => !deletedIds.has(task.id));
        let updatedTasks = [];
        if (Array.isArray(body.tasks)) {
          const incoming = changedIds.size ? body.tasks.filter((task) => !task.id || changedIds.has(task.id)) : body.tasks;
          updatedTasks = incoming.map((task) => taskWithTracking(task, project.id, tasks.find((item) => item.id === task.id)));
          if (changedIds.size) {
            const updates = new Map(updatedTasks.map((task) => [task.id, task]));
            tasks = [...tasks.map((task) => updates.get(task.id) || task), ...updatedTasks.filter((task) => !tasks.some((item) => item.id === task.id))];
          } else {
            tasks.forEach((task) => { if (!updatedTasks.some((item) => item.id === task.id)) deletedIds.add(task.id); });
            tasks = updatedTasks;
          }
        }
        next.tasks = tasks;
        commit(state.projects.map((item) => item.id === project.id ? next : item));
        const { tasks: ignoredTasks, ...metadata } = next;
        return response({ project: clone(metadata), updatedTasks: clone(updatedTasks), deletedTaskIds: [...deletedIds], fullProject: false });
      }
      return response({ error: "This action is unavailable in the demo." }, 405);
    } catch (error) { return response({ error: error.message || "Unable to save this demo change." }, 400); }
  };
  return {
    request,
    getSnapshot: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    isMemoryOnly: () => memoryOnly,
    reset() {
      state = createDemoState(now());
      persist();
      listeners.forEach((listener) => listener());
    },
  };
}
