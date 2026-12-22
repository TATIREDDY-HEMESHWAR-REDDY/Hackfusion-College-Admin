const request = require("supertest");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { MongoMemoryReplSet } = require("mongodb-memory-server");
const app = require("../app");
const User = require("../models/User");
const Election = require("../models/Election");

let mongo;
beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  await Promise.all([User.init(), Election.init()]);
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Election.deleteMany({})]);
});

async function makeUser(role, email = `${role.toLowerCase()}@college.edu`) {
  await User.create({ name: role, email, role, password: await bcrypt.hash("password123", 4) });
  const res = await request(app).post("/api/auth/login").send({ email, password: "password123" });
  return res.body.token;
}
const auth = (t) => ({ Authorization: `Bearer ${t}` });

async function openElection(adminToken) {
  const res = await request(app).post("/api/elections").set(auth(adminToken)).send({
    title: "Student Council",
    startDate: new Date(Date.now() - 3600e3),
    endDate: new Date(Date.now() + 3600e3),
    candidates: [{ name: "Asha", bio: "CSE", votes: 500 }, { name: "Ravi", bio: "ECE" }],
  });
  return res.body.election;
}

describe("auth", () => {
  test("register creates a Student even if another role is sent", async () => {
    const res = await request(app).post("/api/auth/register")
      .send({ name: "S", email: "s@college.edu", password: "password123", role: "SuperAdmin" });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("Student");
  });

  test("login rejects a wrong password and never returns the hash", async () => {
    await makeUser("Student");
    const bad = await request(app).post("/api/auth/login").send({ email: "student@college.edu", password: "nope" });
    expect(bad.status).toBe(401);
    const ok = await request(app).post("/api/auth/login").send({ email: "student@college.edu", password: "password123" });
    expect(ok.body.token).toBeTruthy();
    const me = await request(app).get("/api/auth/me").set(auth(ok.body.token));
    expect(me.body.password).toBeUndefined();
  });

  test("routes require a valid token", async () => {
    expect((await request(app).get("/api/elections")).status).toBe(401);
    expect((await request(app).get("/api/elections").set(auth("garbage"))).status).toBe(401);
  });
});

describe("roles", () => {
  test("Admin can create Faculty but not Admin; Student cannot list users", async () => {
    const admin = await makeUser("Admin");
    const ok = await request(app).post("/api/users").set(auth(admin))
      .send({ name: "F", email: "f@college.edu", password: "password123", role: "Faculty" });
    expect(ok.status).toBe(201);
    const denied = await request(app).post("/api/users").set(auth(admin))
      .send({ name: "A2", email: "a2@college.edu", password: "password123", role: "Admin" });
    expect(denied.status).toBe(403);
    const student = await makeUser("Student");
    expect((await request(app).get("/api/users").set(auth(student))).status).toBe(403);
  });

  test("SuperAdmin can create Admin; user list has no passwords", async () => {
    const sa = await makeUser("SuperAdmin");
    const res = await request(app).post("/api/users").set(auth(sa))
      .send({ name: "A", email: "a@college.edu", password: "password123", role: "Admin" });
    expect(res.status).toBe(201);
    const list = await request(app).get("/api/users").set(auth(sa));
    expect(list.body.every((u) => u.password === undefined)).toBe(true);
  });

  test("only admins create elections", async () => {
    const faculty = await makeUser("Faculty");
    const res = await request(app).post("/api/elections").set(auth(faculty)).send({ title: "x" });
    expect(res.status).toBe(403);
  });
});

describe("elections", () => {
  test("rejects bad dates and starts every candidate at 0 votes", async () => {
    const admin = await makeUser("Admin");
    const bad = await request(app).post("/api/elections").set(auth(admin))
      .send({ title: "x", startDate: "2026-02-02", endDate: "2026-01-01", candidates: [{ name: "a" }, { name: "b" }] });
    expect(bad.status).toBe(400);
    const e = await openElection(admin);
    expect(e.candidates.map((c) => c.votes)).toEqual([0, 0]);
  });

  test("a student votes once; the voter comes from the token", async () => {
    const admin = await makeUser("Admin");
    const e = await openElection(admin);
    const student = await makeUser("Student");
    const cid = e.candidates[0]._id;

    const first = await request(app).post(`/api/elections/${e._id}/vote`).set(auth(student)).send({ candidateId: cid });
    expect(first.status).toBe(200);
    const again = await request(app).post(`/api/elections/${e._id}/vote`).set(auth(student))
      .send({ candidateId: cid, studentId: "someone-else", email: "other@college.edu" });
    expect(again.status).toBe(400);
    expect(again.body.message).toMatch(/already voted/);

    const detail = await request(app).get(`/api/elections/${e._id}`).set(auth(student));
    expect(detail.body.hasVoted).toBe(true);
    expect(detail.body.candidates[0].votes).toBe(1);
    expect(detail.body.voters).toBeUndefined();
  });

  test("concurrent double vote counts once", async () => {
    const admin = await makeUser("Admin");
    const e = await openElection(admin);
    const student = await makeUser("Student");
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app).post(`/api/elections/${e._id}/vote`).set(auth(student)).send({ candidateName: "Ravi" }))
    );
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    const doc = await Election.findById(e._id).lean();
    expect(doc.candidates.find((c) => c.name === "Ravi").votes).toBe(1);
    expect(doc.voters).toHaveLength(1);
  });

  test("the same student can vote in two different elections", async () => {
    const admin = await makeUser("Admin");
    const e1 = await openElection(admin);
    const e2 = await openElection(admin);
    const student = await makeUser("Student");
    for (const e of [e1, e2]) {
      const r = await request(app).post(`/api/elections/${e._id}/vote`).set(auth(student)).send({ candidateName: "Asha" });
      expect(r.status).toBe(200);
    }
  });

  test("non-students, closed elections and unknown candidates are refused", async () => {
    const admin = await makeUser("Admin");
    const e = await openElection(admin);
    expect((await request(app).post(`/api/elections/${e._id}/vote`).set(auth(admin)).send({ candidateName: "Asha" })).status).toBe(403);

    const student = await makeUser("Student");
    const unknown = await request(app).post(`/api/elections/${e._id}/vote`).set(auth(student)).send({ candidateName: "Nobody" });
    expect(unknown.status).toBe(404);

    await request(app).patch(`/api/elections/${e._id}/close`).set(auth(admin));
    const closed = await request(app).post(`/api/elections/${e._id}/vote`).set(auth(student)).send({ candidateName: "Asha" });
    expect(closed.status).toBe(400);
    expect(closed.body.message).toMatch(/not open/);
  });

  test("list excludes voters and supports active filter", async () => {
    const admin = await makeUser("Admin");
    await openElection(admin);
    const res = await request(app).get("/api/elections?active=true").set(auth(admin));
    expect(res.body).toHaveLength(1);
    expect(res.body[0].voters).toBeUndefined();
  });

  test("indexes exist for the hot queries", async () => {
    const idx = await Election.collection.indexes();
    expect(idx.some((i) => i.key.isActive === 1 && i.key.endDate === 1)).toBe(true);
    const uidx = await User.collection.indexes();
    expect(uidx.some((i) => i.key.email === 1 && i.unique)).toBe(true);
  });
});
