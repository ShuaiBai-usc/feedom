// Shared mode definitions: used by the popup, the background worker and the content scripts.
// Wording comes from the UI Copy doc (Role C). Colors are CSS-variable friendly hex values.
(function () {
  if (globalThis.MNS_META) return;

  const MODES = {
    relax: {
      id: "relax",
      label: "Relax",
      letter: "R",
      tagline: "Wind down without the pull.",
      changes: ["Shorts hidden", "Comments hidden", "Autoplay off"],
      timed: true
    },
    discover: {
      id: "discover",
      label: "Discover",
      letter: "D",
      tagline: "Step outside your usual feed.",
      changes: [
        "Home feed replaced with topics you don't usually watch",
        "Each topic opens search results"
      ],
      timed: true
    },
    accessibility: {
      id: "accessibility",
      label: "Accessibility",
      letter: "A",
      tagline: "Captions, always on.",
      changes: ["Captions on for every video", "Larger caption text"],
      timed: true
    },
    guest: {
      id: "guest",
      label: "Guest",
      letter: "G",
      tagline: "A clean slate for a friend.",
      changes: [
        "Opens a private window at YouTube",
        "Signed out, with no mode applied",
        "Your history and recommendations stay unchanged"
      ],
      timed: false
    }
  };

  const DURATIONS = [
    { id: "1", label: "1 min (demo)", minutes: 1 },
    { id: "30", label: "30 min", minutes: 30 },
    { id: "60", label: "1 hour", minutes: 60 },
    { id: "120", label: "2 hours", minutes: 120 },
    { id: "midnight", label: "Until midnight", minutes: null }
  ];

  // Returns the end time (ms) for a duration id, starting now.
  function expiryFor(durationId, now = Date.now()) {
    const d = DURATIONS.find((x) => x.id === durationId);
    if (!d) throw new Error("Unknown duration " + durationId);
    if (d.minutes) return now + d.minutes * 60 * 1000;
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    return midnight.getTime();
  }

  function durationLabel(durationId) {
    const d = DURATIONS.find((x) => x.id === durationId);
    if (!d) return "";
    return d.minutes === null ? "until midnight" : d.label.replace(" (demo)", "");
  }

  globalThis.MNS_META = { MODES, DURATIONS, expiryFor, durationLabel };
})();
