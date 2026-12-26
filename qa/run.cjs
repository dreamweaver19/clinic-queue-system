const { MongoMemoryReplSet } = require("mongodb-memory-server-core");
const { randomBytes, createHash } = require("node:crypto");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { join } = require("node:path");
const mongo = require("../server/node_modules/mongoose");
const bcrypt = require("../server/node_modules/bcryptjs");
const jwt = require("../server/node_modules/jsonwebtoken");
const { now, valid } = require("../server/services/clinic");
const User = require("../server/models/User");
const Visit = require("../server/models/Appointment");
const key = randomBytes(32).toString("base64url"),
  secret = randomBytes(32).toString("hex");
const root = "http://127.0.0.1:51383",
  password = randomBytes(18).toString("hex");
const next = (n) => now(new Date(Date.now() + 86400000 * n)).date;
const today = next(0);
async function request(method, url, body = {}, session = "") {
  const headers = { "X-ClinicQ": "1", "Content-Type": "application/json" };
  if (session.startsWith("Bearer ")) headers.Authorization = session;
  else if (session) headers.Cookie = session;
  const r = await fetch(root + "/api" + url, {
    method,
    headers,
    body: method === "GET" ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(45000),
  });
  const text = await r.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return {
    code: r.status,
    data,
    cookie: r.headers.get("set-cookie")?.split(";")[0],
  };
}
async function ok(...args) {
  const r = await request(...args);
  assert.ok(r.code < 300, args[1] + " " + r.code + " " + r.data?.message);
  return r;
}
async function run() {
  const repl = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
  let child;
  try {
    const uri = repl.getUri("clinic_test");
    assert.ok(uri.startsWith("mongodb://127.0.0.1:"));
    const start = performance.now();
    child = spawn(process.execPath, ["server.js"], {
      cwd: join(__dirname, "../server"),
      env: {
        ...process.env,
        PORT: "51383",
        NODE_ENV: "test",
        SERVE_CLIENT: "true",
        JWT_SECRET: secret,
        CLINIC_OWNER_KEY_SHA256: createHash("sha256").update(key).digest("hex"),
        MONGO_URI: uri,
        REDIS_URL: "",
        RESEND_API_KEY: "",
        CLINIC_FROM: "",
      },
      stdio: ["ignore", "inherit", "inherit"],
    });
    for (let i = 0; i < 100; i++) {
      if (child.exitCode !== null) throw Error("Server stopped");
      try {
        if ((await fetch(root + "/healthz")).ok) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 150));
    }
    const cold = performance.now() - start;
    const warm = performance.now();
    await fetch(root + "/healthz");
    console.log(
      "local startup ms",
      Math.round(cold),
      "warm health ms",
      Math.round(performance.now() - warm),
    );
    await mongo.connect(uri);
    const login = async (email) =>
      (await ok("POST", "/auth/login", { email, password })).cookie;
    let owner =
      "Bearer " + (await ok("POST", "/admin/session", { key })).data.token;
    const add = async (role, name, email, capacity = 100) =>
      (
        await ok(
          "POST",
          "/admin/staff",
          { name, email, role, password, status: "active", capacity },
          owner,
        )
      ).data;
    const doc = await add("doctor", "Dr Mira Shah", "doctor@example.invalid");
    const other = await add("doctor", "Dr Jay Roy", "other@example.invalid", 1);
    const desk = await add("receptionist", "Dev Singh", "desk@example.invalid");
    let reception = await login(desk.email),
      doctor = await login(doc.email);
    assert.equal(
      (await request("POST", "/appointments/book", {}, doctor)).code,
      403,
    );
    await ok("GET", "/admin/report", {}, owner);
    if (!process.env.SKIP_UI)
      await require("./screens.cjs")({ root, password, key, doc, desk });
    owner =
      "Bearer " + (await ok("POST", "/admin/session", { key })).data.token;
    await ok(
      "PUT",
      "/admin/staff/" + desk._id,
      { name: desk.name, email: desk.email, role: desk.role, status: "active" },
      owner,
    );
    reception = await login(desk.email);
    const patients = await User.insertMany(
      Array.from({ length: 50 }, (_, i) => ({
        name: "Synthetic " + i,
        email: "demo" + i + "@example.invalid",
        password: "unusable-hash",
      })),
    );
    const sessions = patients.map(
      (p) =>
        "clinic_session=" +
        jwt.sign({ id: p.id, role: "patient", version: 0 }, secret, {
          expiresIn: "10m",
        }),
    );
    const book = (i, date, provider = doc._id) =>
      request(
        "POST",
        "/appointments/book",
        { date, doctor: provider },
        sessions[i],
      );
    assert.ok(valid("2028-02-29") && !valid("2027-02-29"));
    assert.equal((await book(0, next(-1))).code, 400);
    const date = next(1),
      times = [];
    const burstStart = performance.now();
    const results = await Promise.all(
      sessions.map(async (_, i) => {
        const t = performance.now();
        const r = await book(i, date);
        times.push(performance.now() - t);
        return r;
      }),
    );
    console.log(
      "50 concurrent results",
      results.reduce((v, r) => ({ ...v, [r.code]: (v[r.code] || 0) + 1 }), {}),
      "p95 ms",
      Math.round(times.sort((a, b) => a - b)[47]),
    );
    const elapsed = performance.now() - burstStart;
    console.log(
      "Booking benchmark",
      JSON.stringify({
        requests: times.length,
        p50: Math.round(times[24]),
        p95: Math.round(times[47]),
        max: Math.round(times[49]),
        elapsedMs: Math.round(elapsed),
        perSecond: +((times.length * 1000) / elapsed).toFixed(1),
      }),
    );
    assert.ok(results.every((r) => r.code === 201));
    assert.equal(
      new Set(results.map((r) => r.data.appointment.queueNumber)).size,
      50,
    );
    const race = await Promise.all([
      book(0, next(2), other._id),
      book(1, next(2), other._id),
    ]);
    assert.deepEqual(race.map((r) => r.code).sort(), [201, 409]);
    const dup = await Promise.all([book(0, next(3)), book(0, next(3))]);
    assert.deepEqual(dup.map((r) => r.code).sort(), [201, 409]);
    const a = (await book(0, today)).data.appointment;
    const b = (await book(1, today)).data.appointment;
    const issue = "/appointments/pass/" + a._id;
    assert.equal((await request("POST", issue, {}, sessions[1])).code, 409);
    const first = (await ok("POST", issue, {}, sessions[0])).data;
    const pass = (await ok("POST", issue, {}, sessions[0])).data;
    const redeem = (code, session = reception) =>
      request("POST", "/appointments/check-in", { code }, session);
    assert.equal((await redeem(first.code)).code, 409);
    assert.equal((await redeem(pass.code, sessions[0])).code, 403);
    const checkins = await Promise.all([redeem(pass.code), redeem(pass.code)]);
    assert.deepEqual(checkins.map((r) => r.code).sort(), [200, 409]);
    const mine = (
      await ok("GET", "/appointments/my", {}, sessions[0])
    ).data.find((v) => v._id === a._id);
    assert.ok(mine.checkedInAt && mine.estimate.minutes >= 0 && !mine.passHash);
    console.log("PASS one-time check-in and wait estimate");
    await ok("PUT", "/receptionist/emergency/" + b._id, {}, reception);
    assert.equal(
      (await ok("GET", "/appointments/my", {}, sessions[0])).data.find(
        (v) => v._id === a._id,
      ).ahead,
      1,
    );
    await ok("DELETE", "/appointments/cancel/" + b._id, {}, sessions[1]);
    assert.equal(
      (await ok("GET", "/appointments/my", {}, sessions[0])).data.find(
        (v) => v._id === a._id,
      ).ahead,
      0,
    );
    const charge = (feesAmount) =>
      request(
        "PUT",
        "/receptionist/collect/" + a._id,
        { feesAmount },
        reception,
      );
    assert.equal((await charge(0.123)).code, 400);
    assert.deepEqual(
      (await Promise.all([charge(125.5), charge(125.5)]))
        .map((r) => r.code)
        .sort(),
      [200, 409],
    );
    assert.equal(
      (
        await request(
          "DELETE",
          "/appointments/cancel/" + a._id,
          {},
          sessions[0],
        )
      ).code,
      409,
    );
    assert.equal(
      (await request("GET", "/appointments/receipt/" + a._id, {}, sessions[1]))
        .code,
      404,
    );
    assert.match(
      (await ok("GET", "/appointments/receipt/" + a._id, {}, sessions[0])).data,
      /125.50/,
    );
    const board = (await ok("GET", "/appointments/queue/public/" + today)).data;
    assert.ok(
      board.length &&
        board.every(
          (r) => Object.keys(r).sort().join() === "queueNumber,status",
        ),
    );
    await ok(
      "POST",
      "/appointments/walk-in",
      { doctor: doc._id, name: "Test visitor" },
      reception,
    );
    assert.equal(
      (await ok("GET", "/doctor/queue/" + today, {}, await login(other.email)))
        .data.length,
      0,
    );
    const legacy = await Visit.create({
      date: today,
      patient: patients[9]._id,
      queueNumber: 900,
    });
    await ok(
      "PUT",
      "/appointments/assign/" + legacy.id,
      { doctor: doc._id },
      reception,
    );
    assert.equal(String((await Visit.findById(legacy.id)).doctor), doc._id);
    const record = await Visit.findById(a._id);
    record.notify = true;
    process.env.RESEND_API_KEY = "fake";
    process.env.CLINIC_FROM = "demo@example.invalid";
    for (const kind of ["confirmation", "reminder"])
      await require("../server/services/mail").deliver(
        record,
        kind,
        async (url, o) => {
          assert.ok(JSON.parse(o.body).subject.includes(kind));
          return { ok: true };
        },
      );
    assert.ok((await Visit.findById(a._id)).reminderSent);
    const makeDemo = async (role, email) =>
      (
        await ok(
          "POST",
          role === "patient" ? "/admin/demo-patient" : "/admin/staff",
          {
            name: "Practice " + role,
            email,
            password,
            role,
            status: "active",
            demo: true,
          },
          owner,
        )
      ).data;
    const sample = await makeDemo("doctor", "doctor@clinicq.example");
    await makeDemo("receptionist", "reception@clinicq.example");
    await makeDemo("patient", "patient@clinicq.example");
    assert.equal(
      (await request("POST", "/auth/demo", { role: "owner" })).code,
      400,
    );
    await User.updateOne({ _id: sample._id }, { staffStatus: "disabled" });
    assert.equal(
      (await request("POST", "/auth/demo", { role: "doctor" })).code,
      403,
    );
    await User.updateOne({ _id: sample._id }, { staffStatus: "active" });
    if (!process.env.SKIP_UI) await require("./screens.cjs").demo(root);
    const demoDesk = await login("reception@clinicq.example"),
      demoPatient = await login("patient@clinicq.example"),
      demoDoctor = await login("doctor@clinicq.example");
    const providers = async (cookie) =>
      (await ok("GET", "/appointments/options", {}, cookie)).data.doctors.map(
        (d) => d.id,
      );
    const baseline =
      (await ok("GET", "/admin/report", {}, owner)).data.clinic.days.at(-1)
        .votes || 0;
    const rating = { rating: 4, topic: "Queue" };
    assert.equal(
      (await request("POST", "/users/feedback", rating, demoPatient)).code,
      204,
    );
    assert.equal(
      (await request("POST", "/users/feedback", rating, demoPatient)).code,
      409,
    );
    const report = (await ok("GET", "/admin/report", {}, owner)).data;
    assert.equal(report.demo.days.at(-1).votes, 1);
    assert.equal(report.demo.topics[0].average, 4);
    assert.equal(report.clinic.days.at(-1).votes || 0, baseline);
    console.log("PASS separate clinic and demo feedback");
    assert.deepEqual(await providers(demoPatient), [sample._id]);
    assert.ok(!(await providers(reception)).includes(sample._id));
    assert.equal(
      (
        await request(
          "POST",
          "/appointments/book",
          { date: today, doctor: doc._id },
          demoPatient,
        )
      ).code,
      409,
    );
    const practice = (
      await ok(
        "POST",
        "/appointments/book",
        { date: today, doctor: sample._id },
        demoPatient,
      )
    ).data.appointment;
    assert.equal(
      (await request("GET", "/appointments/receipt/" + a._id, {}, demoDesk))
        .code,
      404,
    );
    assert.equal(
      (
        await request(
          "PUT",
          "/receptionist/emergency/" + legacy.id,
          {},
          demoDesk,
        )
      ).code,
      409,
    );
    assert.equal(
      (
        await request(
          "PUT",
          "/receptionist/emergency/" + practice._id,
          {},
          reception,
        )
      ).code,
      409,
    );
    assert.equal(
      (await ok("GET", "/receptionist/queue/" + today, {}, demoDesk)).data
        .length,
      1,
    );
    assert.equal(
      (await ok("GET", "/appointments/queue/demo/" + today, {}, demoDesk)).data
        .length,
      1,
    );
    await ok(
      "PUT",
      "/receptionist/collect/" + practice._id,
      { feesAmount: 400 },
      demoDesk,
    );
    await ok("PUT", "/doctor/start/" + practice._id, {}, demoDoctor);
    await ok("PUT", "/doctor/complete/" + practice._id, {}, demoDoctor);
    console.log(
      "PASS isolated demo roles, payments, doctor workflow and cross-queue denials",
    );
    const { clearOldDemoVisits } = require("../server/services/demoCleanup");
    require("../server/controllers/appointmentController");
    const DemoVisit = mongo.model("DemoVisit");
    const DemoCounter = mongo.model("DemoCounter");
    const before = await Visit.countDocuments();
    const accounts = await User.countDocuments();
    const midnight = new Date(today + "T00:00:00+05:30");
    const old = await DemoVisit.collection.insertOne({
      createdAt: new Date(midnight.getTime() - 1),
      date: next(5),
      queueNumber: 999,
    });
    await DemoCounter.create({ _id: next(-1), value: 8 });
    assert.equal(await clearOldDemoVisits(midnight), 1);
    assert.equal(await clearOldDemoVisits(midnight), 0);
    assert.equal(await DemoVisit.exists({ _id: old.insertedId }), null);
    assert.ok(await DemoVisit.exists({ _id: practice._id }));
    assert.equal(await DemoCounter.findById(next(-1)), null);
    assert.ok(await DemoCounter.findById(today));
    assert.equal(await Visit.countDocuments(), before);
    assert.equal(await User.countDocuments(), accounts);
    console.log("PASS daily demo cleanup preserves clinic visits and accounts");
    const pending = (await ok("POST", "/admin/mfa", {}, owner)).data.pending;
    const otp = new (require("../server/node_modules/otpauth").TOTP)({
      secret: pending,
    });
    await ok("POST", "/admin/mfa", { code: otp.generate() }, owner);
    assert.equal((await request("POST", "/admin/session", { key })).code, 401);
    console.log(
      "PASS capacity, duplicates, isolation, priority, cancellation, payments, receipts, walk-ins, privacy, email mock, MFA",
    );
  } finally {
    if (child && child.exitCode === null) {
      child.kill();
      await once(child, "exit");
    }
    await mongo.disconnect();
    await repl.stop();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
