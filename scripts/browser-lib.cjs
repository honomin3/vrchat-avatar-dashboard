const path = require("node:path");
const loadPlaywright = () => {
  for (const name of [process.env.PLAYWRIGHT_MODULE, "playwright", "playwright-core"].filter(Boolean)) {
    try { return require(name); } catch (error) { if (error.code !== "MODULE_NOT_FOUND") throw error; }
  }
  throw Error("Browser checks need Playwright. Run npm install --no-save playwright, then npx playwright install chromium.");
};
const launch = () => loadPlaywright().chromium.launch({ headless: true,
  ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}) });
module.exports = { loadPlaywright, launch, root: path.resolve(__dirname, "..") };
