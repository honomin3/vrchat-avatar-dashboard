# Development, testing and release ZIPs

[日本語](DEVELOPMENT.md) | English | [Back to README](../README.en.md)

These instructions are for changing the source, running tests and creating release ZIPs. For installation and everyday use, see the [README](../README.en.md).

## Basic checks and packaging

Use Node.js 22 or later. Unit tests, syntax checks and ZIP creation require no additional packages.

```sh
npm ci --ignore-scripts
npm test
npm run check
npm run package
```

Packaging creates `dist/vrchat-avatar-dashboard-<version>.zip` and `dist/SHA256SUMS.txt`, using the version from the manifest. The ZIP uses an explicit list of extension files and documentation, excluding test profiles and user backups. Development screenshots are stored in `docs/images/` in the source.

## Browser checks

Browser regression tests use an isolated browser and fictional data. They do not use real accounts or contact the VRChat API.

```sh
npm install --no-save playwright
npx playwright install chromium
npm run test:browser
```

On a recent Chrome or Chromium version that supports loading extensions through DevTools, `npm run test:extension` also loads the actual extension into an isolated profile. Network responses are replaced with fictional data; no real account or VRChat API is used.

`npm run test:wire` receives the final User-Agent at a local HTTPS server. It verifies that only extension requests carry the application identifier and that an avatar change sends exactly one write request. Host resolution and the temporary certificate configuration apply only to the isolated Chrome instance. The test does not connect to VRChat.

Set `BROWSER_EXECUTABLE` to use an existing browser, or `PLAYWRIGHT_MODULE` to use an existing Playwright module. See the [verification record (Japanese)](TESTING.md) for coverage and results. Regenerate icons with `node scripts/generate-icons.cjs`.

## Distributing through GitHub

Keep `manifest.json` at the repository root when publishing this folder's contents. Attach the release ZIP and SHA256SUMS file to a GitHub Release.

GitHub Actions runs tests, checks and ZIP creation, then shows the checksum in the run summary. To retain the ZIP as an Actions artifact, manually run the workflow with `upload_artifact` enabled. Automated validation can still run when the account's artifact storage quota is full.

Consider Chrome Web Store distribution for easier installation and automatic updates.
