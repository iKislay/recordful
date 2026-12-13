# Changelog

## 4.15.2 (2026-12-13)

Clicks land where you clicked in Brave, and no false upload warnings. A patch: fixes only.

### Fixes
- **Clicks and cursor in Brave**: whole-screen and window recordings stored clicks too far right and down, so click effects and zooms missed. Brave makes up the screen numbers a page can read; clicks are now placed from the window bounds the browser gives the extension.
- **Screen recordings labelled a window** are placed on the monitor when the picture has the monitor's shape.
- **Upload recovery**: short, still or paused cloud recordings no longer raise "upload stalled" and save a recovery file. That now happens only when a part waiting to upload stops moving.

Checked with real whole-screen recordings in Brave on a 125% display, maximized and floating: stored clicks match the screen within 0.3% of its size. Not checked: a window recording in Brave, and a signed-in cloud recording with a stalled upload (unit tests only).

## 4.15.1 (2026-12-07)

Security fixes for AI agents, from an audit of the bridge. Works with every recordful-mcp; 2.3.1 tells the user to type the code.

### Fixes
- **Pairing**: the window asks you to type the 4-digit code your AI app shows instead of showing it next to Allow, so a program on the computer can't be approved by a quick click. Three wrong codes decline. In 18 languages.
- **Tabs**: page tools given a tab number act only on the tab you handed over or the one being recorded, a probe never falls back to the focused tab, and `status.get` gives the active tab's numbers without its address or title.

Checked in real Chrome with a development build against a local bridge: typed code accepted, wrong codes declined, other tabs refused. Not checked: the production build in the Chrome Web Store.

## 4.15.0 (2026-12-03)

AI agents drive pages more like a person and hand steps to you instead of stalling. A minor version, numbered to match the web changelog (4.15.0), which went ahead of the extension while the web shipped on its own. Works with recordful-mcp 2.3.0.

### Features
- **Hover**: `page.hover` and a click on a see-through control apply the page's own `:hover` rules (from its readable stylesheets, through `@media`, `@layer` and nesting) to the hovered element and its ancestors until the cursor leaves, so hover-only controls show in the video and can be clicked.
- **Snapshot**: `includeHidden` lists see-through and hidden elements with why, and what covers covered ones; without it, `hiddenElements` counts them. `query`, `role`, `within` and `changed` narrow it; `window` gives the browser's size and `toolbarHeight`.
- **Click**: `force`, `x`/`y`, and the element named as it was before the click (`nowReads` after). **Tab** follows the browser's order, see-through controls included, and reports what took focus.
- **Files**: `page.filePart` + `page.setFiles` attach files to a file field (or drop them on a drop area) without the system picker; sent in pieces under the bridge's 1 MiB frame.
- **Hand-offs**: `page.awaitUser` shows a note with a Done button (in 18 languages) and marks the wait while recording.
- **Screenshots** of a tab behind another bring it to the front for a moment and put the other back (not while recording).
- **recordful.app tabs**: `app.stills` reads pictures of a video as edited from its stills page in a background tab; `app.openEditor` opens the editor at a moment and panel; `app.makeVoiceLines` lets the editor make an agent's waiting voice lines and save them, leaving the tab open if their sound isn't saved.
- `status.get` says what the recording mode will capture (`willCapture`) and where it is set.

Checked in real Chrome with a development build through recordful-mcp: hover reveal, hover-only clicks, hover ending, force and point clicks, Tab, files, changed snapshots, the hand-off note, background screenshots, and against a local recordful.app: stills, the editor link and voice lines made and saved. Not checked: the production build in the Chrome Web Store, a recording's markers from `await_user` and `hold`.

## 4.10.1 (2026-11-26)

4K is part of Pro, and signed-in users get their recording settings back. A patch: fixes and a plan change, no new features.

### Fixes
- The resolution, FPS and resize submenus in the popup's settings showed only when signed out, so a signed-in user couldn't pick a resolution. They show for everyone.
- Area recording read the saved max resolution raw; the tab and screen recorders held free users to 1080p. All recorders now share one clamp in `recorderConfig.js`.

### Changes
- 4K is part of Pro. The 4K option stays in Max resolution for free users, marked "4k · Pro"; choosing it opens a "Record in 4K with Pro" dialog that leads to the upgrade page and saves nothing. Translated in all 17 locales.

Checked in real Chrome on the production build: signed in on the free plan, settings show Max resolution and Max FPS, 4K reads "4k · Pro", and choosing it (with the screen check loosened in a test copy, since this monitor isn't 4K) opens the dialog and leaves the saved resolution unchanged. Not checked: a real signed-in Pro account (the popup re-verifies the plan with recordful.app, so it can't be faked).

## 4.10.0 (2026-11-23)

Your AI app can edit your videos through recordful-mcp 2.0. A minor version: the extension side of the hosted MCP release, whose tools are on recordful.app.

### Features
- `cloud.mcp` bridge method: recordful-mcp 2.0 sends one JSON-RPC message, the extension posts it to `recordful.app/mcp` with its own session token (refreshed once on a 401, as every cloud call) and returns the answer, or `null` for a notification. Signed out → `NOT_SIGNED_IN`, offline → `CLOUD_UNREACHABLE`, other HTTP → `CLOUD_ERROR`. It waits up to 100 s, as the hosted edit tools can. The token never leaves the extension.
- Every recordful.app call goes through one authorized `send()` (session, timeout, refresh-once).

## 4.9.0 (2026-11-15)

Recordings survive a crash, and markers. A minor version: the extension side of the big 4.9 release, whose editor and share-page features are on recordful.app.

### Features
- Crash recovery: when the background worker starts and finds a local take whose recorder died (browser crash, power cut, extension update), the take is registered as an unsaved, tabless retained entry so the next recording's sweep keeps it, and flagged as `interruptedTake`. The popup asks once per open: Recover recording (the existing restore flow, into the web editor) or Discard (drops the protection). Cloud takes keep resuming their upload instead.
- Markers: a flag on the recording toolbar and an `add-marker` command (no default key) drop a marker at the recording time, paused time excluded, with a "Marker added" toast. User markers share the agent marker store, are archived with the take's `.meta.json`, and travel with local takes and cloud scenes to the web editor.

### Fixes
- Production builds no longer use webpack's filesystem cache, which handed back stale copied files (the manifest version, `_locales`).
- Removed retention exports nothing used (`removeTakeMeta`, `PROMPT_MIN_DURATION_MS`, `slotForTab`).

Checked in real Chrome on a localhost build of this source against the merged recordful.app build: a screen recording with a toolbar marker, a pause and a message marker reached the web editor with both flags at the right times and no console errors; a seeded mid-recording take survived a cold service-worker restart, the popup offered it, Recover opened it in the web editor and the site acknowledged a whole copy, and Discard dropped the protection.

## 4.8.0 (2026-11-14)

AI agents can run the user's Recordful library, not just record into it. A minor version: new agent methods for recordful-mcp 1.2.0, nothing changes for people who don't use agents.

### Features
- `video.summary`: the AI summary and chapters from recordful.app. Reading is free; `generate` or `regenerate` writes one and spends the workspace's AI credits.
- Views over time: `video.engagement` takes `days` (1 to 365) and returns `viewsBy` (sources, link page vs embeds, countries) and `daily`; `analytics.get` covers the whole workspace with its most viewed videos.
- Trash: `trash.list` and `video.restore`; `video.delete` says the video goes to trash for 7 days, and `dryRun` returns what would go without deleting.
- Link locks: `video.update` takes `password` (null removes it) and `expiresAt` (a future time, null for never), validated before they leave the extension; `video.get` and `video.update` report `passwordProtected` and `linkExpiresAt`, never the password.
- `video.commentDelete` (named comment, `confirm`), `members.list`, and `members.invite` (owner only, `confirm`, since it emails someone).

### Fixes
- An agent whose workspace had spent its AI credits was told to upgrade to Pro; it now gets `OUT_OF_CREDITS` with the renewal date.

Checked in real Chrome on a localhost build of this source, signed in as a throwaway Pro account on recordful.app's cap-parity build and its database, driven by the recordful-mcp 1.2.0 CLI over the bridge (21 of 21): transcript search; an expiry and a password set, stored hashed, reported without the password and cleared; views by source, country and day for a video and the workspace; a summary read (none), generated once (2 credits) and returned free the second time; a comment posted and deleted, refused without --yes; members listed and an invite refused without confirm; a delete previewed with nothing deleted, moved to trash, listed with its purge date and restored. The throwaway account and its rows were removed afterwards.

## 4.7.0 (2026-11-13)

AI agents no longer need a toolbar click for everything. A minor version: a new way to connect, and agents get tabs of their own.

### Features
- Agents get a tab of their own: with no tab handed over, `page.navigate` opens a new tab and arms it (`via: "agent"`). Page tools and screenshots work there with no click; the user's other tabs stay out of reach, and the Stop chip and AI badge mark the tab. Recording that tab in tab or tab-area mode still needs one icon click (Chrome's rule for tab capture), and `recording.start` now says so at once instead of stalling.
- Connects by itself: recordful-mcp 1.1.1 registers a native-messaging relay (`app.recordful.bridge`). With AI agents on and the new optional `nativeMessaging` permission (asked for by the AI agents switch), the worker joins the bridge whenever it comes up, with no click and nothing logged on chrome://extensions. The relay only carries frames; pairing stays end to end, and a first pairing still needs a click. Without the relay, the icon click works as before. Users who turned AI agents on before 4.7.0 turn it off and on once to grant the permission.

### Fixes
- `page.navigate` works from a handed-over New Tab or other chrome:// page (it failed with PAGE_NOT_SCRIPTABLE).
- A session taken over by a newer connection (another profile, another click) no longer takes the bridge back, so two profiles with agents on don't bounce off each other.

Checked in real Chrome on a tokenless dev build of this source with the recordful-mcp 1.1.1 daemon: off by default with no relay process; agents on with no relay installed stays idle with no error on chrome://extensions; the first click opens the pairing window and connects; the server gone for 85 s and back reconnects with no click and no logged WebSocket failures; navigate opens and arms its own tab with the Stop chip, reuses it, snapshot and click work there and other tabs are untouched; a screenshot opens the editor; tab recording there answers NOT_ARMED asking for the click; navigate from a handed-over New Tab uses that tab; turning agents off ends the session and the relay and a restarted server doesn't reconnect; two extensions with agents on settle after a server restart (2 connections, 1 supersede in 60 s).

## 4.6.33 (2026-11-12)

### Features
- AI agents take Recordful screenshots: `shot.take` (recordful-mcp 0.8.0's `take_screenshot`) captures the armed tab, `visible` or the whole `page`, with the popup's own screenshot code, and opens the web screenshot editor. An optional `look` ("3d" or a preset name) goes on the editor link as `&look=`; without it the remembered look is used. It answers `{ ok, openedIn }` only, so no picture goes back to the agent.

### Fixes
- Screenshots leave an AI agent's cursor and Stop chip out of the picture (they were captured along with the page).

Checked in real Chrome on a dev build of this source driven by the recordful-mcp 0.8.0 CLI over the bridge: NOT_ARMED with no tab handed over, TAB_NOT_ACTIVE with the tab behind another, `--look 3d` opens `/editor/shot?…&look=3d` tilted in the default look, `--page` opens it flat in the default look, and no chip in either picture.

## 4.6.32 (2026-11-12)

### Fixes
- Toolbar click effects (circle, ripple, pressure) are drawn on the window in the capture phase, as clicks are tracked. A control that stopped its own `mousedown` was recorded as a click with an effect drawn (`drawn: true`) while none was, so neither the recording nor the editor showed one.
- The effect's size follows the same rule as the click's place (`pictureOf`): a tab recording is sized by the page whatever `surface` the previous recording left in storage (it was 24% too large after a screen recording), and a screen or window recording divides by the page's zoom, read from the background (`get-zoom`; it was 25% too large at 125%).
- Pressure has a light rim, so it shows on dark pages. Same change in the web editor (`lib/cursor.ts`); the two `drawEffect` bodies are still identical.

Checked in real Chrome on a build of this source during a real screen recording: effect centred on the click and 84 px wide as the editor draws it, drawn on a control that stops propagation, 85 px on screen at 125% zoom (84 wanted), 68 px in a tab recording (68 wanted), nothing drawn with no effect chosen.

## 4.6.31 (2026-11-10)

### Fixes
- Window recordings placed clicks and the pointer path too far right (and left, on the other half) when something sat beside the page on the left only: Chrome's vertical tabs, a left side panel, DevTools docked left. The window's invisible border was taken as half of everything beside the page; it is now what is beside it on the narrower side, at most 8. Measured in real Chrome against the window's frame from Windows, DevTools docked left: the old rule was up to 464 px off, the new one within 1 px.
- Recovery and diagnostic download names no longer contain colons, which Windows refuses in a file name.

## 4.6.30 (2026-11-09)

### Fixes
- Cloud recordings under one 5 MB upload part (most short takes) lost their scene: stop read the uploaders' state from before finalize, saw 0 bytes, reported "No media was successfully uploaded" and never sent clicks, pointer path, auto-zoom or durations. Stop now reads the finalized state. Proven in real Chrome against a signed-in Pro account: 8 clicks and 18 pointer samples reached the scene and the editor opened with an auto-zoom.
- A cloud recording whose upload set-up took longer than 2.5 s was cancelled as "no capture stream" by the background's start re-check. The recorder now writes the start heartbeat while it waits.
- The `/recover-scene` fallback carries clicks, pointer path and the auto-zoom setting.
- Recovery and finalize-diagnostic downloads from the offscreen recorder (which has no `chrome.downloads`) go through the background, which only accepts this extension's own blob URLs.

## 4.6.29 (2026-11-07)

### Fixes
- Area recording recovery after a page reload no longer depends on the optional `alarms` permission: without it, the take was ended but the upload resume and the editor were skipped.
- Reloading before the first chunk of an area recording was saved shows "Recording was too short to save" on the reloaded page instead of opening an empty editor.

## 4.6.28 (2026-11-06)

### Fixes
- Reloading the page during a custom-area recording (Pro) no longer leaves "Preparing..." on screen forever, or again on the next icon click. The recording ends at the reload, what was captured finishes uploading, and it opens in the web editor. If the recorder vanishes without warning (a crashed tab), the next stop does the same.
- Report a bug, support, the review thumbs-down and the popup's help icon open recordful.app/feedback instead of a Tally form. The uninstall survey stays on Tally.

## 4.6.27 (2026-11-01)

### AI agents: Stop from the page, and markers
- **Stop chip**: while an AI app is connected, the tab it drives shows "<app> is using this tab" with a Stop button. Hidden while recording (back on pause) so it stays out of the video. Stop disconnects without reconnecting and clears the handed-over tab.
- **Markers**: `recording.marker` (recordful-mcp `add_marker`) labels a moment on the recording's own clock, pauses excluded; `stop_recording` returns the markers.

### Fixes
- Starting from the shortcut or an AI agent on a page reloaded since the icon click no longer hangs at "Starting recording...".

## 4.6.26 (2026-10-29)

### Crisp Screenshot Capture (DOM-based)
- Screenshots of web pages now render the live DOM to a PNG via the browser's own layout engine, keeping text and code crisp at any zoom instead of rasterising the tab. Falls back to the previous pixel capture automatically on pages where DOM capture is unavailable or fails (restricted pages, cross-origin content, canvas-heavy apps).

## 4.6.20 (2026-10-23)

### Cursor Improvements
- **Single cursor in recordings**: Fixed duplicate cursors in videos. The recorder now asks the capture track to exclude the real cursor where Chrome offers the `cursor` constraint (available for tab/window capture, not whole screen). Takes and scenes carry `realCursor` ("hidden" or "shown") so the editor shows exactly one cursor.
- **Smoother cursor tracking**: Cursor position is now sampled every 80 ms (was 4 Hz) and stamped with the event's own time. The local recorder publishes the first frame's wall time (`videoClockStart`) so clicks and moves align correctly. Path capacity increased to 60,000 points.

### Camera Permissions on Blocked Sites
- Fixed camera/microphone access on pages with restrictive Permissions-Policy (e.g., `camera=(), microphone=()`). When the in-page permissions frame is blocked, the background now probes an offscreen copy of `permissions.html` to read the extension's own grant and device list without opening a stream. Offscreen creators wait for this probe so its closing never closes theirs. Verified in Chromium 153.

## 4.6.19 (2026-10-22)

- Always open recordings in the Recordful editor, never lose one
- AI agents: ask for recording permissions when switched on, fail fast without them
- AI agents: upload recordings and read back transcripts
- Share: trust only the site this build was made for

## 4.6.18 (2026-10-17)

- Track the pointer in whole-screen recordings on Windows
- Translate the Recording mode label for the new capture tiles