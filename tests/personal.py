"""Exercise the private build and the optional PK3 picker, entirely offline."""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright
import offline

names = ['PRO-Q3DM6', 'PRO-Q3DM13', 'PRO-Q3TOURNEY2', 'PRO-Q3TOURNEY4', 'Q3DM9', 'Q3TOURNEY6_CTF']


def press(k, *keys):
    for key in keys:
        k.press(key)


def play(p):
    k = p.keyboard
    for i, name in enumerate(names):
        press(k, 'ArrowDown', 'Enter')
        offline.state(p, 'setup')
        if i:
            k.press('ArrowRight')
        assert name in p.locator('#announce').text_content(), p.locator('#announce').text_content()
        offline.snapshot(p, 'select-'+str(i))
        press(k, 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter')
        if not i:
            offline.state(p, 'boot')
            k.press('Space')
        offline.state(p, 'play')
        offline.snapshot(p, 'bsp-'+str(i))
        k.down('w')
        k.down('x')
        k.press('Space')
        p.wait_for_timeout(390)
        k.up('w')
        k.up('x')
        k.press('p')
        offline.state(p, 'pause')
        press(k, 'ArrowUp', 'Enter')
        offline.state(p, 'title')
        print(name, 'OK')
    for i, mode in enumerate(('CTF', '1 FLAGGE')):
        press(k, 'ArrowDown', 'Enter', 'ArrowDown')
        offline.state(p, 'setup')
        for _ in range(3 if not i else 1):
            k.press('ArrowRight')
        assert mode in p.locator('#announce').text_content()
        press(k, 'ArrowDown')
        if not i:
            k.press('ArrowRight')
        assert '3 GEGEN 3' in p.locator('#announce').text_content()
        offline.snapshot(p, 'teams-'+str(i))
        press(k, 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter')
        offline.state(p, 'play')
        p.wait_for_timeout(460)
        offline.snapshot(p, 'ctf-'+str(i))
        k.down('Tab')
        offline.snapshot(p, 'ctf-score-'+str(i))
        k.up('Tab')
        k.press('p')
        offline.state(p, 'pause')
        press(k, 'ArrowUp', 'Enter')
        offline.state(p, 'title')
        print('Across Space', mode, 'OK')
    press(k, 'F4')
    offline.state(p, 'library')
    offline.snapshot(p, 'library')
    p.close()


def load(p, path):
    p.keyboard.press('F4')
    offline.state(p, 'library')
    p.locator('#mapFile').set_input_files(path)
    p.wait_for_function("document.querySelector('#announce').textContent.includes('6 KARTEN + 8 TEX')",
                        timeout=45000)
    p.keyboard.press('Enter')
    offline.state(p, 'setup')
    offline.snapshot(p, 'pk3-import')
    p.close()
    print('Local import of six maps and shader layers OK')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        normal = offline.html
        offline.html = Path('dist/private/index.html').read_text()
        play(offline.boot(browser, 1366, 768))
        if len(argv) > 1:
            offline.html = normal
            load(offline.boot(browser, 1366, 768), argv[1])
        browser.close()
        assert not offline.errors, offline.errors
