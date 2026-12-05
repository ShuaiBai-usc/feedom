// Popup: Idle → Configure → Preview → Active (PRD section 5).
const { MODES, DURATIONS, durationLabel } = globalThis.MNS_META;
const app = document.getElementById("app");

let view = { name: "idle" }; // idle | configure | preview | guest | active
let tick = null;

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined && v !== false) node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  }
  return node;
}

function send(msg) {
  return new Promise((resolve) => chrome.runtime.sendMessage(msg, resolve));
}

async function readState() {
  return chrome.storage.local.get(["activeMode", "startedAt", "expiresAt"]);
}

function changesList(mode) {
  return el("ul", { class: "changes" }, mode.changes.map((c) => el("li", {}, c)));
}

function render(card) {
  app.replaceChildren(card);
  const first = card.querySelector("[data-autofocus]");
  if (first) first.focus();
}

function idle() {
  const order = ["relax", "discover", "accessibility", "guest"];
  return el(
    "section",
    { class: "card" },
    el("h1", {}, "Modes, not Settings"),
    el("p", {}, "Pick a mode. You'll see what it changes before it starts."),
    el(
      "div",
      { class: "tiles" },
      order.map((id) =>
        el(
          "button",
          {
            class: "tile",
            "data-mode": id,
            onclick: () => show(id === "guest" ? { name: "guest" } : { name: "configure", mode: id, durationId: "30" })
          },
          el("strong", {}, MODES[id].label),
          el("span", {}, MODES[id].tagline)
        )
      )
    ),
    el("button", { class: "btn secondary", onclick: () => show({ name: "guest" }) }, "Start guest session"),
    el("p", { class: "foot" }, "Everything stays on this computer.")
  );
}

function configure() {
  const mode = MODES[view.mode];
  return el(
    "section",
    { class: "card", "data-mode": view.mode },
    el("button", { class: "back", onclick: () => show({ name: "idle" }) }, "← Back"),
    el("h1", {}, mode.label),
    el("p", {}, mode.tagline),
    el("div", { class: "label", id: "how-long" }, "How long?"),
    el(
      "div",
      { class: "chips", role: "group", "aria-labelledby": "how-long" },
      DURATIONS.map((d) =>
        el(
          "button",
          {
            class: "chip",
            "aria-pressed": String(view.durationId === d.id),
            "data-autofocus": view.durationId === d.id,
            onclick: () => show({ ...view, durationId: d.id })
          },
          d.label
        )
      )
    ),
    el("button", { class: "btn", onclick: () => show({ ...view, name: "preview" }) }, "See what will change")
  );
}

function preview() {
  const mode = MODES[view.mode];
  return el(
    "section",
    { class: "card", "data-mode": view.mode },
    el("button", { class: "back", onclick: () => show({ ...view, name: "configure" }) }, "← Back"),
    el("h1", {}, `${mode.label} ${view.durationId === "midnight" ? "until midnight" : "for " + durationLabel(view.durationId)}`),
    el("p", {}, "Here is exactly what will change."),
    el("div", { class: "label" }, "YouTube"),
    changesList(mode),
    el("p", {}, "When it ends, your settings go back to how they were."),
    view.error ? el("div", { class: "error" }, view.error) : null,
    el(
      "div",
      { class: "row" },
      el("button", { class: "btn secondary", onclick: () => show({ name: "idle" }) }, "Cancel"),
      el("button", { class: "btn", "data-autofocus": true, onclick: confirm }, "Confirm")
    )
  );
}

async function confirm() {
  const res = await send({ type: "start", mode: view.mode, durationId: view.durationId });
  if (!res || !res.ok) return show({ ...view, error: "Couldn't start the mode. Please try again." });
  await showCurrent();
}

function guest() {
  const mode = MODES.guest;
  return el(
    "section",
    { class: "card", "data-mode": "guest" },
    el("button", { class: "back", onclick: () => show({ name: "idle" }) }, "← Back"),
    el("h1", {}, "Guest session"),
    el("p", {}, "Here is exactly what will happen."),
    changesList(mode),
    el("p", {}, "Your friend just closes the window when they're done."),
    view.error ? el("div", { class: "error" }, view.error) : null,
    el(
      "div",
      { class: "row" },
      el("button", { class: "btn secondary", onclick: () => show({ name: "idle" }) }, "Cancel"),
      el("button", { class: "btn", "data-autofocus": true, onclick: startGuest }, "Open window")
    )
  );
}

async function startGuest() {
  const res = await send({ type: "guest" });
  if (res && res.ok) return window.close();
  show({
    name: "guest",
    error:
      "Chrome couldn't open a private window. Private windows may be turned off on this computer. " +
      "Instead, click your profile picture in Chrome and choose Guest."
  });
}

function active(state) {
  const mode = MODES[state.activeMode];
  const mins = Math.max(0, Math.ceil((state.expiresAt - Date.now()) / 60000));
  return el(
    "section",
    { class: "card", "data-mode": state.activeMode },
    el("h1", {}, `${mode.label} is on`),
    el("div", { class: "big-time", id: "time-left" }, `${mins} min left`),
    el("div", { class: "label" }, "What changed"),
    changesList(mode),
    el("button", { class: "btn danger", "data-autofocus": true, onclick: endNow }, "End now"),
    el("p", { class: "foot" }, "It turns itself off when the timer ends.")
  );
}

async function endNow() {
  await send({ type: "end" });
  show({ name: "idle" });
}

function show(next) {
  view = next;
  clearInterval(tick);
  const builders = { idle, configure, preview, guest };
  render(builders[view.name]());
}

async function showCurrent() {
  const s = await readState();
  if (s.activeMode && s.expiresAt && Date.now() < s.expiresAt && MODES[s.activeMode]) {
    view = { name: "active" };
    render(active(s));
    clearInterval(tick);
    tick = setInterval(async () => {
      const now = await readState();
      if (!now.activeMode || Date.now() >= now.expiresAt) return show({ name: "idle" });
      const mins = Math.max(0, Math.ceil((now.expiresAt - Date.now()) / 60000));
      const t = document.getElementById("time-left");
      if (t) t.textContent = `${mins} min left`;
    }, 5000);
  } else {
    show({ name: "idle" });
  }
}

showCurrent();
