// Accessibility: captions on for every video that has them, larger caption text.
(function () {
  const { registerMode, addStyle, removeStyle, getRestore, setRestore, isVisible } = globalThis.MNS_CORE;
  if (globalThis.MNS_CORE.registry.accessibility) return;

  const STYLE_ID = "mns-accessibility-style";
  const CSS = `
    .html5-video-player .ytp-caption-segment {
      font-size: 26px !important;
      line-height: 1.35 !important;
    }
    .html5-video-player.ytp-fullscreen .ytp-caption-segment {
      font-size: 40px !important;
    }
  `;
  const CAPTIONS_BUTTON = ".ytp-subtitles-button";

  // Returns the CC button only when the video actually has captions.
  function captionsButton() {
    const btn = document.querySelector(CAPTIONS_BUTTON);
    if (!isVisible(btn)) return null;
    if (btn.getAttribute("aria-disabled") === "true") return null;
    if (!btn.hasAttribute("aria-pressed")) return null;
    return btn;
  }

  function captionsOn(btn) {
    return btn.getAttribute("aria-pressed") === "true";
  }

  async function turnCaptionsOn() {
    const btn = captionsButton();
    if (!btn) return;
    const restore = await getRestore();
    if (restore.captions === null) await setRestore("captions", captionsOn(btn));
    if (!captionsOn(btn)) btn.click();
  }

  registerMode({
    mode: "accessibility",
    async apply() {
      addStyle(STYLE_ID, CSS);
      await turnCaptionsOn();
    },
    async refresh() {
      addStyle(STYLE_ID, CSS);
      await turnCaptionsOn(); // also after moving from one video to the next
    },
    async revert() {
      removeStyle(STYLE_ID);
    },
    owns: ["captions"],
    async restoreSetting(key, value) {
      if (key !== "captions") return true;
      const btn = captionsButton();
      if (!btn) return false;
      if (captionsOn(btn) !== value) btn.click();
      return true;
    }
  });
})();
