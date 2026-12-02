// Discover: replace the home feed with a shelf of topics outside the user's usual.
(function () {
  const { registerMode, addStyle, removeStyle } = globalThis.MNS_CORE;
  if (globalThis.MNS_CORE.registry.discover) return;
  const TOPICS = globalThis.MNS_TOPICS;

  const STYLE_ID = "mns-discover-style";
  const SHELF_ID = "mns-discover-shelf";
  const HOME_GRID = "ytd-browse[page-subtype='home'] ytd-rich-grid-renderer";
  const CHIPS = "yt-chip-cloud-chip-renderer";
  const TITLES = [
    "#video-title",
    "a#video-title-link",
    ".yt-lockup-metadata-view-model__title",
    ".yt-lockup-metadata-view-model-wiz__title",
    "h3 a[title]"
  ].join(",");
  const SHOW_COUNT = 8;

  const CSS = `
    html.mns-discover ${HOME_GRID} { display: none !important; }
    #${SHELF_ID} { font-family: Roboto, Arial, sans-serif; margin: 24px 24px 40px; color: var(--yt-spec-text-primary, #0f0f0f); }
    #${SHELF_ID} .mns-head { font-size: 20px; font-weight: 700; margin: 0 0 4px; }
    #${SHELF_ID} .mns-sub { font-size: 14px; color: var(--yt-spec-text-secondary, #606060); margin: 0 0 16px; }
    #${SHELF_ID} .mns-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
    #${SHELF_ID} a.mns-topic { display: block; text-decoration: none; color: inherit; border-radius: 12px;
      padding: 18px; background: var(--yt-spec-badge-chip-background, rgba(0,0,0,0.05)); border: 1px solid transparent; }
    #${SHELF_ID} a.mns-topic:hover, #${SHELF_ID} a.mns-topic:focus-visible { border-color: #B86B54; outline: none; }
    #${SHELF_ID} .mns-group { font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #B86B54; margin-bottom: 6px; }
    #${SHELF_ID} .mns-name { font-size: 18px; font-weight: 600; margin-bottom: 6px; }
    #${SHELF_ID} .mns-go { font-size: 14px; color: var(--yt-spec-text-secondary, #606060); }
  `;

  function isHome() {
    return location.pathname === "/";
  }

  function textOf(selector) {
    return Array.from(document.querySelectorAll(selector))
      .map((el) => (el.getAttribute("title") || el.textContent || "").trim().toLowerCase())
      .filter(Boolean);
  }

  // Picks topics that don't match the user's chips or feed, spread across groups.
  function pickTopics(seed) {
    const chips = textOf(CHIPS);
    const titles = textOf(TITLES);
    const usual = (t) =>
      t.keys.some((k) => chips.some((c) => c.includes(k))) ||
      titles.filter((title) => t.keys.some((k) => title.includes(k))).length >= 2;
    const fresh = TOPICS.filter((t) => !usual(t));
    // Stable shuffle for this mode session, so the shelf doesn't change on every page load.
    let x = seed % 2147483647 || 1;
    const rand = () => (x = (x * 48271) % 2147483647) / 2147483647;
    const groups = {};
    for (const t of fresh) (groups[t.group] = groups[t.group] || []).push(t);
    Object.values(groups).forEach((list) => list.sort(() => rand() - 0.5));
    const order = Object.keys(groups).sort(() => rand() - 0.5);
    const picked = [];
    while (picked.length < SHOW_COUNT && order.some((g) => groups[g].length)) {
      for (const g of order) {
        if (groups[g].length && picked.length < SHOW_COUNT) picked.push(groups[g].shift());
      }
    }
    return picked;
  }

  function buildShelf(topics) {
    const shelf = document.createElement("section");
    shelf.id = SHELF_ID;
    shelf.setAttribute("aria-label", "Discover: topics outside your usual");
    const head = document.createElement("h2");
    head.className = "mns-head";
    head.textContent = "Discover: topics outside your usual";
    const sub = document.createElement("p");
    sub.className = "mns-sub";
    sub.textContent = "Picked because they don't show up in your feed right now. Your usual feed comes back when Discover ends.";
    const grid = document.createElement("div");
    grid.className = "mns-grid";
    for (const t of topics) {
      const a = document.createElement("a");
      a.className = "mns-topic";
      a.href = "/results?search_query=" + encodeURIComponent(t.query);
      const g = document.createElement("div");
      g.className = "mns-group";
      g.textContent = t.group;
      const n = document.createElement("div");
      n.className = "mns-name";
      n.textContent = t.name;
      const go = document.createElement("div");
      go.className = "mns-go";
      go.textContent = "Search YouTube for " + t.name.toLowerCase() + " →";
      a.append(g, n, go);
      grid.appendChild(a);
    }
    shelf.append(head, sub, grid);
    return shelf;
  }

  let seed = 1;

  function render() {
    const existing = document.getElementById(SHELF_ID);
    if (!isHome()) {
      document.documentElement.classList.remove("mns-discover");
      if (existing) existing.remove();
      return;
    }
    const grid = document.querySelector(HOME_GRID);
    if (!grid) return; // feed not loaded yet; runtime calls refresh again
    if (existing && existing.nextElementSibling === grid) {
      document.documentElement.classList.add("mns-discover");
      return;
    }
    if (existing) existing.remove();
    const topics = pickTopics(seed);
    grid.parentNode.insertBefore(buildShelf(topics), grid);
    document.documentElement.classList.add("mns-discover");
  }

  registerMode({
    mode: "discover",
    async apply(ctx) {
      seed = (ctx && ctx.startedAt) || Date.now();
      addStyle(STYLE_ID, CSS);
      render();
    },
    async refresh(ctx) {
      seed = (ctx && ctx.startedAt) || seed;
      addStyle(STYLE_ID, CSS);
      render();
    },
    async revert() {
      document.documentElement.classList.remove("mns-discover");
      const shelf = document.getElementById(SHELF_ID);
      if (shelf) shelf.remove();
      removeStyle(STYLE_ID);
    },
    owns: []
  });
})();
