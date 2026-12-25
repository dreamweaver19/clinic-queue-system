const test = require("node:test");
const assert = require("node:assert/strict");
const User = require("../models/User");
const { register } = require("../controllers/authController");

async function submit(t, extra) {
  const lookup = t.mock.method(User, "findOne", async () => null);
  const create = t.mock.method(User, "create", async () => ({}));
  const res = {
    status(code) { this.code = code; return this; },
    json(data) { this.data = data; }
  };
  await register({ body: {
    name: "Test Patient", email: "patient@example.invalid", password: "test-only", ...extra
  } }, res);
  return { res, lookup, create };
}

test("public registration rejects staff and invalid roles before database access", async t => {
  for (const role of ["doctor", "receptionist", "admin", ["patient"], null]) {
    const { res, lookup, create } = await submit(t, { role });
    assert.equal(res.code, 403);
    assert.equal(lookup.mock.callCount(), 0);
    assert.equal(create.mock.callCount(), 0);
    t.mock.restoreAll();
  }
});

for (const extra of [{}, { role: "patient" }]) {
  test("public signup creates a patient with " + JSON.stringify(extra), async t => {
    const { res, create } = await submit(t, extra);
    assert.equal(res.code, 201);
    assert.equal(create.mock.callCount(), 1);
    assert.equal(create.mock.calls[0].arguments[0].role, "patient");
  });
}
