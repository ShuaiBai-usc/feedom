// Content runtime: applies the active mode, re-applies after YouTube's in-page navigation,
// and puts back any setting a mode changed once that mode is over.
(function () {
  if (globalThis.__mnsRuntime) return;
  globalThis.__mnsRuntime = true;

  // Guest windows stay clean: nothing runs in private windows.
  if (chrome.extension && chrome.extension.inIncognitoContext) return;

  const { registry, getRestore, setRestore } = globalThis.MNS_CORE;
  const OWNERS = { autoplay: "relax", captions: "accessibility" };

  let current = null; // mode currently applied on this page
  let running = false;
  let again = false;
  let stopped = false;

  function extensionAlive() {
    try {
      return !!chrome.runtime && !!chrome.runtime.id;
    } catch (e) {
      return false;
    }
  }

  async function readState() {
    return chrome.storage.local.get(["activeMode", "startedAt", "expiresAt"]);
  }

  function wantedMode(s) {
    if (!s.activeMode || !s.expiresAt) return null;
    if (Date.now() >= s.expiresAt) return null; // expired, even if the timer hasn't fired yet
    return registry[s.activeMode] ? s.activeMode : null;
  }

  async function restoreLeftovers(want) {
    const restore = await getRestore();
    for (const key of Object.keys(OWNERS)) {
      if (restore[key] === null || restore[key] === undefined) continue;
      if (OWNERS[key] === want) continue; // still in use by the active mode
      const owner = registry[OWNERS[key]];
      const done = owner && owner.restoreSetting ? await owner.restoreSetting(key, restore[key]) : true;
      if (done) await setRestore(key, null);
    }
  }

  async function syncOnce() {
    const s = await readState();
    const want = wantedMode(s);
    if (current && current !== want) {
      await registry[current].revert(s);
      current = null;
    }
    if (want) {
      if (current !== want) {
        await registry[want].apply(s);
        current = want;
      } else if (registry[want].refresh) {
        await registry[want].refresh(s);
      }
    }
    await restoreLeftovers(want);
  }

  // Runs syncOnce one at a time; calls that arrive meanwhile are folded into one more run.
  async function sync() {
    if (stopped) return;
    if (!extensionAlive()) {
      stopped = true;
      return;
    }
    if (running) {
      again = true;
      return;
    }
    running = true;
    try {
      do {
        again = false;
        await syncOnce();
      } while (again);
    } catch (e) {
      // If a page change breaks a selector, do nothing rather than break the page.
      console.debug("[Modes, not Settings]", e);
    } finally {
      running = false;
    }
  }

  let timer = null;
  function syncSoon() {
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      sync();
    }, 400);
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && (changes.activeMode || changes.expiresAt)) sync();
  });
  document.addEventListener("yt-navigate-finish", syncSoon);
  window.addEventListener("popstate", syncSoon);
  new MutationObserver(syncSoon).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(sync, 2000); // catches expiry and late-loading player buttons

  sync();
})();
