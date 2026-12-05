# Feedom — test build v0.1.2

A Chrome extension that changes how YouTube treats you with one tap. Pick a mode, see exactly what it will change, confirm, and undo at any time. Every mode turns itself off when its timer ends.

IDSN 540 · P4F · Team Pumpkin Streusel. Feedom was called *Modes, not Settings* during P4D–P4F; the spec is the *Modes, not Settings – Prototype v1 PRD* (v0.4).

## Install (about 2 minutes)

1. Download this folder (or unzip it) somewhere you'll keep it, for example your Desktop.
2. Open Chrome and go to `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the `feedom` folder (the one that contains `manifest.json`).
5. Click the puzzle icon next to the address bar and pin **Feedom**, so its "F" icon stays visible.
6. Open or refresh a YouTube tab. You're ready.

Optional:
- **Notifications** (to see "Relax has ended"): on a Mac, System Settings › Notifications › Google Chrome › Allow notifications.
- Use a personal laptop. Work or school computers may block Developer mode or private windows.

## How to use

- Click the **F** icon → pick **Relax**, **Discover** or **Accessibility** → pick how long → read what will change → **Confirm**.
- The badge on the icon shows the mode and minutes left (for example `R 25`).
- **End now** in the popup puts everything back immediately, without reloading the page.
- **Start guest session** opens a private window at YouTube for a friend. What they watch doesn't touch your history.
- For demos and testing, choose **1 min (demo)**: the mode ends on its own about a minute later.

| Mode | What it changes on YouTube |
|---|---|
| Relax | Hides Shorts (home shelf, results, left menu) and comments; turns autoplay off |
| Discover | Replaces the home feed with 8 topics that don't appear in your own topic chips or feed; each opens search results |
| Accessibility | Turns captions on for every video that has them (including auto-generated) and makes caption text larger |
| Guest | Opens a private, signed-out window with no mode applied |

Autoplay and captions are settings YouTube remembers, so the extension saves your original value first and puts it back when the mode ends, even if the mode ended while YouTube was closed (it's restored the next time you open a video).

## Privacy

Everything stays on your computer. No network requests, no analytics, no YouTube API, no sign-in. Permissions: storage, alarms, notifications, scripting, and access to youtube.com only.

## Known limits (test build)

- YouTube changes its page often and runs A/B tests, so a selector can stop matching. If that happens the mode simply does nothing; it won't break the page. Selectors are at the top of each file in `content/modes/`.
- Videos without any captions can't have captions turned on.
- If Chrome blocks private windows, Guest shows a message and suggests Chrome's own Guest profile.
- Layout follows the popup sketches (Role C); colors follow the design spec palette (Role D, 11/30), with one accent per mode. All pairs pass WCAG AA. Colors are CSS variables at the top of `popup/popup.css`.

## Project layout

```
manifest.json
background.js              timer, badge, notification, guest window
shared/modes-meta.js       mode names, wording, durations (shared by popup, worker, page)
popup/                     popup.html, popup.css, popup.js (Idle → Configure → Preview → Active)
content/core.js            mode registry, style helpers, saved original settings
content/runtime.js         applies the active mode, follows YouTube navigation, restores settings
content/modes/relax.js
content/modes/accessibility.js
content/modes/discover.js
content/topics.js          topic list for Discover (edit freely)
icons/
tests/                     automated checks against mock YouTube pages
```

## Developer checks

`python3 tests/run_tests.py` loads the extension in Chrome against mock YouTube pages and runs 31 checks (popup flow, each mode, End now, clean restore, expiry, badge). Needs `pip install playwright` and Google Chrome.
