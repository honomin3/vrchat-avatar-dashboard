# VRChat Avatar Dashboard

[日本語](README.md) | English

A Chrome extension for organizing your uploaded VRChat avatars with search, tags, notes and charts.

**This is an unofficial tool, unaffiliated with and not approved or endorsed by VRChat.** It uses the VRChat account signed in to your browser. You do not need to enter a password or authentication token into the extension.

![Dashboard example using fictional demo data](docs/images/dashboard-dark.png)

## Features

- View your uploaded avatar count, visibility and PC, Android/Quest and iOS support
- Search and filter by name, description, ID, tags, notes and favorites
- Manage local custom tags and personal notes, with bulk editing, automatic tagging and Undo
- View keyword statistics and creation-date charts; save PNGs or copy chart images
- Check your current avatar and switch to an avatar you uploaded
- Check download sizes for PC, Android and iOS on avatar cards and in the details
- Export CSV files, back up and restore JSON data, and roll back a restore
- Fetch in the background with pause and resume, even after closing the popup
- Use Japanese or English, with light, dark and system themes

Notes and tags exist only within this extension. They do not change descriptions or visibility on VRChat. Switching avatars changes the avatar selected for your VRChat account.

### Switching avatars

An avatar change runs only when you press its button. Before selecting an avatar, the extension checks that it is in your uploaded-avatar list and verifies its author ID and the current account through the API. Overlapping changes are blocked, and avatar-change requests must be at least 20 seconds apart. The cooldown persists across browser restarts and deletion of local avatar data.

Each change sends one request. It does not follow redirects, resend through another route after a failed write, or retry the write automatically. After a successful response, the extension reads the current avatar again. If it cannot confirm the outcome or the selected avatar, it displays that uncertainty. Check the current avatar in the dashboard or on the official website before trying again. Read requests retain their bounded retries and waiting periods.

### Checking avatar sizes

Select **Check Visible Sizes** to check the displayed avatars one at a time and show their sizes on the cards. Use search and filters to choose which avatars to check. You can stop the check and start it again to continue with the remaining avatars. To check a single avatar, open its details and select **Check Size**.

The dashboard shows the compressed download size in MiB for each uploaded platform. You can check the uncompressed size in the VRChat client's avatar details or the SDK. [VRChat's explanation of avatar sizes](https://creators.vrchat.com/avatars/avatar-size-limits/)

The extension verifies the signed-in account and avatar owner before reading file metadata. It reuses the result for the current avatar list. Fetch the latest list after uploading a new version. Platforms with unavailable size information show **Unknown**.

Use the **Size (MiB)** search filter to set a minimum, a maximum or both. The limits are inclusive. A platform filter restricts the size comparison to that platform. With all platforms selected, an avatar matches if any platform size is in range. Use **Check Candidate Sizes** to check avatars with missing measurements and add matching results as they arrive.

## Installation

Chrome 120 or later is targeted. No build step or external runtime libraries are required.

1. Download the ZIP from the [latest GitHub release](https://github.com/honomin3/vrchat-avatar-dashboard/releases/latest) and extract it to a folder you will keep. You can also use a copy of the source.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Choose **Load unpacked** and select the **folder containing `manifest.json`**.
4. Pin the extension from Chrome's extensions menu.
5. Sign in at [vrchat.com](https://vrchat.com/home) using the same Chrome profile.
6. Start a fresh count from the popup, or fetch the latest avatars from the dashboard.

GitHub's source ZIP contains an extra folder level; select the folder with the manifest. You do not need to copy browser credentials or cookies.

## Updating

Manual installations do not update automatically. Export a JSON backup first, replace the extension files **in the same folder**, then reload the extension at `chrome://extensions`. Reload any open dashboard tabs as well. Uninstalling the extension deletes local notes and other data, so keep it installed during a normal update.

## Saving and restoring data

- Saving a note starts as you type and keeps the note associated with its avatar ID. If saving fails, a warning and a retry action appear.
- If storage is full or a save otherwise fails, JSON export includes unsaved data still present in the dashboard.
- JSON restore validates the supported backup version (1, 2 or 3) and each record before applying changes. The file limit is 10 MiB. Fields present in the backup replace the corresponding data; omitted fields are kept.
- One snapshot of the data before a restore is kept locally for rollback. The restore is cancelled if there is insufficient space for that snapshot.
- The default local storage limit is 10 MiB, including an ongoing fetch and the rollback snapshot. Storage usage is shown at the bottom of the dashboard.
- JSON and CSV exports can contain private avatar information and personal notes. Do not attach them unchanged to public repositories or issues.
- CSV is intended for viewing in spreadsheet applications. Cells that could be treated as formulas receive a leading tab, so importing the CSV may not reproduce the original data exactly. Use JSON for a complete backup.

## API access and permissions

Fetching starts when you request it. The last successful cache is kept until a new fetch completes. Progress is saved after each page, allowing the job to continue after the service worker stops or the browser restarts. API errors trigger bounded retries with waiting periods, and HTTP 429 responses respect `Retry-After`. Expired sessions or unexpected response formats stop the fetch and display the reason.

If favorite information cannot be accessed because of a permissions error, the extension keeps existing data for the same account and displays a warning. A fetch is not committed if the signed-in account changes midway. Start a fresh fetch after switching accounts.

| Permission | Purpose |
| --- | --- |
| `storage` | Save avatar lists, settings, notes and fetch progress |
| `scripting` | Call the API from a signed-in VRChat tab when background requests cannot authenticate |
| `alarms` | Continue an existing fetch and resume after a wait; it does not schedule new fetches |
| `declarativeNetRequestWithHostAccess` | Set an identifying User-Agent only on this extension's API requests |
| `https://vrchat.com/*` | Access the website's API-compatible URLs and handle redirects |
| `https://api.vrchat.cloud/*` | Access the VRChat API with the signed-in session |

API requests start at `https://vrchat.com/api/1/`, the same origin as the signed-in website, and use the existing browser session. Connections to `api.vrchat.cloud` are also permitted when redirected there. The extension does not copy website cookies to another domain.

If background read requests return HTTP 401, the extension automatically switches to making API requests through a signed-in VRChat website tab. Keep that tab open while fetching. Closing it stops the job; reopen the website and resume the fetch to continue.

The application's User-Agent identifier is `VRChatAvatarDashboard/<version> https://github.com/honomin3`. Background requests are scoped by the extension ID; website-tab requests are scoped by a request marker added by the extension. For the website route, the identifier is appended to the browser's User-Agent. Scripts run in a signed-in VRChat tab when needed to make these API calls. They do not read or store cookie values.

Local HTTPS tests with an isolated Chrome profile verify that the identifying User-Agent is actually sent for both avatar fetching and switching. See the [verification record (Japanese)](docs/TESTING.md). Specific official approval for reusing the website session and appending identification to the browser User-Agent has not been confirmed. Limits on the scope and frequency of requests do not guarantee policy compliance or freedom from account moderation.

There is no data transmission to the developer, analytics or advertising. Displaying images makes requests to the HTTPS image URLs in API responses or backups. See the [privacy policy (Japanese)](PRIVACY.md) and the extension's privacy page for details.

## Troubleshooting

| Situation | What to do |
| --- | --- |
| Signed out or HTTP 401 | Sign in again at vrchat.com in the same Chrome profile, then resume the fetch |
| HTTP 401 despite being signed in on the website | Keep a VRChat website tab open while fetching. After updating, reload both the extension and the website tab |
| Rate limit or HTTP 429 | Wait until the displayed time. Repeated clicks do not remove the limit |
| Connection blocked by Content Security Policy | Replace the extension files with the latest version, reload it at `chrome://extensions`, and reload open dashboard tabs |
| Fetch stopped | Resume it. If it cannot recover, start a fresh fetch |
| Saving failed | Retry saving, export JSON before closing the dashboard, and check storage usage |
| Thumbnails missing | The CDN may require authentication, or an image URL may have changed or been deleted. Fetch the latest data again |
| Avatar-change outcome is uncertain | Check the current avatar in the dashboard or on the official website before trying again. Updates inside the VRChat client also depend on client behavior |
| Avatar change is on cooldown | Wait for the displayed remaining time. Requests must be at least 20 seconds apart |

The VRChat API has no guaranteed public specification and may change without notice. Follow the [VRChat Creator Guidelines](https://hello.vrchat.com/creator-guidelines#api-usage-bots). Use this repository's issues for extension support rather than contacting official VRChat support about this extension.

For development, testing and release ZIP creation, see the [developer documentation](docs/DEVELOPMENT.en.md).

## License and contact

[MIT License](LICENSE) / Copyright © 2026 [honomin3](https://github.com/honomin3)

The screenshots use fictional demo data and geometric images created for this project. No official VRChat logos or third-party avatar images are bundled.
