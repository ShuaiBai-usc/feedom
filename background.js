// Background service worker: timer, badge, notification, guest window.
importScripts("shared/modes-meta.js");

const { MODES, expiryFor } = globalThis.MNS_META;
const EXPIRE_ALARM = "mns-expire";
const TICK_ALARM = "mns-tick";
const BADGE_COLOR = "#B86B54";

const CONTENT_FILES = [
  "shared/modes-meta.js",
  "content/core.js",
  "content/topics.js",
  "content/modes/relax.js",
  "content/modes/accessibility.js",
  "content/modes/discover.js",
  "content/runtime.js"
];

async function getState() {
  return chrome.storage.local.get(["activeMode", "startedAt", "expiresAt", "durationId"]);
}

function minutesLeft(expiresAt) {
  return Math.max(0, Math.ceil((expiresAt - Date.now()) / 60000));
}

async function updateBadge() {
  const s = await getState();
  if (!s.activeMode || !s.expiresAt) {
    await chrome.action.setBadgeText({ text: "" });
    await chrome.action.setTitle({ title: "Modes, not Settings" });
    return;
  }
  const mode = MODES[s.activeMode];
  const mins = minutesLeft(s.expiresAt);
  const time = mins < 100 ? String(mins) : Math.round(mins / 60) + "h";
  // Badge text fits about 4 characters: "R 25", "R 2h".
  const text = time.length >= 3 ? mode.letter + time : mode.letter + " " + time;
  await chrome.action.setBadgeBackgroundColor({ color: BADGE_COLOR });
  if (chrome.action.setBadgeTextColor) await chrome.action.setBadgeTextColor({ color: "#FFFFFF" });
  await chrome.action.setBadgeText({ text });
  await chrome.action.setTitle({ title: `${mode.label} is on: ${mins} min left` });
}

async function startMode(modeId, durationId) {
  const mode = MODES[modeId];
  if (!mode || !mode.timed) throw new Error("Not a timed mode: " + modeId);
  const now = Date.now();
  const expiresAt = expiryFor(durationId, now);
  await chrome.storage.local.set({ activeMode: modeId, startedAt: now, expiresAt, durationId });
  await scheduleAlarms(expiresAt);
  await updateBadge();
}

async function scheduleAlarms(expiresAt) {
  await chrome.alarms.clear(EXPIRE_ALARM);
  await chrome.alarms.clear(TICK_ALARM);
  // Chrome fires alarms at most every 30 seconds and may run them a little late.
  await chrome.alarms.create(EXPIRE_ALARM, { when: Math.max(expiresAt, Date.now() + 1000) });
  await chrome.alarms.create(TICK_ALARM, { periodInMinutes: 1 });
}

async function endMode(reason) {
  const s = await getState();
  await chrome.storage.local.set({ activeMode: null, startedAt: null, expiresAt: null, durationId: null });
  await chrome.alarms.clear(EXPIRE_ALARM);
  await chrome.alarms.clear(TICK_ALARM);
  await updateBadge();
  if (reason === "expired" && s.activeMode && MODES[s.activeMode]) {
    try {
      await chrome.notifications.create("mns-ended-" + Date.now(), {
        type: "basic",
        iconUrl: "icons/icon128.png",
        title: `${MODES[s.activeMode].label} has ended`,
        message: "Everything is back to how it was."
      });
    } catch (e) {
      // Notifications can be blocked by the operating system; the badge already cleared.
    }
  }
}

// Ends an expired mode or re-creates its alarms. Runs whenever the worker starts,
// because older Chrome versions can drop alarms when the browser restarts.
async function checkExpiry() {
  const s = await getState();
  if (!s.activeMode) {
    await updateBadge();
    return;
  }
  if (!s.expiresAt || Date.now() >= s.expiresAt) {
    await endMode("expired");
    return;
  }
  const alarm = await chrome.alarms.get(EXPIRE_ALARM);
  if (!alarm) await scheduleAlarms(s.expiresAt);
  await updateBadge();
}

async function openGuest() {
  try {
    await chrome.windows.create({ url: "https://www.youtube.com/", incognito: true, focused: true });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e && e.message ? e.message : e) };
  }
}

// Injects the content scripts into YouTube tabs that were open before install or update.
async function injectIntoOpenTabs() {
  const tabs = await chrome.tabs.query({ url: ["*://*.youtube.com/*"] });
  for (const tab of tabs) {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: CONTENT_FILES });
    } catch (e) {
      // Some tabs (discarded, or private without permission) can't be scripted. Skip them.
    }
  }
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === EXPIRE_ALARM) await endMode("expired");
  if (alarm.name === TICK_ALARM) await checkExpiry();
});

chrome.runtime.onStartup.addListener(checkExpiry);
chrome.runtime.onInstalled.addListener(async () => {
  await checkExpiry();
  await injectIntoOpenTabs();
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    try {
      if (msg.type === "start") {
        await startMode(msg.mode, msg.durationId);
        sendResponse({ ok: true });
      } else if (msg.type === "end") {
        await endMode("manual");
        sendResponse({ ok: true });
      } else if (msg.type === "guest") {
        sendResponse(await openGuest());
      } else {
        sendResponse({ ok: false, error: "Unknown message" });
      }
    } catch (e) {
      sendResponse({ ok: false, error: String(e && e.message ? e.message : e) });
    }
  })();
  return true;
});

checkExpiry();
