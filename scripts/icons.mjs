import { chromium } from "@playwright/test";
const b = await chromium.launch();
const p = await b.newPage();
for (const width of [192, 512]) {
  await p.setViewportSize({ width, height: width });
  await p.goto("file://" + process.cwd() + "/public/icon.svg");
  await p.screenshot({
    path: "public/icon-" + width + ".png",
    omitBackground: true,
  });
}
await b.close();
