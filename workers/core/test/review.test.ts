// Admin review: every public change waits, old and new are kept, documents go one by one or together.
import { beforeAll, expect, it } from "vitest";
import { call } from "../app.ts";
// @ts-expect-error plain module
import { openCore } from "./load.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
let core: any, admin: string, verified: any, fresh: any;
const as = (uid: string | null, fn: string, args = {}) => core.tx(uid, (c: any) => call(c, fn, args));
beforeAll(() => {
  core = openCore();
  const one = (q: string, ...p: any[]) => core.raw.prepare(q).get(...p);
  admin = one("SELECT user_id FROM user_roles WHERE role = 'super_admin'").user_id;
  const pick = (s: string) => one(`SELECT t.* FROM teacher_profiles t JOIN user_profiles u ON u.user_id = t.user_id AND u.user_status = 'active' WHERE ${s} AND NOT EXISTS (SELECT 1 FROM profile_change_requests r WHERE r.user_id = t.user_id AND r.status = 'pending') AND t.full_name IS NOT NULL AND t.user_id <> ? LIMIT 1`, admin);
  verified = pick("t.verification_status = 'verified'");
  fresh = pick("t.verification_status = 'pending'");
});
const row = (id: string) => core.raw.prepare("SELECT * FROM teacher_profiles WHERE user_id = ?").get(id);

it("a verified teacher's bio and rate wait; the public profile keeps the old ones", () => {
  const r = as(verified.user_id, "update_my_teacher_profile", { _p: { bio_summary: "QA new bio", monthly_rate_inperson: 7777 } });
  expect(r.pending).toEqual({ bio_summary: "QA new bio", monthly_rate_inperson: 7777 });
  expect(row(verified.user_id).bio_summary).toBe(verified.bio_summary);
  const c = as(admin, "admin_teacher_file", { _tsc_id: verified.tsc_id }).change;
  expect(c.current.bio_summary).toBe(verified.bio_summary);
  as(admin, "admin_review_change_request", { _id: c.id, _approve: true, _keys: ["monthly_rate_inperson"], _note: null });
  expect(row(verified.user_id).monthly_rate_inperson).toBe(7777);
  expect(row(verified.user_id).bio_summary).toBe(verified.bio_summary);
  const h = as(admin, "admin_teacher_file", { _tsc_id: verified.tsc_id }).history[0];
  expect(h.changes.monthly_rate_inperson).toEqual({ from: verified.monthly_rate_inperson, to: 7777 });
});
it("typing the old value back withdraws the change", () => {
  as(verified.user_id, "update_my_teacher_profile", { _p: { department: "QA Dept" } });
  expect(as(verified.user_id, "update_my_teacher_profile", { _p: { department: verified.department } }).pending).toEqual({});
  expect(as(admin, "admin_teacher_file", { _tsc_id: verified.tsc_id }).change).toBeFalsy();
});
it("approving with nothing ticked is refused", () => {
  as(verified.user_id, "update_my_teacher_profile", { _p: { department: "QA Dept" } });
  const c = as(admin, "admin_teacher_file", { _tsc_id: verified.tsc_id }).change;
  expect(() => as(admin, "admin_review_change_request", { _id: c.id, _approve: true, _keys: [], _note: null })).toThrow();
});
it("before verification changes save at once, and only admins and the teacher see the profile", () => {
  expect(as(fresh.user_id, "update_my_teacher_profile", { _p: { bio_summary: "QA fresh" } }).pending).toEqual({});
  expect(row(fresh.user_id).bio_summary).toBe("QA fresh");
  const see = (u: string | null) => as(u, "get_public_teacher", { _tsc_id: fresh.tsc_id });
  expect(see(null)).toBeNull();
  expect(see(verified.user_id)).toBeNull();
  expect(see(admin).preview).toBe("pending");
  expect(see(fresh.user_id).tsc_id).toBe(fresh.tsc_id);
});
it("documents are approved together and only then make the teacher Verified", () => {
  const add = (k: string) => core.raw.prepare("INSERT INTO verification_documents (id, user_id, doc_type, file_key, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)").run(`qa-${k}`, fresh.user_id, k, `documents/qa/${k}.jpg`, new Date().toISOString());
  add("nid"); add("university_id");
  expect(() => as(admin, "admin_review_documents", { _keys: ["qa-nid"], _approve: false, _note: null })).toThrow();
  as(admin, "admin_review_documents", { _keys: ["qa-nid"], _approve: false, _note: "blurred" });
  expect(row(fresh.user_id).verification_status).not.toBe("verified");
  expect(as(admin, "admin_review_documents", { _keys: ["qa-university_id"], _approve: true, _verify: true })).toEqual({ documents: 1, verified: 1 });
  expect(row(fresh.user_id).verification_status).toBe("verified");
});
it("nobody but an admin reads or decides", () => {
  for (const f of ["admin_teacher_board", "admin_documents"]) expect(as(verified.user_id, f)).toBeNull();
  expect(as(verified.user_id, "admin_teacher_file", { _tsc_id: fresh.tsc_id })).toBeNull();
  expect(() => as(verified.user_id, "admin_review_documents", { _keys: ["qa-nid"], _approve: true })).toThrow();
  expect(() => as(verified.user_id, "admin_nudge_teacher", { _keys: [fresh.user_id] })).toThrow();
});
