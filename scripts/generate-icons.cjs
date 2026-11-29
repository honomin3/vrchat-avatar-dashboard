const fs = require("node:fs/promises");
const path = require("node:path");
const { launch, root } = require("./browser-lib.cjs");
(async () => {
  const svg = await fs.readFile(path.join(root, "icons/icon.svg"), "utf8");
  const browser = await launch();
  try {
    for (const size of [16, 32, 48, 128]) {
      const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
      await page.setContent(`<style>html,body{margin:0;width:100%;height:100%;background:transparent}svg{width:100%;height:100%;display:block}</style>${svg}`);
      await page.screenshot({ path: path.join(root, `icons/icon${size}.png`), omitBackground: true });
      await page.close();
    }
  } finally { await browser.close(); }
  console.log("Generated 16, 32, 48 and 128 px icons from the original SVG.");
})().catch((error) => { console.error(error); process.exitCode = 1; });
