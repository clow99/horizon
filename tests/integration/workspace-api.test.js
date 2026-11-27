import { auth } from "@/auth";
import { query } from "@/lib/db";
import { GET, POST } from "@/app/api/projects/route";
import { PUT as updateProject, DELETE as deleteProject } from "@/app/api/projects/[id]/route";
import { PATCH as updateTask } from "@/app/api/projects/[id]/tasks/[taskId]/route";
import { PUT as saveOrder } from "@/app/api/projects/order/route";
import {
  resetTestDatabase,
  closeTestDatabase,
  getTestDatabase,
  seedUser,
  seedProject,
  seedTask,
  executeQuery,
} from "../setup/database";
import { createMockRequest } from "../setup/mock-request";

jest.mock("@/auth", () => ({ auth: jest.fn() }));

// Only HTTP serialization is substituted; handlers run their real authorization,
// validation, SQL, and response construction below.
jest.mock("next/server", () => ({
  NextResponse: {
    json: (body, init = {}) => ({
      status: init.status ?? 200,
      json: async () => JSON.parse(JSON.stringify(body)),
    }),
  },
}));

jest.mock("@/lib/db", () => {
  const actual = jest.requireActual("@/lib/db");
  const harness = require("../setup/database");
  const dateFields = ["target_date", "archived_at", "completed_at", "created_at", "updated_at"];
  return {
    ...actual,
    // SQLite returns timestamp text; mysql2 returns Date values. Preserve that
    // driver boundary without substituting any query result or business rule.
    query: async (...args) => {
      const result = await actual.query(...args);
      if (!Array.isArray(result)) return result;
      return result.map(row => {
        const record = { ...row };
        dateFields.forEach(field => {
          if (record[field]) record[field] = new Date(record[field]);
        });
        return record;
      });
    },
    initializeTables: jest.fn(async () => harness.getTestDatabase()),
    // The order route uses mysql2's connection interface. Each operation still
    // executes on the same disposable SQLite database, including rollback.
    getPool: () => ({
      getConnection: async () => {
        const db = harness.getTestDatabase();
        return {
          execute: async (sql, params) => [harness.executeQuery(sql, params)],
          beginTransaction: async () => db.exec("BEGIN"),
          commit: async () => db.exec("COMMIT"),
          rollback: async () => db.exec("ROLLBACK"),
          release: () => {},
        };
      },
    }),
  };
});

const context = (id, taskId) => ({ params: Promise.resolve({ id, taskId }) });
const request = (method, json, url = "/api/projects") => createMockRequest({ method, json, url });
let owner;
let outsider;
let project;
let firstTask;
let secondTask;
let foreignProject;
let foreignTask;

function projectPayload(overrides = {}) {
  return {
    name: project.name,
    description: project.description,
    client: project.client,
    target_date: project.target_date,
    status: project.status,
    ...overrides,
  };
}

beforeEach(() => {
  resetTestDatabase();
  // Production initialization adds this existing field; the older SQLite
  // fixture schema predates it. This changes only the disposable test DB.
  getTestDatabase().exec("ALTER TABLE projects ADD COLUMN project_type TEXT");
  owner = seedUser({ id: "owner", email: "owner@example.com", name: "Workspace Owner" });
  outsider = seedUser({ id: "outsider", email: "outsider@example.com" });
  project = seedProject({ id: "owned-project", user_id: owner.id, name: "Launch checklist", display_order: 7 });
  firstTask = seedTask({ id: "owned-task-a", project_id: project.id, name: "Smoke tests" });
  secondTask = seedTask({ id: "owned-task-b", project_id: project.id, name: "Backup verification", status: "Blocked", notes: "Awaiting the final restore test" });
  foreignProject = seedProject({ id: "foreign-project", user_id: outsider.id, display_order: 9 });
  foreignTask = seedTask({ id: "foreign-task", project_id: foreignProject.id, name: "Another account's task" });
  auth.mockResolvedValue({ user: { id: owner.id, email: owner.email, name: owner.name, image: null } });
});

afterEach(() => {
  closeTestDatabase();
  jest.clearAllMocks();
});

describe("authenticated workspace API regression", () => {
  test.each([
    ["listing projects", () => GET(request("GET"))],
    ["creating projects", () => POST(request("POST", { name: "Unauthorized project" }))],
    ["updating projects", () => updateProject(request("PUT", { name: "Unauthorized edit" }), context(project.id))],
    ["updating tasks", () => updateTask(request("PATCH", { status: "Completed" }), context(project.id, firstTask.id))],
    ["deleting projects", () => deleteProject(request("DELETE"), context(project.id))],
    ["saving order", () => saveOrder(request("PUT", { projectOrder: [project.id] }))],
  ])("rejects anonymous callers when %s", async (_label, call) => {
    auth.mockResolvedValue(null);
    const response = await call();
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
    expect(executeQuery("SELECT name FROM projects WHERE id = ?", [project.id])[0].name).toBe(project.name);
    expect(executeQuery("SELECT status FROM tasks WHERE id = ?", [firstTask.id])[0].status).toBe("Not Started");
    expect(executeQuery("SELECT id FROM projects")).toHaveLength(2);
  });

  test("lists only the caller's projects and scopes archived views", async () => {
    const archived = seedProject({ id: "archived-project", user_id: owner.id, archived: 1, archived_at: "2026-10-01T12:00:00.000Z" });
    const activeResponse = await GET(request("GET"));
    expect(activeResponse.status).toBe(200);
    const active = await activeResponse.json();
    expect(active.map(row => row.id)).toEqual([project.id]);
    expect(active[0].tasks.map(task => task.id).sort()).toEqual([firstTask.id, secondTask.id]);
    const includedResponse = await GET(request("GET", undefined, "/api/projects?archived=include"));
    expect(includedResponse.status).toBe(200);
    expect((await includedResponse.json()).map(row => row.id).sort()).toEqual([archived.id, project.id].sort());
    const archivedResponse = await GET(request("GET", undefined, "/api/projects?archived=only"));
    expect(archivedResponse.status).toBe(200);
    expect((await archivedResponse.json()).map(row => row.id)).toEqual([archived.id]);
  });

  test("creates the project and its checklist under the authenticated owner", async () => {
    const response = await POST(request("POST", {
      name: "Website launch", client: "Fictional client", target_date: "2026-11-19", project_type: "website",
      tasks: [{ name: "Verify DNS", category: "Infrastructure" }, { name: "Smoke test", status: "In Progress", notes: "Check the checkout flow" }],
    }));
    expect(response.status).toBe(201);
    const created = await response.json();
    expect(created).toMatchObject({ name: "Website launch", user_id: owner.id, project_type: "website", target_date: "2026-11-19", archived: false });
    expect(created.tasks).toHaveLength(2);
    const persisted = executeQuery("SELECT * FROM tasks WHERE project_id = ? ORDER BY name", [created.id]);
    expect(persisted.map(task => [task.name, task.status])).toEqual([["Smoke test", "In Progress"], ["Verify DNS", "Not Started"]]);
    expect(created.tasks.every(task => task.project_id === created.id)).toBe(true);
  });

  test.each([
    ["project updates", () => updateProject(request("PUT", { name: "Cross-account edit" }), context(foreignProject.id))],
    ["project deletion", () => deleteProject(request("DELETE"), context(foreignProject.id))],
    ["task updates", () => updateTask(request("PATCH", { status: "Completed" }), context(foreignProject.id, foreignTask.id))],
  ])("rejects another account's %s without changing its records", async (_label, call) => {
    const response = await call();
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(executeQuery("SELECT name FROM projects WHERE id = ?", [foreignProject.id])[0].name).toBe(foreignProject.name);
    expect(executeQuery("SELECT status FROM tasks WHERE id = ?", [foreignTask.id])[0].status).toBe("Not Started");
  });

  test("a partial task update preserves all unmentioned checklist tasks", async () => {
    const response = await updateProject(request("PUT", projectPayload({
      name: "Renamed launch",
      changedTaskIds: [firstTask.id],
      tasks: [{ ...firstTask, status: "Completed", notes: "Smoke tests passed" }],
    })), context(project.id));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.project.name).toBe("Renamed launch");
    expect(body.updatedTasks.map(task => task.id)).toEqual([firstTask.id]);
    expect(body.deletedTaskIds).toEqual([]);
    const rows = executeQuery("SELECT * FROM tasks WHERE project_id = ? ORDER BY id", [project.id]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ id: firstTask.id, status: "Completed", notes: "Smoke tests passed", updated_by_user_id: owner.id });
    expect(rows[0].completed_at).toBeTruthy();
    expect(rows[1]).toMatchObject({ id: secondTask.id, status: "Blocked", notes: secondTask.notes });
  });

  test("explicit task deletion is restricted to the selected project", async () => {
    const response = await updateProject(request("PUT", projectPayload({ deletedTaskIds: [firstTask.id, foreignTask.id] })), context(project.id));
    expect(response.status).toBe(200);
    expect((await response.json()).deletedTaskIds).toEqual([firstTask.id]);
    expect(executeQuery("SELECT id FROM tasks WHERE id = ?", [firstTask.id])).toEqual([]);
    expect(executeQuery("SELECT id FROM tasks WHERE id IN (?, ?)", [secondTask.id, foreignTask.id])).toHaveLength(2);
  });

  test("a task from another project cannot be patched through an owned project", async () => {
    const response = await updateTask(request("PATCH", { status: "Completed" }), context(project.id, foreignTask.id));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Task not found" });
    expect(executeQuery("SELECT status FROM tasks WHERE id = ?", [foreignTask.id])[0].status).toBe("Not Started");
  });

  test("task transitions track completion and author while note-only updates preserve status", async () => {
    const completed = await updateTask(request("PATCH", { status: "Completed" }), context(project.id, firstTask.id));
    expect(completed.status).toBe(200);
    const completedTask = (await completed.json()).updatedTasks[0];
    expect(completedTask).toMatchObject({ status: "Completed", updated_by_user_id: owner.id, updated_by_user_name: owner.name });
    expect(completedTask.completed_at).toBeTruthy();
    const noted = await updateTask(request("PATCH", { notes: "Verified against staging" }), context(project.id, firstTask.id));
    expect(noted.status).toBe(200);
    expect((await noted.json()).updatedTasks[0]).toMatchObject({ status: "Completed", completed_at: completedTask.completed_at, notes: "Verified against staging" });
    const reopened = await updateTask(request("PATCH", { status: "In Progress" }), context(project.id, firstTask.id));
    expect(reopened.status).toBe(200);
    expect((await reopened.json()).updatedTasks[0]).toMatchObject({ status: "In Progress", completed_at: null });
    expect(executeQuery("SELECT status, completed_at FROM tasks WHERE id = ?", [firstTask.id])[0]).toEqual({ status: "In Progress", completed_at: null });
  });

  test("archiving and restoring preserve the checklist and update listing visibility", async () => {
    const archive = await updateProject(request("PUT", projectPayload({ archived: true })), context(project.id));
    expect(archive.status).toBe(200);
    expect((await archive.json()).project).toMatchObject({ archived: true });
    expect(await (await GET(request("GET"))).json()).toEqual([]);
    expect(executeQuery("SELECT id FROM tasks WHERE project_id = ?", [project.id])).toHaveLength(2);
    const restore = await updateProject(request("PUT", projectPayload({ archived: false })), context(project.id));
    expect(restore.status).toBe(200);
    expect((await restore.json()).project).toMatchObject({ archived: false, archived_at: null });
    expect((await (await GET(request("GET"))).json()).map(row => row.id)).toEqual([project.id]);
  });

  test("custom ordering persists for the owner without changing another account", async () => {
    const secondProject = seedProject({ id: "second-owned-project", user_id: owner.id, display_order: 12 });
    const response = await saveOrder(request("PUT", { projectOrder: [secondProject.id, project.id] }));
    expect(response.status).toBe(200);
    const rows = await query("SELECT id, display_order FROM projects WHERE user_id = ? ORDER BY display_order", [owner.id]);
    expect(rows).toEqual([{ id: secondProject.id, display_order: 0 }, { id: project.id, display_order: 1 }]);
    expect(executeQuery("SELECT display_order FROM projects WHERE id = ?", [foreignProject.id])[0].display_order).toBe(9);
  });

  test("an unauthorized project in the order rolls back earlier order writes", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    try {
      const response = await saveOrder(request("PUT", { projectOrder: [project.id, foreignProject.id] }));
      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(executeQuery("SELECT display_order FROM projects WHERE id = ?", [project.id])[0].display_order).toBe(7);
      expect(executeQuery("SELECT display_order FROM projects WHERE id = ?", [foreignProject.id])[0].display_order).toBe(9);
    } finally {
      log.mockRestore();
    }
  });

  test("deleting an owned project cascades only its checklist", async () => {
    const response = await deleteProject(request("DELETE"), context(project.id));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    expect(executeQuery("SELECT id FROM projects WHERE id = ?", [project.id])).toEqual([]);
    expect(executeQuery("SELECT id FROM tasks WHERE project_id = ?", [project.id])).toEqual([]);
    expect(executeQuery("SELECT id FROM tasks WHERE id = ?", [foreignTask.id])).toHaveLength(1);
  });
});
