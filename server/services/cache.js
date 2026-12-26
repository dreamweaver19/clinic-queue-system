const { createClient } = require("redis");
const { randomUUID } = require("node:crypto");
const { bus } = require("./clinic");
const origin = randomUUID();
const channel = "clinicq:v1:refresh";
let client, subscriber;

function connectCache() {
  if (!process.env.REDIS_URL) return;
  client = createClient({
    url: process.env.REDIS_URL,
    disableOfflineQueue: true,
    socket: { connectTimeout: 2500 },
  });
  subscriber = client.duplicate();
  for (const connection of [client, subscriber]) {
    connection.on("error", () => console.warn("Cache unavailable"));
  }
  client.connect().catch(() => console.warn("Cache offline"));
  subscriber
    .connect()
    .then(() =>
      subscriber.subscribe(channel, (source) => {
        if (source !== origin) bus.emit("change", "remote");
      }),
    )
    .then(() => console.log("Queue refresh channel connected"))
    .catch(() => console.warn("Using local refresh only"));
  bus.on("change", (source) => {
    if (source !== "remote" && client.isReady)
      client.publish(channel, origin).catch(() => {});
  });
}

async function durationStats(key, load) {
  if (!client?.isReady) return load();
  try {
    const raw = await Promise.race([
      client.get(key),
      new Promise((resolve) => setTimeout(resolve, 150, null)),
    ]);
    if (raw) {
      const value = JSON.parse(raw);
      if (
        Number.isInteger(value.minutes) &&
        value.minutes >= 1 &&
        value.minutes <= 180 &&
        Number.isInteger(value.samples) &&
        value.samples >= 0
      )
        return value;
    }
  } catch {
    /* MongoDB remains available during a cache restart. */
  }
  const value = await load();
  client.set(key, JSON.stringify(value), { EX: 60 }).catch(() => {});
  return value;
}
module.exports = { connectCache, durationStats };
