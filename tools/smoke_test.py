"""Rychlý test hry v prohlížeči bez okna: spustí hru, projde pár situací,
uloží screenshoty do tools/out/ a vypíše chyby z konzole.

Předpoklady:  pip install playwright  &&  python -m playwright install chromium
Spuštění:     npm start  (v jiném terminálu)  a pak  python tools/smoke_test.py [url]
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

URL = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080') + '/#dev'
OUT = os.path.join(os.path.dirname(__file__), 'out')
os.makedirs(OUT, exist_ok=True)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        pg.on('pageerror', lambda e: errors.append(f'PAGEERROR: {e}'))
        pg.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        await pg.goto(URL)
        await pg.wait_for_selector('#menu:not([hidden])', timeout=120000)
        await pg.screenshot(path=f'{OUT}/1-menu.png')
        await pg.evaluate("document.querySelector('#oTest').checked=true; document.querySelector('#bNew').click()")
        await pg.wait_for_timeout(3000)
        E = pg.evaluate
        await E("dev.setTime(.45)"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f'{OUT}/2-den.png')
        await E("dev.spawn('walker',4); dev.spawn('fat',6)"); await pg.wait_for_timeout(2000)
        await pg.screenshot(path=f'{OUT}/3-zombici.png')
        await E("dev.setWeather('storm'); dev.weather.rain=1; dev.weather.cloud=1"); await pg.wait_for_timeout(2000)
        await pg.screenshot(path=f'{OUT}/4-bourka.png')
        await E("dev.setTime(.93)"); await pg.wait_for_timeout(3000)
        await pg.screenshot(path=f'{OUT}/5-krvavy-mesic.png')
        await pg.keyboard.press('Tab'); await pg.wait_for_timeout(800)
        await pg.screenshot(path=f'{OUT}/6-batoh.png')
        await b.close()
        print('Screenshoty:', OUT)
        print('\n'.join(errors) if errors else 'Žádné chyby v konzoli.')
        sys.exit(1 if any('PAGEERROR' in e for e in errors) else 0)

asyncio.run(main())
