import test from "node:test";
import assert from "node:assert/strict";
import { createDemoState, createDemoStore, DEMO_STORAGE_KEY } from "../src/lib/demo/model.js";

const START = Date.parse("2026-10-30T12:00:00Z");
const makeStorage = () => {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
};
const makeStore = (options = {}) => {
  let sequence = 0;
  return createDemoStore({ now: () => START, idFactory: () => `created-${++sequence}`, ...options });
};
const send = async (store, path, method = "GET", body) => {
  const result = await store.request(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  return { status: result.status, body: await result.json() };
};

test("fixtures contain five active launches, one archive, and coherent completion states", () => {
  const state = createDemoState(START);
  assert.equal(state.projects.filter((project) => !project.archived).length, 5);
  assert.equal(state.projects.filter((project) => project.archived).length, 1);
  assert.deepEqual(state.projects.map((project) => project.tasks.length), [12, 10, 10, 12, 10, 10]);
  assert.equal(state.projects[0].target_date, "2026-11-17");
  assert.ok(state.projects.some((project) => project.tasks.some((task) => task.status === "Blocked")));
  assert.equal(new Set(state.projects.flatMap((project) => project.tasks.map((task) => task.id))).size, 64);
});

test("created projects preserve customized templates and generate distinct task identities", async () => {
  const store = makeStore();
  const result = await send(store, "/api/projects", "POST", { name: "A custom launch", project_type: "custom", tasks: [{ id: "old-template-id", name: "Check robots", category: "Marketing", status: "Not Started" }] });
  assert.equal(result.status, 201);
  assert.equal(result.body.name, "A custom launch");
  assert.notEqual(result.body.tasks[0].id, "old-template-id");
  assert.equal(store.getSnapshot().projects[0].id, result.body.id);
  const deleted = await send(store, `/api/projects/${result.body.id}`, "DELETE");
  assert.equal(deleted.status, 200);
  assert.ok(!store.getSnapshot().projects.some((project) => project.id === result.body.id));
});

test("task status and notes update without losing sibling tasks and clear completion dates", async () => {
  const store = makeStore();
  const project = store.getSnapshot().projects[0];
  const task = project.tasks[7];
  const completed = await send(store, `/api/projects/${project.id}/tasks/${task.id}`, "PATCH", { status: "Completed", notes: "Review received" });
  assert.equal(completed.body.updatedTasks[0].completed_at, new Date(START).toISOString());
  assert.equal(completed.body.updatedTasks[0].notes, "Review received");
  const reopened = await send(store, `/api/projects/${project.id}/tasks/${task.id}`, "PATCH", { status: "Blocked" });
  assert.equal(reopened.body.updatedTasks[0].completed_at, null);
  assert.equal(store.getSnapshot().projects[0].tasks.length, 12);
  assert.equal(store.getSnapshot().projects[0].tasks[0].status, "Completed");
});

test("partial updates keep siblings while full lists and explicit deletions remove tasks", async () => {
  const store = makeStore();
  const project = store.getSnapshot().projects[0];
  const first = project.tasks[0];
  const second = project.tasks[1];
  await send(store, `/api/projects/${project.id}`, "PUT", { changedTaskIds: [first.id], tasks: [{ ...first, status: "Blocked" }], deletedTaskIds: [second.id] });
  let current = store.getSnapshot().projects[0];
  assert.equal(current.tasks.length, 11);
  assert.equal(current.tasks[0].status, "Blocked");
  assert.ok(!current.tasks.some((task) => task.id === second.id));
  const shortened = await send(store, `/api/projects/${project.id}`, "PUT", { name: "Renamed launch", tasks: current.tasks.slice(0, 2) });
  assert.equal(shortened.body.deletedTaskIds.length, 9);
  current = store.getSnapshot().projects[0];
  assert.equal(current.name, "Renamed launch");
  assert.equal(current.tasks.length, 2);
});

test("archive, restore, and saved order remain consistent in both project views", async () => {
  const store = makeStore();
  const first = store.getSnapshot().projects[0];
  const second = store.getSnapshot().projects[1];
  await send(store, `/api/projects/${first.id}`, "PUT", { archived: true });
  assert.equal((await send(store, "/api/projects?archived=only")).body.length, 2);
  assert.ok(!(await send(store, "/api/projects")).body.some((project) => project.id === first.id));
  await send(store, `/api/projects/${first.id}`, "PUT", { archived: false });
  await send(store, "/api/projects/order", "PUT", { projectOrder: [second.id, first.id] });
  assert.deepEqual(store.getSnapshot().projects.slice(0, 2).map((project) => project.id), [second.id, first.id]);
  assert.equal(store.getSnapshot().projects[1].archived_at, null);
});

test("session storage preserves changes on reload while separate tabs remain independent", async () => {
  const storage = makeStorage();
  const original = makeStore({ storage });
  const project = original.getSnapshot().projects[0];
  await send(original, `/api/projects/${project.id}`, "PUT", { name: "Kept across refresh" });
  const reloaded = makeStore({ storage, now: () => START + 86400000 });
  assert.equal(reloaded.getSnapshot().projects[0].name, "Kept across refresh");
  assert.equal(reloaded.getSnapshot().startedAt, original.getSnapshot().startedAt);
  const otherTab = makeStore({ storage: makeStorage() });
  assert.equal(otherTab.getSnapshot().projects[0].name, "Larkspur Booking Portal");
});

test("reset restores all records and dates using a new session anchor", async () => {
  let currentTime = START;
  const storage = makeStorage();
  const store = makeStore({ storage, now: () => currentTime });
  await send(store, `/api/projects/${store.getSnapshot().projects[0].id}`, "DELETE");
  currentTime += 86400000;
  let notifications = 0;
  const unsubscribe = store.subscribe(() => { notifications++; });
  store.reset();
  unsubscribe();
  assert.equal(notifications, 1);
  assert.equal(store.getSnapshot().projects.length, 6);
  assert.equal(store.getSnapshot().projects[0].target_date, "2026-11-18");
  assert.equal(JSON.parse(storage.getItem(DEMO_STORAGE_KEY)).projects.length, 6);
});

test("corrupt or blocked browser storage falls back to a working local workspace", async () => {
  const corrupt = makeStorage();
  corrupt.setItem(DEMO_STORAGE_KEY, "{not JSON");
  const store = makeStore({ storage: corrupt });
  assert.equal(store.getSnapshot().projects.length, 6);
  assert.equal(store.isMemoryOnly(), true);
  const blocked = makeStore({ storage: { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } } });
  const project = blocked.getSnapshot().projects[0];
  const result = await send(blocked, `/api/projects/${project.id}`, "PUT", { name: "Still editable" });
  assert.equal(result.status, 200);
  assert.equal(blocked.getSnapshot().projects[0].name, "Still editable");
});

test("unknown routes and invalid edits fail closed without invoking fetch", async () => {
  const store = makeStore();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = () => { throw new Error("The demo must never use the network"); };
  try {
    assert.equal((await send(store, "/api/auth/signout", "POST")).status, 404);
    assert.equal((await send(store, "/api/user/profile", "PUT", { name: "Leak" })).status, 404);
    assert.equal((await send(store, "/api/projects/missing", "DELETE")).status, 404);
    const project = store.getSnapshot().projects[0];
    const task = project.tasks[0];
    assert.equal((await send(store, `/api/projects/${project.id}/tasks/${task.id}`, "PATCH", { status: "Unknown" })).status, 400);
    assert.equal((await send(store, "/api/projects", "POST", { name: " " })).status, 400);
    assert.equal((await send(store, "/api/projects")).status, 200);
  } finally { globalThis.fetch = originalFetch; }
});
