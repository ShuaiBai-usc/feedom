// Relax: hide Shorts and comments, turn autoplay off.
(function () {
  const { registerMode, addStyle, removeStyle, getRestore, setRestore, isVisible } = globalThis.MNS_CORE;
  if (globalThis.MNS_CORE.registry.relax) return;

  // Page selectors: kept at the top so they're easy to update when YouTube changes.
  const STYLE_ID = "mns-relax-style";
  const HIDE = [
    // Shorts shelves and Shorts results
    "ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts])",
    "ytd-rich-shelf-renderer[is-shorts]",
    "ytd-reel-shelf-renderer",
    "grid-shelf-view-model:has(ytm-shorts-lockup-view-model-v2)",
    "ytd-rich-section-renderer:has(ytm-shorts-lockup-view-model-v2)",
    "ytm-shorts-lockup-view-model-v2",
    "ytm-shorts-lockup-view-model",
    "ytd-video-renderer:has(a[href^='/shorts/'])",
    // Shorts entry in the left guide
    "ytd-guide-entry-renderer:has(a[title='Shorts'])",
    "ytd-mini-guide-entry-renderer[aria-label='Shorts']",
    // Comments
    "ytd-comments#comments",
    "#comments"
  ];
  const CSS = HIDE.join(",\n") + " { display: none !important; }";
  const AUTOPLAY_BUTTON = ".ytp-autonav-toggle-button";

  function autoplayButton() {
    const btn = document.querySelector(AUTOPLAY_BUTTON);
    return isVisible(btn) ? btn : null;
  }

  function autoplayOn(btn) {
    return btn.getAttribute("aria-checked") === "true";
  }

  async function turnAutoplayOff() {
    const btn = autoplayButton();
    if (!btn) return; // only on watch pages, once the player has loaded
    const restore = await getRestore();
    if (restore.autoplay === null) await setRestore("autoplay", autoplayOn(btn));
    if (autoplayOn(btn)) btn.click();
  }

  registerMode({
    mode: "relax",
    async apply() {
      addStyle(STYLE_ID, CSS);
      await turnAutoplayOff();
    },
    async refresh() {
      addStyle(STYLE_ID, CSS);
      await turnAutoplayOff();
    },
    async revert() {
      removeStyle(STYLE_ID);
      // Autoplay goes back through restoreSetting, also when the mode ended while YouTube was closed.
    },
    owns: ["autoplay"],
    // Returns true when the original value is back (or nothing to do), false to retry later.
    async restoreSetting(key, value) {
      if (key !== "autoplay") return true;
      const btn = autoplayButton();
      if (!btn) return false;
      if (autoplayOn(btn) !== value) btn.click();
      return true;
    }
  });
})();
