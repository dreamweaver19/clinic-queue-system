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
    const rec = await page("/");
    await signin(rec, desk.email);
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
      await page.getByText("Recruiter demo", { exact: true }).waitFor();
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
