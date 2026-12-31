"""Smoke and input tests for the standalone HTML with networking disabled."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

html = Path("dist/index.html").read_text()
captures = Path("build/qa")
captures.mkdir(parents=True, exist_ok=True)
errors = []


def boot(browser, width, height, touch=False):
    page = browser.new_page(viewport={"width": width, "height": height},
                            has_touch=touch, is_mobile=touch, offline=True)
    page.set_default_timeout(7000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:256]) if m.type == "error" else None)
    page.on("request", lambda r: errors.append(r.url[:70]) if r.url.startswith("http") else None)
    page.set_content(html)
    state(page, "title")
    return page


def state(page, name):
    page.wait_for_selector(f'#monitor[data-state="{name}"]')
    assert page.locator("#failure").is_hidden()
    assert not errors, errors


def snapshot(page, name):
    page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))")
    page.screenshot(path=captures / (name + ".png"))


def point(page, x, y):
    box = page.locator("#screen").bounding_box()
    return box["x"] + x * box["width"] / 160, box["y"] + y * box["height"] / 200


def desktop(browser):
    p = boot(browser, 1366, 768)
    k = p.keyboard
    snapshot(p, "title")
    k.press("F3")
    state(p, "studio")
    p.wait_for_timeout(450)
    snapshot(p, "studio")
    # Use a known, original tune, and a tiny malformed file. The page must
    # never transmit either one. Also exercise the real file picker action.
    assert "SID LADEN" in p.locator("#announce").text_content()
    with p.expect_file_chooser(timeout=5000) as picker:
        p.mouse.click(*point(p, 43, 130))
    picker.value.set_files({"name": "bad.sid", "mimeType": "audio/prs.sid", "buffer": b"bad"})
    p.wait_for_function("document.querySelector('#announce').textContent.includes('DATEI')")
    with p.expect_file_chooser(timeout=5000) as picker:
        p.mouse.click(*point(p, 43, 130))
    picker.value.set_files("dist/null-orbit.sid")
    p.wait_for_function("document.querySelector('#announce').textContent.includes('NULL ORBIT 1 / 1')")
    k.press("ArrowDown")
    k.press("ArrowRight")
    k.press("Escape")
    state(p, "title")
    p.locator("#sound").click()
    assert p.locator("#sound").get_attribute("aria-pressed") == "false"
    k.press("m")
    p.locator("#crt").click()
    assert p.locator("#crt").get_attribute("aria-pressed") == "false"
    k.press("c")
    p.mouse.click(*point(p, 26, 113))
    state(p, "setup")
    snapshot(p, "setup")
    k.press("ArrowRight")
    assert "RELAIS" in p.locator("#announce").text_content()
    k.press("ArrowLeft")
    k.press("Escape")
    k.press("F1")
    state(p, "help")
    k.press("Enter")
    state(p, "rules")
    k.press("Escape")
    state(p, "title")
    p.mouse.click(*point(p, 38, 168))
    state(p, "boot")
    p.wait_for_timeout(3400)
    state(p, "boot")
    snapshot(p, "intro")
    k.press("Space")
    state(p, "title")
    k.press("Enter")
    state(p, "play")
    snapshot(p, "arena")
    k.down("w")
    k.down("x")
    k.press("3")
    k.press("Space")
    p.wait_for_timeout(320)
    k.up("x")
    k.up("w")
    k.down("Tab")
    snapshot(p, "ranking")
    k.up("Tab")
    k.press("p")
    state(p, "pause")
    k.press("Enter")
    state(p, "play")
    k.press("F3")
    state(p, "studio")
    k.press("F3")
    state(p, "pause")
    p.locator("#power").click()
    state(p, "off")
    p.locator("#power").click()
    state(p, "boot")
    k.press("Space")
    state(p, "title")
    p.mouse.click(*point(p, 26, 113))
    state(p, "setup")
    k.press("ArrowDown")
    k.press("ArrowLeft")
    assert "2 SPIELER" in p.locator("#announce").text_content()
    k.press("ArrowDown")
    k.press("ArrowDown")
    k.press("Enter")
    state(p, "play")
    k.down("i")
    k.down("Enter")
    p.wait_for_timeout(270)
    k.up("i")
    k.up("Enter")
    snapshot(p, "duel")
    k.press("p")
    state(p, "pause")
    p.close()
    print("Desktop offline · title, PSID picker, sound, CRT, menu, intro, play, scores, pause and power")


def mobile(browser):
    p = boot(browser, 390, 844, True)
    p.touchscreen.tap(*point(p, 42, 97))
    state(p, "boot")
    p.touchscreen.tap(*point(p, 60, 65))
    state(p, "play")
    for w, h in [(390, 844), (700, 740), (844, 390), (320, 568), (780, 650)]:
        p.set_viewport_size({"width": w, "height": h})
        for name in ("fire", "jump", "swap", "stick", "hold"):
            box = p.locator("#" + name).bounding_box()
            assert box and 0 <= box["x"] <= w - box["width"]
            assert 0 <= box["y"] <= h - box["height"]
            assert p.evaluate("""([x,y,id])=>document.elementFromPoint(x,y).closest('#'+id)!==null""",
                              [box["x"]+box["width"]/2, box["y"]+box["height"]/2, name])
        if w in (390, 844):
            snapshot(p, f"touch-{w}")
    for name in ("swap", "jump", "fire", "hold"):
        p.locator("#" + name).tap()
    state(p, "pause")
    p.locator("#full").tap()
    p.locator("#leave").tap()
    p.wait_for_selector("#leave", state="hidden")
    p.close()
    print("Touch offline · five screen sizes, boot skip, all pads, fullscreen and exit")


if __name__ == "__main__":
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(executable_path=which("chromium"))
        desktop(chrome)
        mobile(chrome)
        chrome.close()
        assert not errors, errors
