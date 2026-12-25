const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { randomBytes, createHash } = require("node:crypto");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const protect = require("../middleware/authMiddleware");
const admin = require("../routes/adminRoutes");

async function fixture(t) {
  const key = randomBytes(32).toString("base64url");
  process.env.CLINIC_OWNER_KEY_SHA256 = createHash("sha256")
    .update(key)
    .digest("hex");
  process.env.JWT_SECRET = randomBytes(32).toString("hex");
  const { Owner } = require("../services/owner");
  let state;
  t.mock.method(Owner, "findById", async () => state);
  t.mock.method(Owner, "updateOne", async (filter, update) => {
    state = update.$set;
    return { matchedCount: 1 };
  });
  t.mock.method(
    Owner,
    "exists",
    async (filter) => !!state && state.digest === filter.digest,
  );
  const app = express();
  app.use(express.json());
  app.use("/admin", admin);
  app.get("/profile", protect, (req, res) => res.sendStatus(200));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const call = (method, path, token, body) =>
    fetch("http://127.0.0.1:" + server.address().port + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
        Cookie: "clinic_session=" + token,
      },
      body: JSON.stringify(body),
    });
  const login = async () =>
    (await (await call("POST", "/admin/session", "", { key })).json()).token;
  return { call, login };
}

test("owner access rejects ordinary accounts, wrong keys and signed-out sessions", async (t) => {
  const { call, login } = await fixture(t);
  for (const role of ["patient", "doctor", "receptionist", "admin"]) {
    const token = jwt.sign({ role }, process.env.JWT_SECRET);
    assert.equal((await call("GET", "/admin/staff", token)).status, 401);
    assert.equal((await call("POST", "/admin/staff", token, {})).status, 401);
  }
  assert.equal(
    (await call("POST", "/admin/session", "", { key: "x".repeat(43) })).status,
    401,
  );
  const token = await login();
  assert.equal((await call("DELETE", "/admin/session", token)).status, 204);
  assert.equal((await call("GET", "/admin/staff", token)).status, 401);
});

test("only staff can be created or edited and password hashes never leave the server", async (t) => {
  const { call, login } = await fixture(t);
  const token = await login();
  let saved;
  t.mock.method(User.prototype, "save", async function () {
    await this.validate();
    saved = this;
  });
  const body = {
    role: "doctor",
    email: "test@example.invalid",
    name: "Demo staff",
    password: "local-test-only",
    status: "active",
  };
  for (const role of ["patient", "admin"]) {
    assert.equal(
      (await call("POST", "/admin/staff", token, { ...body, role })).status,
      400,
    );
  }
  const res = await call("POST", "/admin/staff", token, body);
  assert.equal(res.status, 201);
  assert.equal("password" in (await res.json()), false);
  assert.ok(await bcrypt.compare(body.password, saved.password));
  const id = saved.id;
  t.mock.method(User, "findOne", async (filter) => {
    assert.deepEqual(filter.role.$in, ["doctor", "receptionist"]);
    return filter._id === id ? saved : null;
  });
  assert.equal(
    (await call("PUT", "/admin/staff/" + "a".repeat(24), token, body)).status,
    404,
  );
  const staffToken = jwt.sign(
    { id, role: "doctor", version: saved.sessionVersion },
    process.env.JWT_SECRET,
  );
  t.mock.method(User, "findById", async () => saved);
  assert.equal((await call("GET", "/profile", staffToken)).status, 200);
  const update = {
    ...body,
    role: "receptionist",
    status: "disabled",
    password: "",
  };
  assert.equal(
    (await call("PUT", "/admin/staff/" + id, token, update)).status,
    200,
  );
  assert.equal(saved.sessionVersion, 2);
  assert.equal(saved.staffStatus, "disabled");
  assert.equal((await call("GET", "/profile", staffToken)).status, 401);
  saved.staffStatus = undefined;
  assert.equal(
    (await call("PUT", "/admin/staff/" + id, token, update)).status,
    400,
  );
});
