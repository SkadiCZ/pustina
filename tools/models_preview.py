"""Nafotí modely zblízka (ruka a zbraně, zombíci, zvěř, auta, příroda) do tools/out/models/.
Použití: npm start (v pozadí) a pak  python tools/models_preview.py [výstupní_složka]
Proměnná THREE_LOCAL=cesta/three.min.js podstrčí Three.js r128 z disku (když není přístup na cdnjs)."""
import asyncio, os, sys
from playwright.async_api import async_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'out', 'models')
os.makedirs(OUT, exist_ok=True)
URL = os.environ.get('URL', 'http://localhost:8080/#dev')
ONLY = os.environ.get('ONLY', 'vm,zombie,animal,world').split(',')  # které sekce fotit

# hráče postaví na volné rovné místo za městem, poledne, jasno, bez spawnu
SETUP = """(()=>{const t=dev.town,P=dev.P;dev.spawnOff=true;dev.setTime(.5);dev.setWeather('clear');Object.assign(dev.weather,{rain:0,cloud:.15,fog:0});
 for(const z of dev.zombies)z.remove();dev.zombies.length=0;
 for(let r=t.R+10;r<t.R+60;r+=3)for(let a=0;a<6.28;a+=.35){const x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r;const y=dev.groundAt?dev.groundAt(x,z):0;
  let ok=true,h0=null;for(const[dx,dz]of[[0,0],[3,0],[-3,0],[0,3],[0,-3],[2,2]]){let gy=-1;for(let yy=60;yy>0;yy-=.25)if(dev.solidAt(x+dx,yy,z+dz)){gy=yy;break}
   if(gy<0||(h0!==null&&Math.abs(gy-h0)>.6))ok=false;h0=h0??gy;if(dev.objs.some(o=>o.alive!==false&&Math.hypot(o.x-x-dx,o.z-z-dz)<2.5))ok=false}
  if(ok){P.pos.set(x,h0+.3,z);P.vel.set(0,0,0);P.yaw=0;P.pitch=-.05;return [x,h0,z]}}return null})()"""
FRONT = "(d,s)=>{const P=dev.P,fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);return [P.pos.x+fx*d-fz*s,P.pos.z+fz*d+fx*s]}"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': int(os.environ.get('W', 1280)), 'height': int(os.environ.get('H', 720))})
        errs = []
        pg.on('pageerror', lambda e: errs.append(f'PAGEERROR: {e}'))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load' not in m.text else (print('  log:', m.text) if 'SDF' in m.text else None))
        if os.environ.get('THREE_LOCAL'):
            body = open(os.environ['THREE_LOCAL'], 'rb').read()
            await pg.route('**/cdnjs.cloudflare.com/**', lambda r: r.fulfill(body=body, content_type='text/javascript'))
        await pg.goto(URL)
        await pg.wait_for_selector('#menu:not([hidden])', timeout=180000)
        await pg.evaluate("document.querySelector('#oTest').checked=true; document.querySelector('#bNew').click()")
        await pg.wait_for_timeout(4000)
        E = pg.evaluate
        async def shot(n, wait=1500):
            await pg.wait_for_timeout(wait); await E("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))"); await pg.screenshot(path=f'{OUT}/{n}.png', timeout=240000); print('  ✓', n, flush=True)
        print('místo:', await E(SETUP))
        print('log:', await E("window.__log||''"))
        await E("document.querySelectorAll('#hud,#hotbar,.hud,#bars,#msg').forEach(e=>e&&(e.style.visibility='hidden'))")
        # ruka a zbraně
        if 'vm' in ONLY:
            if not os.environ.get('DETAIL'):
                await E("dev.setSlot(0,122,1);dev.sel(0)"); await shot('01-pistole')
                await E("dev.aim=true"); await shot('02-pistole-miri', 2200)
                await E("dev.aim=false;dev.P.pitch=-.6"); await shot('03-pistole-dolu')
                await E("dev.P.pitch=-.05")
                for i, (iid, n) in enumerate([(114, 'sekyra'), (121, 'kladivo'), (119, 'maceta'), (0, 'prazdna-ruka')]):
                    await E(f"dev.setSlot(0,{iid},1);dev.sel(0)"); await shot(f'0{4+i}-{n}')
            # detaily: ruku posuneme doprostřed obrazu a natočíme bokem (jako fotka produktu)
            VMC = "(()=>{const ry=%s,d=%s,a=new THREE.Vector3(.17,-.23,-.38).applyEuler(new THREE.Euler(0,ry,0));dev.vm.rotation.set(0,ry,0);dev.vm.position.set(-a.x,-.03-a.y,-d-a.z);dev.zoom=36})()"
            await E("dev.setSlot(0,122,1);dev.sel(0);" + VMC % (1.2, .3)); await shot('08-detail-pistole', 2500)
            await E(VMC % (-1.1, .3)); await shot('08b-detail-pistole-zleva')
            await E("dev.setSlot(0,114,1);dev.sel(0);" + VMC % (.9, .5)); await shot('09-detail-uchop')
            await E("dev.setSlot(0,0);dev.sel(0);" + VMC % (.5, .36)); await shot('09b-detail-pest')
            await E("dev.vm.position.set(0,0,0);dev.vm.rotation.set(0,0,0);dev.zoom=0;dev.setSlot(0,0);dev.sel(0)")
        # zombíci: tři druhy vedle sebe, pak detail hlavy
        if 'zombie' in ONLY:
         await E(f"""(()=>{{const f={FRONT};for(const [d,s,k] of [[3.4,-1.1,'walker'],[3.6,0,'fat'],[3.4,1.1,'feral']]){{const [x,z]=f(d,s);const zz=dev.spawnAt(k,x,z);zz.spd=0}}
          const P=dev.P;for(const z of dev.zombies){{z.g.rotation.y=P.yaw;}}dev.tick(.05)}})()""")
         await E("(()=>{const z=dev.zombies[1];dev.lookAt(z.pos.x,z.pos.z,z.pos.y+.95)})()"); await shot('10-zombici')
         await E("(()=>{const z=dev.zombies[0],P=dev.P;const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);P.pos.set(z.pos.x-fx*1.1,z.pos.y-.05,z.pos.z-fz*1.1);dev.lookAt(z.pos.x,z.pos.z,z.pos.y+1.62)})()")
         await shot('11-zombik-hlava')
         await E("for(const z of dev.zombies)z.remove();dev.zombies.length=0")
         await E(SETUP)
        # zvěř
        if 'animal' in ONLY:
            # zvířata vyjmeme z aktualizace (jinak utečou) a vyfotíme z boku a zepředu
            await E(f"""(()=>{{const f={FRONT};let [x,z]=f(3.6,-.5);const d=dev.animalAt('deer',x,z);[x,z]=f(2.2,.9);const r=dev.animalAt('rabbit',x,z);
              dev.animals.length=0;for(const a of[d,r]){{a.g.position.copy(a.pos);a.g.rotation.y=dev.P.yaw+Math.PI/2}}d.neck.rotation.x=-.55;window._an=[d,r];dev.lookAt(d.pos.x,d.pos.z,d.pos.y+.8)}})()""")
            await shot('20-zver')
            await E("(()=>{const [d]=window._an;d.neck.rotation.x=.9;d.legs[0].rotation.x=.5;d.legs[3].rotation.x=-.4;d.g.rotation.y+=2.2})()"); await shot('21-jelen-pase')
            await E("dev.zoom=30;(()=>{const r=window._an[1];dev.lookAt(r.pos.x,r.pos.z,r.pos.y+.15)})()"); await shot('22-kralik')
            await E("dev.zoom=0")
        for k, n, d, h in ([] if 'world' not in ONLY else [('car', '30-auto', 5.5, .6), ('pine', '31-borovice', 6, 2.5), ('oak', '32-dub', 7, 2.5), ('bush', '33-ker', 3, .4), ('rock', '34-balvan', 4, .5)]):
            r = await E(f"""(()=>{{const P=dev.P;const o=dev.objs.filter(o=>o.t==='{k}'&&o.alive!==false).sort((a,b)=>Math.hypot(a.x-P.pos.x,a.z-P.pos.z)-Math.hypot(b.x-P.pos.x,b.z-P.pos.z))[0];if(!o)return null;
              for(let a=0;a<6.28;a+=.4){{const x=o.x+Math.cos(a+(o.rot||0)+.6)*{d},z=o.z+Math.sin(a+(o.rot||0)+.6)*{d};let gy=-1;for(let yy=60;yy>0;yy-=.25)if(dev.solidAt(x,yy,z)){{gy=yy;break}}
               if(gy>0&&!dev.solidAt(x,gy+1,z)){{P.pos.set(x,gy+.3,z);P.vel.set(0,0,0);dev.lookAt(o.x,o.z,(o.y||gy)+{h});return [o.x,o.z]}}}}return null}})()""")
            if r: await shot(n)
        await b.close()
        print('\n'.join(errs[:15]) or 'bez chyb v konzoli')
        print('Screenshoty:', OUT)
asyncio.run(main())
