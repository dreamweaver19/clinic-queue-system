// This test uses only the disposable Redis service on the CI runner.
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { setTimeout: wait } = require("node:timers/promises");
const { createClient } = require("../server/node_modules/redis");

process.env.REDIS_URL = "redis://127.0.0.1:6379";
const { connectCache, durationStats } = require("../server/services/cache");
const { bus } = require("../server/services/clinic");

async function run() {
  const peer = createClient({ url: process.env.REDIS_URL });
  await peer.connect();
  connectCache();
  const key = "clinicq:duration:fixture";
  const channel = "clinicq:v1:refresh";
  const sample = { minutes: 12, samples: 4 };
  for (let i = 0; i < 60; i++) {
    if ((await peer.publish(channel, "peer")) > 0) break;
    await wait(100);
  }
  const refresh = once(bus, "change", { signal: AbortSignal.timeout(3000) });
  await peer.publish(channel, "peer");
  assert.deepEqual(await refresh, ["remote"]);
  await durationStats(key, async () => sample);
  for (let i = 0; i < 20 && !(await peer.exists(key)); i++) await wait(50);
  assert.ok((await peer.ttl(key)) > 0);
  assert.deepEqual(await durationStats(key, () => assert.fail("cache miss")), sample);
  console.log("PASS cross-instance refresh and expiring duration cache");
}
run().then(() => process.exit(0), error => {
  console.error(error);
  process.exit(1);
});
