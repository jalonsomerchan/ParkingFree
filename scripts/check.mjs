import { chromium } from "@playwright/test";
import { preview } from "vite";
import assert from "node:assert/strict";
import fs from "node:fs";
import { decode, solve } from "../src/engine.ts";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4195, strictPort: true },
});
const browser = await chromium.launch();
try {
  const p = await browser.newPage({ hasTouch: true });
  p.setDefaultTimeout(4000);
  p.on("pageerror", console.error);
  const click = (t) => p.getByRole("button", { name: t, exact: true }).click();
  const snap = async (name) =>
    p.screenshot({ path: "/tmp/pf-" + name + ".png" });
  await p.goto("http://127.0.0.1:4195");
  await p.waitForSelector(".scene");
  await p.evaluate(() => document.fonts.ready);
  await snap("home");
  await p.setViewportSize({ width: 390, height: 844 });
  await snap("mobile");
  await click("Cómo jugar");
  for (const [width, height] of [
    [844, 390],
    [768, 1024],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(250);
    await snap(width);
    for (const sel of [".hud", ".table", ".foot"]) {
      const b = await p.locator(sel).boundingBox();
      assert(
        b.y >= -1 &&
          b.y + b.height <= height + 1 &&
          b.x >= -1 &&
          b.x + b.width <= width + 1,
      );
    }
  }
  const touch = await p.context().newCDPSession(p);
  async function drag(i, n, v, finger = false) {
    const b = await p.locator('[data-car="' + i + '"]').boundingBox(),
      u = (await p.locator(".board").boundingBox()).width / 6.74;
    const x = b.x + b.width / 2,
      y = b.y + b.height / 2;
    if (finger) {
      for (let j = 0; j <= 10; j++)
        await touch.send("Input.dispatchTouchEvent", {
          type: j ? "touchMove" : "touchStart",
          touchPoints: [
            {
              x: x + (v ? 0 : (n * u * j) / 10),
              y: y + (v ? (n * u * j) / 10 : 0),
            },
          ],
        });
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    } else {
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x + (v ? 0 : n * u), y + (v ? n * u : 0), {
        steps: 10,
      });
      await p.mouse.up();
    }
    await p.waitForTimeout(250);
  }
  await drag(2, -2, false, true);
  await drag(1, 3, true, true);
  await drag(0, 4.6, false, true);
  await click("Jugar");
  await p.waitForSelector(".game");
  const [code] = JSON.parse(fs.readFileSync("public/levels/0-0.json"))[0];
  const { cars, pos } = decode(code);
  const moves = solve(cars, pos);
  for (const [idx, [i, to]] of moves.entries()) {
    if (idx === 1) {
      await click("Deshacer");
      await click("Rehacer");
      await p.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await p.context().setOffline(true);
      await p.reload();
      await click("Continuar");
    }
    await drag(i, to - Number(pos[i]), cars[i].v);
    await snap("step" + idx);
    console.log(await p.locator(".hud").innerText());
  }
  await click("Siguiente nivel");
  await p.getByText("Nivel 2", { exact: false }).waitFor();
  await click("Pausa");
  await click("Menú principal");
  await click("Juego libre");
  await p.locator(".tier").last().click();
  await p.getByText("Maestro").first().waitFor();
  await click("Pista · 3");
  await p.keyboard.press("Enter");
  await p.getByText("1 /", { exact: false }).first().waitFor();
  await click("Pausa");
  await click("Menú principal");
  await click("Niveles");
  await p.locator(".tier").first().click();
  assert.equal(await p.locator(".levels button").count(), 25);
  assert.equal(
    await p
      .locator(".levels button")
      .first()
      .getAttribute("title")
      ?.then((s) => s.startsWith("3 mov.")),
    true,
  );
  // Exercise the browser input adapter without requiring a physical controller.
  await p.evaluate(() => {
    const buttons = Array.from({ length: 16 }, () => ({ pressed: false }));
    Object.defineProperty(navigator, "getGamepads", {
      value: () => [{ buttons, axes: [0, 0] }],
    });
  });
  async function press(i) {
    await p.evaluate(
      (i) => (navigator.getGamepads()[0].buttons[i].pressed = true),
      i,
    );
    await p.waitForTimeout(140);
    await p.evaluate(
      (i) => (navigator.getGamepads()[0].buttons[i].pressed = false),
      i,
    );
    await p.waitForTimeout(100);
  }
  await p.locator(".levels button").first().click();
  await p.waitForSelector(".game");
  await press(5);
  await press(12);
  assert.match(await p.locator(".hud").innerText(), /1 \/ 3/);
  await press(9);
  await p.waitForSelector(".modal");
  console.log("OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
