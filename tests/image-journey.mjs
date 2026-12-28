import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const [baseURL, phase, scoreFile] = process.argv.slice(2);
const playerName = "CI Deadlifter";
const browser = await chromium.launch();

try {
  const page = await browser.newPage({ baseURL });
  page.setDefaultTimeout(10_000);

  async function scores() {
    const response = await page.request.get("/api/scores");
    assert.equal(response.status(), 200);
    return response.json();
  }

  async function openGame() {
    await page.goto("/");
    await page.getByRole("link", { name: "Speel mini-game", exact: true }).click();
    await page.getByRole("heading", { name: /Deadlift the Baby/i }).waitFor();
  }

  if (phase === "save") {
    assert.deepEqual(await scores(), []);
    await page.clock.install();
    await openGame();
    const start = page.getByRole("button", { name: "START SPEL" });
    const lift = page.getByRole("button", { name: "LIFT!" });
    await start.click();
    await lift.waitFor();
    await page.clock.pauseAt(new Date(Date.now() + 200));

    // Use the rendered indicator and step the game clock to make a positive score repeatable.
    const indicator = page.locator('[style*="translateX(-50%)"]');
    let position;
    for (let frame = 0; frame < 80; frame++) {
      position = await indicator.evaluate((element) => parseFloat(element.style.left));
      if (position >= 45 && position <= 55) break;
      await page.clock.runFor(16);
    }
    assert.ok(position >= 45 && position <= 55, `Indicator never reached the scoring zone: ${position}`);
    await lift.press("Enter");
    const weight = page.getByText(/^GEWICHT GEHIEVEN: [25] KG$/);
    await weight.waitFor();
    const earned = Number((await weight.textContent()).match(/\d+/)[0]);

    // Advance out of the hit zone and use the remaining lives at that position.
    await page.clock.runFor(500);
    for (let miss = 0; miss < 3; miss++) await lift.press("Enter");
    await page.clock.resume();

    await page.getByPlaceholder("Jouw naam").fill(playerName);
    const [saved] = await Promise.all([
      page.waitForResponse((response) =>
        new URL(response.url()).pathname === "/api/scores" && response.request().method() === "POST"),
      page.getByRole("button", { name: "Opslaan" }).click(),
    ]);
    assert.equal(saved.status(), 200);
    const score = await saved.json();
    assert.ok(score.id);
    assert.equal(score.playerName, playerName);
    assert.equal(score.score, earned);
    assert.equal(score.game, "deadlift");
    await page.getByText(`#1 ${playerName}`, { exact: true }).waitFor();
    assert.deepEqual(await scores(), [score]);
    await writeFile(scoreFile, JSON.stringify(score));
  } else if (phase === "reload") {
    const expected = JSON.parse(await readFile(scoreFile, "utf8"));
    await openGame();
    await page.getByText(`#1 ${playerName}`, { exact: true }).waitFor();
    assert.deepEqual(await scores(), [expected]);
    await page.reload();
    await page.getByText(`#1 ${playerName}`, { exact: true }).waitFor();
  } else {
    throw new Error(`Unknown phase: ${phase}`);
  }

  console.log(`Deadlift score ${phase} passed`);
} finally {
  await browser.close();
}
