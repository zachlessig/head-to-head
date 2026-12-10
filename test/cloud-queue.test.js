// Upload queue (js/cloud.js) against a fake server. Review 2026-12-09: edits made during an
// upload were dropped, offline sign-out wiped unsent jobs, and the first fix could lock people out.
const fs = require("fs"), vm = require("vm");
const src = fs.readFileSync(require("path").join(__dirname, "../js/cloud.js"), "utf8");
const store = {};
let upsertMode = "ok", upsertCalls = [], onUpsert = null, members = [{ role: "owner", company: { id: "c1", name: "Co" } }];
const q = (result) => { const o = { select: () => o, eq: () => o, order: () => o, limit: () => o, gte: () => o, delete: () => o, then: (r, j) => Promise.resolve(result()).then(r, j) }; return o; };
const sb = {
  auth: { getSession: async () => ({ data: { session: { user: { id: "u1", email: "a@b.co" }, access_token: "t" } } }), onAuthStateChange: () => {}, signOut: async () => {} },
  from: (t) => t === "jobs" ? { upsert: async (rows) => { upsertCalls.push(rows.map((r) => r.id)); if (onUpsert) onUpsert(); return upsertMode === "ok" ? { error: null } : { error: { message: "offline" } }; } } : q(() => ({ data: members, error: null })),
  rpc: async () => ({ data: null, error: null }),
};
const win = { H2H_CLOUD: { url: "x", anonKey: "y" }, supabase: { createClient: () => sb }, location: { origin: "o", pathname: "/" } };
const ctx = { window: win, localStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => (store[k] = v), removeItem: (k) => delete store[k] }, console: { warn() {}, log: console.log }, setTimeout: () => 0, clearTimeout() {}, location: win.location, fetch: async () => ({}) };
vm.createContext(ctx); vm.runInContext(src, ctx);
const C = win.H2HCloud;
let jobs = [{ id: "job1aaaa" }, { id: "job2bbbb" }];
C.setLocalJobs(() => jobs);
let fails = 0; const eq = (a, b, m) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fails++; console.log(ok ? "ok  " : "FAIL", m, ok ? "" : JSON.stringify(a)); };
(async () => {
  await C.start();
  // 1 offline: pushNow false, signOut refuses with unsent, force works
  C.queueJob("job1aaaa"); upsertMode = "fail";
  eq(await C.pushNow(), false, "offline push reports not sent");
  let e = null; try { await C.signOut(); } catch (x) { e = x; }
  eq(!!(e && e.unsent), true, "sign out refuses while a job is unsent");
  eq(e && e.message, "1 job hasn't uploaded yet.", "message counts the job");
  // 2 edit during upload stays queued
  upsertMode = "ok"; onUpsert = () => { onUpsert = null; C.queueJob("job1aaaa"); };
  eq(await C.pushNow(), false, "edit during upload keeps the job queued");
  eq(await C.pushNow(), true, "next push sends it");
  // 3 orphan: queued job deleted elsewhere doesn't block
  C.queueJob("job2bbbb"); jobs = [{ id: "job1aaaa" }];
  eq(await C.pushNow(), true, "a queued job missing from this phone doesn't block");
  // 4 force sign out while offline
  C.queueJob("job1aaaa"); upsertMode = "fail";
  e = null; try { await C.signOut(false, true); } catch (x) { e = x; }
  eq(e, null, "sign out anyway works offline");
  if (fails) process.exit(1);
  console.log("all passed");
})();
