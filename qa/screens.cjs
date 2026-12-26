const { chromium } = require("playwright");
const assert = require("node:assert/strict");
module.exports = async ({ root, key, password, doc, desk }) => {
  const browser = await chromium.launch(
    process.platform === "win32" ? { channel: "chrome" } : {},
  );
  let n = 0;
  async function page(url) {
    const p = await browser.newPage({
      viewport: { width: 1360, height: 850 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => console.log(e.message));
    await p.goto(root + url);
    return p;
  }
  const button = (p, name) =>
    p.getByRole("button", { name, exact: true }).click();
  async function capture(p) {
    await p.screenshot({
      path: "qa/artifacts/" + String(++n).padStart(2, "0") + ".png",
      animations: "disabled",
      style: ".toast-container {visibility:hidden}",
    });
    console.log("frame", n);
  }
  async function signin(p, email) {
    await p.locator("#email").fill(email);
    await p.locator("#password").fill(password);
    await button(p, "Sign In");
  }
  try {
    const patient = await page("/register");
    await patient.locator("#text").fill("Asha Das");
    await patient.locator("#email").fill("asha@example.invalid");
    await patient.locator("#password").fill(password);
    await button(patient, "Create Account");
    await patient.waitForURL(root + "/");
    await signin(patient, "asha@example.invalid");
    await button(patient, "Book Appointment");
    await patient.locator("select").selectOption(doc._id);
    await capture(patient);
    await button(patient, "Confirm booking");
    await patient.getByText("#1", { exact: true }).waitFor();
    await capture(patient);
    await button(patient, "Check-in QR");
    const code = (
      await patient.locator(".pass-box strong").innerText()
    ).replaceAll(" ", "");
    await patient.screenshot({
      path: "qa/artifacts/pass.png",
      style: ".toast-container{visibility:hidden}",
      animations: "disabled",
    });
    const qr = (await patient.locator(".pass-box svg").screenshot()).toString(
      "base64",
    );
    await button(patient.getByRole("dialog"), "Close");
    const rec = await page("/");
    await signin(rec, desk.email);
    await button(rec, "Check in patient");
    // Feed the patient's actual QR pixels into a synthetic camera.
    await rec.evaluate((data) => {
      navigator.mediaDevices.getUserMedia = async () => {
        const image = new Image();
        image.src = "data:image/png;base64," + data;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 416;
        const ctx = canvas.getContext("2d");
        const stream = canvas.captureStream(10);
        const paint = () => {
          ctx.drawImage(image, 0, 0, 416, 416);
          if (stream.active) requestAnimationFrame(paint);
        };
        paint();
        return stream;
      };
    }, qr);
    await button(rec, "Scan with camera");
    await rec.waitForFunction(
      (expected) =>
        document.querySelector(".pass-box input")?.value === expected,
      code,
      { timeout: 10000 },
    );
    console.log("PASS camera decoder reads generated QR");
    await button(rec, "Confirm check-in");
    await patient.getByText("Checked in", { exact: true }).waitFor();
    await button(rec, "Register walk-in");
    await rec.locator("[name=name]").fill("Ravi Sen");
    await rec.locator("select").selectOption(doc._id);
    await capture(rec);
    await button(rec, "Confirm booking");
    const row = rec
      .locator(".appointment-card")
      .filter({ hasText: "Ravi Sen" });
    await button(row, "Emergency");
    await row.locator(".emergency-badge").waitFor();
    await capture(rec);
    await button(row, "Collect Fee");
    await rec.getByLabel("Fee amount", { exact: true }).fill("450");
    await capture(rec);
    await button(rec, "Collect ₹450");
    await row.getByText("Receipt ↓").waitFor();
    await capture(rec);
    const dr = await page("/");
    await signin(dr, doc.email);
    await button(dr, "Start");
    await capture(dr);
    await button(dr, "Start Now");
    await dr.locator(".now-serving").waitFor();
    await capture(dr);
    const board = await page("/display");
    await board.getByText("#2", { exact: true }).waitFor();
    assert.ok(!(await board.locator("body").innerText()).includes("Ravi"));
    await capture(board);
    await board.setViewportSize({ width: 390, height: 844 });
    assert.ok(
      await board.evaluate(() => document.documentElement.scrollWidth <= 390),
    );
    await button(dr, "Complete");
    await button(dr, "Mark Complete");
    await dr
      .locator(".status-badge")
      .filter({ hasText: "Completed" })
      .waitFor();
    await capture(dr);
    const admin = await page("/admin");
    await admin.getByLabel("Private owner key").fill(key);
    await button(admin, "Open staff directory");
    await admin.locator(".metrics").waitFor();
    await admin.getByLabel("Date range").selectOption("30");
    await admin.getByLabel("Metric", { exact: true }).selectOption("arrivals");
    assert.equal(await admin.locator(".trend-bars button").count(), 30);
    await admin.getByLabel("Date range").selectOption("7");
    await admin.getByLabel("Metric", { exact: true }).selectOption("visits");
    await capture(admin);
    await button(admin, "Manage Dev Singh");
    await admin.locator("[name=status]").selectOption("disabled");
    await button(admin, "Save changes");
    await admin.locator("b.disabled").waitFor();
    await capture(admin);
    await button(patient, "Cancel");
    await button(patient, "Yes, Cancel");
    await patient
      .locator(".status-badge")
      .filter({ hasText: "Cancelled" })
      .waitFor();
    await button(patient, "Give feedback");
    await patient.locator(".rating button").last().click();
    await button(patient, "Send rating");
    await patient.getByText("Thanks for your feedback.").waitFor();
    await patient.evaluate(() =>
      navigator.serviceWorker.ready.then(() => true),
    );
    await patient.context().setOffline(true);
    await patient.goto(root + "/offline-check");
    await patient.getByText("You're offline").waitFor();
    await patient.context().setOffline(false);
    console.log("PASS patient pass, feedback, trends and offline fallback");
    await rec.reload();
    await rec.waitForURL(root + "/");
    console.log(
      "PASS signup through completed visit, owner disables staff, mobile board",
    );
  } finally {
    await browser.close();
  }
};

module.exports.demo = async (root) => {
  const browser = await chromium.launch(
    process.platform === "win32" ? { channel: "chrome" } : {},
  );
  try {
    for (const [label, path] of [
      ["Patient", "/dashboard"],
      ["Doctor", "/doctor"],
      ["Receptionist", "/reception"],
    ]) {
      const page = await browser.newPage({
        viewport: { width: 360, height: 800 },
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(10000);
      await page.goto(root);
      await page.getByRole("button", { name: label, exact: true }).waitFor();
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= 360),
      );
      if (label === "Patient")
        await page.screenshot({
          path: "qa/artifacts/demo-login.png",
          animations: "disabled",
        });
      await page.getByRole("button", { name: label, exact: true }).click();
      await page.waitForURL(root + path);
      await page.getByText("Demo mode", { exact: true }).waitFor();
      const profile = await (
        await page.request.get(root + "/api/users/profile")
      ).json();
      assert.equal(profile.user.role, label.toLowerCase());
      assert.equal(profile.user.demo, true);
      await page.close();
      console.log("PASS one-click", label);
    }
  } finally {
    await browser.close();
  }
};
