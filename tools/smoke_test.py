"""Rychlý test hry v prohlížeči bez okna: spustí hru, projde pár situací,
uloží screenshoty do tools/out/, ověří navigaci zombíků a vypíše chyby z konzole.

Předpoklady:  pip install playwright  &&  python -m playwright install chromium
Spuštění:     npm start  (v jiném terminálu)  a pak  python tools/smoke_test.py [url]

Poznámka: bez GPU (swiftshader) běží hra jen pár snímků za sekundu a krok hry je omezený na 0,05 s,
takže herní čas skoro stojí. Simulace se proto posouvá ručně přes dev.tick(sekundy).
Chybějící soubory v assets/ (404) a nedostupné API žebříčku (502) jsou očekávané a jen se sečtou.
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

URL = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080') + '/#dev'
OUT = os.path.join(os.path.dirname(__file__), 'out')
os.makedirs(OUT, exist_ok=True)

# hráč se postaví na zarovnanou křižovatku uprostřed městečka do ohrady 9×9 (přirozené spawnování je vypnuté): tři strany kámen (22 HP), východní strana dřevo (10 HP).
# Zombík přijde ze západu – správně má ohradu obejít a prokousat dřevo.
NAV_SETUP = """(()=>{const P=dev.P,t=dev.town;dev.spawnOff=true;P.pos.set(t.x+.5,t.h+.5,t.z+.5);P.vel.set(0,0,0);const px=Math.floor(P.pos.x),pz=Math.floor(P.pos.z),R=4;
 for(const z of dev.zombies)z.remove();dev.zombies.length=0;window._w={px,pz,R};
 for(let x=px-R;x<=px+R;x++)for(let z=pz-R;z<=pz+R;z++){if(Math.max(Math.abs(x-px),Math.abs(z-pz))!==R)continue;
  let gy=24;for(let y=60;y>0;y--){if(dev.solidAt(x+.5,y,z+.5)){gy=y;break}}
  for(let y=gy;y<gy+3;y++)dev.setBlock(x,y,z,x===px+R?1:2)}
 dev.setTime(.45);window._z=dev.spawnAt('walker',px-14+.5,pz+.5);dev.navBuild();
 return {ok:!!window._z,ms:+dev.nav.ms.toFixed(1)}})()"""
NAV_STEP = """(()=>{dev.tick(5);const {px,pz,R}=_w;
 const W=dev.WX,hits=[...dev.blockDmg.keys()].map(k=>[k%W-px,((k/W)|0)%W-pz]);let wood=0,stone=0;
 for(let x=px-R;x<=px+R;x++)for(let z=pz-R;z<=pz+R;z++){if(Math.max(Math.abs(x-px),Math.abs(z-pz))!==R)continue;
  let n=0;for(let y=0;y<64;y++)if(dev.B(x,y,z))n++;if(n<3){if(x===px+R)wood++;else stone++}}
 return {zx:+(_z.pos.x-px).toFixed(1),zz:+(_z.pos.z-pz).toFixed(1),wood,stone,stoneHits:hits.filter(h=>h[0]!==R).length,php:Math.round(dev.P.hp),ms:+dev.nav.ms.toFixed(1)}})()"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': int(os.environ.get('W', 1280)), 'height': int(os.environ.get('H', 720))})
        if os.environ.get('THREE_LOCAL'):  # Three.js r128 z disku, když není přístup na cdnjs
            body = open(os.environ['THREE_LOCAL'], 'rb').read()
            await pg.route('**/cdnjs.cloudflare.com/**', lambda r: r.fulfill(body=body, content_type='text/javascript'))
        errors, missing, fails = [], {'assets': 0, 'api': 0}, []
        pg.on('pageerror', lambda e: errors.append(f'PAGEERROR: {e}'))
        pg.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}')
              if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        def on_resp(r):
            if r.status < 400: return
            if '/assets/' in r.url: missing['assets'] += 1
            elif '/api/' in r.url: missing['api'] += 1
            else: errors.append(f'HTTP {r.status}: {r.url}')
        pg.on('response', on_resp)
        await pg.goto(URL)
        await pg.wait_for_selector('#menu:not([hidden])', timeout=120000)
        await pg.screenshot(timeout=240000, path=f'{OUT}/1-menu.png')
        await pg.evaluate("document.querySelector('#oTest').checked=true; document.querySelector('#bNew').click()")
        await pg.wait_for_timeout(3000)
        E = pg.evaluate
        await E("dev.setTime(.45)"); await pg.wait_for_timeout(1500)
        await pg.screenshot(timeout=240000, path=f'{OUT}/2-den.png')
        # vrak auta zblízka
        await E("""(()=>{const c=dev.objs.find(o=>o.t==='car'&&o.alive);if(!c)return;const a=c.rot+.6;
          dev.P.pos.set(c.x+Math.cos(a)*5.5,c.y+.3,c.z+Math.sin(a)*5.5);dev.P.vel.set(0,0,0);dev.lookAt(c.x,c.z,c.y+.6)})()""")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(timeout=240000, path=f'{OUT}/3-vrak.png')
        # zombíci přímo před hráčem
        await E("""(()=>{const P=dev.P;P.yaw+=Math.PI;const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);
          for(const [d,s,k] of [[6,-1.2,'walker'],[7,1.3,'fat'],[9,0,'feral']])dev.spawnAt(k,P.pos.x+fx*d-fz*s,P.pos.z+fz*d+fx*s);
          const z=dev.zombies[dev.zombies.length-1];dev.lookAt(z.pos.x,z.pos.z,z.pos.y+1);dev.tick(.5)})()""")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(timeout=240000, path=f'{OUT}/4-zombici.png')
        await E("dev.setWeather('storm'); dev.weather.rain=1; dev.weather.cloud=1"); await pg.wait_for_timeout(2000)
        await pg.screenshot(timeout=240000, path=f'{OUT}/5-bourka.png')
        await E("dev.setWeather('clear'); dev.weather.rain=0; dev.weather.cloud=0")
        # navigace zombíků
        st = await E(NAV_SETUP)
        if not st['ok']:
            fails.append('navigace: zombíka se nepodařilo postavit na mapu')
        else:
            r = None
            for _ in range(16):
                r = await E(NAV_STEP)
                if r['wood'] or r['stone'] or r['php'] < 100: break
            print('Navigace:', r)
            await E("dev.lookAt(_z.pos.x,_z.pos.z,_z.pos.y+1)"); await pg.wait_for_timeout(1200)
            await pg.screenshot(timeout=240000, path=f'{OUT}/6-navigace.png')
            if r['stoneHits'] or r['stone']: fails.append(f'navigace: zombík kousal kamennou stěnu místo dřevěné ({r})')
            elif not r['wood'] and r['php'] >= 100: fails.append(f'navigace: zombík se za 80 s nedostal přes ohradu ({r})')
        await E("dev.P.hp=100; dev.setTime(.93)"); await pg.wait_for_timeout(3000)
        await pg.screenshot(timeout=240000, path=f'{OUT}/7-krvavy-mesic.png')
        await pg.keyboard.press('Tab'); await pg.wait_for_timeout(800)
        await pg.screenshot(timeout=240000, path=f'{OUT}/8-batoh.png')
        await b.close()
        print('Screenshoty:', OUT)
        print(f"Očekávané chybějící soubory: assets {missing['assets']}×, API žebříčku {missing['api']}×")
        print('\n'.join(errors) if errors else 'Žádné chyby v konzoli.')
        for f in fails: print('SELHALO –', f)
        sys.exit(1 if fails or any('PAGEERROR' in e or e.startswith('HTTP') for e in errors) else 0)

asyncio.run(main())
