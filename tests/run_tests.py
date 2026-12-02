"""End-to-end checks against mock YouTube pages (no network needed).

Run:  python3 tests/run_tests.py
Needs: pip install playwright, and Google Chrome installed.
The mock pages copy the YouTube elements each mode touches, served at www.youtube.com via a
host-resolver rule, so the real content scripts run unchanged.
"""
import os, subprocess, sys, time, tempfile, json
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
EXT = os.path.dirname(HERE)
PORT = 8765
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
results = []

def check(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{detail}]" if detail and not cond else ""))

def main():
    server = subprocess.Popen([sys.executable, os.path.join(HERE, "mock_server.py"), str(PORT)])
    time.sleep(0.8)
    profile = tempfile.mkdtemp()
    try:
        with sync_playwright() as p:
            ctx = p.chromium.launch_persistent_context(
                profile, headless=False, executable_path=CHROME,
                args=["--headless=new", f"--disable-extensions-except={EXT}", f"--load-extension={EXT}",
                      f"--host-resolver-rules=MAP www.youtube.com 127.0.0.1:{PORT}", "--no-first-run"])
            sw = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event("serviceworker")
            ext_id = sw.url.split("/")[2]
            popup_url = f"chrome-extension://{ext_id}/popup/popup.html"

            def ext_page():
                pg = ctx.new_page(); pg.goto(popup_url); return pg

            def storage(pg):
                return pg.evaluate("chrome.storage.local.get(null)")

            def send(pg, msg):
                return pg.evaluate("m => new Promise(r => chrome.runtime.sendMessage(m, r))", msg)

            # Popup flow: Idle -> Configure -> Preview -> Active
            pop = ext_page()
            check("popup idle shows four modes", pop.locator(".tile").count() == 4)
            pop.click("text=Relax")
            check("configure shows durations", pop.locator(".chip").count() == 5)
            pop.click("text=1 min (demo)")
            pop.click("text=See what will change")
            check("preview lists Relax changes", pop.locator("ul.changes li").count() == 3 and "Autoplay off" in pop.inner_text("ul.changes"))
            pop.click("text=Confirm")
            pop.wait_for_selector("text=Relax is on")
            check("active view shows time left", "min left" in pop.inner_text("#time-left"))
            s = storage(pop)
            check("state saved with expiry ~1 min", s.get("activeMode") == "relax" and 50_000 < s["expiresAt"] - s["startedAt"] < 70_000)
            badge = pop.evaluate("chrome.action.getBadgeText({})")
            check("badge shows R 1", badge == "R 1", badge)

            # Relax on home and watch pages
            home = ctx.new_page(); home.goto("http://www.youtube.com/")
            home.wait_for_timeout(1500)
            check("Shorts shelf hidden", not home.is_visible("#shorts-section"))
            check("Shorts guide entry hidden", not home.is_visible("#g-shorts"))
            watch = ctx.new_page(); watch.goto("http://www.youtube.com/watch?v=abc")
            watch.wait_for_timeout(2500)
            check("comments hidden", not watch.is_visible("#comments"))
            check("autoplay turned off", watch.get_attribute(".ytp-autonav-toggle-button", "aria-checked") == "false")
            check("original autoplay saved", storage(pop).get("restore", {}).get("autoplay") is True)

            # End now restores everything without reload
            send(pop, {"type": "end"})
            watch.wait_for_timeout(2500)
            check("autoplay restored after End now", watch.get_attribute(".ytp-autonav-toggle-button", "aria-checked") == "true")
            check("comments back after End now", watch.is_visible("#comments"))
            check("restore cleared", storage(pop).get("restore", {}).get("autoplay") is None)
            home.wait_for_timeout(500)
            check("Shorts back on home", home.is_visible("#shorts-section"))
            check("badge cleared", pop.evaluate("chrome.action.getBadgeText({})") == "")
            send(pop, {"type": "end"})
            check("End now twice causes no error", storage(pop).get("activeMode") is None)

            # Clean restore when the mode ended while YouTube was closed
            send(pop, {"type": "start", "mode": "relax", "durationId": "30"})
            watch.wait_for_timeout(2500)
            watch.close()
            pop.evaluate("chrome.storage.local.set({activeMode:null, expiresAt:null})")  # mode ended, no YouTube tab open
            w2 = ctx.new_page(); w2.goto("http://www.youtube.com/watch?v=def&autoplay=0")
            w2.wait_for_timeout(2500)
            check("autoplay back on next visit (clean restore)", w2.get_attribute(".ytp-autonav-toggle-button", "aria-checked") == "true")
            check("restore cleared after next visit", storage(pop).get("restore", {}).get("autoplay") is None)

            # Expiry handled on the page even before the alarm fires
            send(pop, {"type": "start", "mode": "relax", "durationId": "30"})
            w2.wait_for_timeout(2500)
            pop.evaluate("chrome.storage.local.get('expiresAt').then(()=>chrome.storage.local.set({expiresAt: Date.now()+1500}))")
            w2.wait_for_timeout(4500)
            check("page reverts when time is up", w2.is_visible("#comments"))
            send(pop, {"type": "end"})

            # Accessibility
            send(pop, {"type": "start", "mode": "accessibility", "durationId": "30"})
            w2.wait_for_timeout(2500)
            check("captions turned on", w2.get_attribute(".ytp-subtitles-button", "aria-pressed") == "true")
            size = w2.evaluate("getComputedStyle(document.querySelector('.ytp-caption-segment')).fontSize")
            check("caption text larger", size == "26px", size)
            send(pop, {"type": "end"})
            w2.wait_for_timeout(2500)
            check("captions back off after End now", w2.get_attribute(".ytp-subtitles-button", "aria-pressed") == "false")

            # Discover
            send(pop, {"type": "start", "mode": "discover", "durationId": "30"})
            home.wait_for_timeout(2500)
            topics = home.locator("#mns-discover-shelf .mns-name").all_inner_texts()
            check("Discover shelf shows 6+ topics", len(topics) >= 6, str(topics))
            check("home feed hidden", not home.is_visible("#grid"))
            check("usual topics excluded (chips: Chess; titles: astronomy)", "Chess" not in topics and "Astronomy" not in topics, str(topics))
            href = home.get_attribute("#mns-discover-shelf a.mns-topic", "href")
            check("topic opens search results", href.startswith("/results?search_query="), href)
            home.reload(); home.wait_for_timeout(2500)
            topics2 = home.locator("#mns-discover-shelf .mns-name").all_inner_texts()
            check("same topics after reload", topics == topics2)
            send(pop, {"type": "end"})
            home.wait_for_timeout(2500)
            check("feed back after End now", home.is_visible("#grid") and home.locator("#mns-discover-shelf").count() == 0)

            # Popup returns to Idle; guest preview renders
            pop.reload()
            check("popup back to idle", pop.locator(".tile").count() == 4)
            pop.click("text=Start guest session")
            check("guest preview lists 3 items", pop.locator("ul.changes li").count() == 3)
            ctx.close()
    finally:
        server.terminate()
    failed = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
    sys.exit(1 if failed else 0)

if __name__ == "__main__":
    main()
