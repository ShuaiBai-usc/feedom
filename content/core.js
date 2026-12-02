// Content-script core: mode registry and small helpers shared by every mode file.
(function () {
  if (globalThis.MNS_CORE) return;

  const registry = {};

  function registerMode(def) {
    // def: { mode, changes, apply(ctx), refresh(ctx), revert(ctx), restoreSetting?(key, value) }
    registry[def.mode] = def;
  }

  function addStyle(id, css) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement("style");
      el.id = id;
      (document.head || document.documentElement).appendChild(el);
    }
    if (el.textContent !== css) el.textContent = css;
  }

  function removeStyle(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  // "restore" in storage holds the user's original value of any setting YouTube remembers,
  // saved before a mode changes it. null means the mode didn't touch it.
  async function getRestore() {
    const { restore } = await chrome.storage.local.get("restore");
    return Object.assign({ autoplay: null, captions: null }, restore || {});
  }

  async function setRestore(key, value) {
    const r = await getRestore();
    r[key] = value;
    await chrome.storage.local.set({ restore: r });
  }

  function isVisible(el) {
    return !!el && el.getClientRects().length > 0 && getComputedStyle(el).display !== "none";
  }

  globalThis.MNS_CORE = { registry, registerMode, addStyle, removeStyle, getRestore, setRestore, isVisible };
})();
