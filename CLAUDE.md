# Pustina: 7 nocí – instrukce pro Claude Code

3D survival hra ve stylu **7 Days to Die** (ne Minecraft) běžící v prohlížeči. Autor a zadavatel: Petr. Komunikuj česky.

## Jak projekt funguje
- Výsledkem je **jeden soubor `index.html`**, který se skládá z `src/` příkazem `node build.js` (nebo `npm run watch`).
  `index.html` nikdy needituj ručně – vždy uprav `src/` a přestav.
- Three.js **r128** (UMD z cdnjs, globální `THREE`). Nepřecházej na novější verzi bez domluvy – kód používá r128 API
  (`WebGLMultisampleRenderTarget`, `outputEncoding`, `onBeforeCompile` na Lambert/Standard materiálech).
- Celý kód běží v jednom bloku `{ ... }` – moduly v `src/` sdílejí jeden scope, pořadí je dané v `build.js`.
- Žádné bundlery ani npm závislosti pro hru samotnou. Textury a zvuky jsou procedurální; volitelně se přepíšou
  soubory z `assets/textures/<slot>.png|jpg|webp` a `assets/sounds/<slot>.mp3|ogg|wav` (načítá se jen přes HTTP, ne z file://).
- Spuštění: `npm start` → http://localhost:8080. Ladicí háček: `http://localhost:8080/#dev` zpřístupní `window.dev`
  (setTime, spawn, spawnAt, lookAt, tick, setSlot, gun, spawnOff, setWeather, P, zombies, animals, setBlock, nav, navBuild, pick, …).
  `dev.tick(s)` posune simulaci o `s` herních sekund bez vykreslování – v headless testu hra jinak skoro stojí.

## Princip hry a žebříček
- Jeden život, žádné oživení. Cílem je přežít co nejvíc nocí; obtížnost roste s každým dnem (`04-entities.js`: počty, HP, rychlost, podíl zuřivých, horda).
- Skóre = noci × 1000 + krvavé měsíce × 3000 + zabití × 10 + headshoty × 5. Vzorec je ve hře (`runScore`) i na serveru – měň oba.
- Žebříček: `server/server.js` (`/api/top`, `/api/run`, `/api/beat`, `/api/score`), `DAY_LEN` = 480 s = `RANKED_DAY` v `07-game.js`.
  Hra každých 30 s posílá `/api/beat` (odehraný čas, noci, zabití). Server připíše nejvýš skutečně uplynulý čas (max. 180 s na hlášení)
  a výsledek odmítne, když noci nebo zabití neodpovídají odehranému času (`advance()`). Plná ochrana to není – klient je pořád autorita.
- Trénink (testovací režim) se do žebříčku nepočítá.
- Hráč začíná s mačetou v ruce (`IT[119]`, slot 1), pistolí (`IT[122]`, slot 2, zásobník 12) a kamenným kladivem (`IT[121]`, slot 3) se 3 náboji na zkoušku – všechny v zásobníku, v batohu žádné (`IT[123]`). Stav zásobníku je `gunMag` (ukládá se jako `gm`).
- Procedurální textury mají 512 px (`TX`, `TK` = násobek proti původním 256 px – pixelové rozměry v `genTextures` násob `K`).

## Mapa modulů
| soubor | obsah |
|---|---|
| `01-util-textures.js` | šum (Perlin, fbm), generátor procedurálních textur do `TEXC` |
| `01b-sdf.js` | **SDF modelář** organických modelů (ruka, zombíci, zvěř, balvany): tvary `sph/ell/cap/box/cyl/tor` se hladce sjednocují (`k`), převod na síť surface nets, normály a AO z pole, oblasti materiálu (`tag`), váhy kostí; `triplanarMat()` (modely nemají UV); fronta `SDFQ` generuje modely paralelně ve Web Workerech při načtení stránky |
| `02-defs-world.js` | `BLK` (bloky), `IT` (předměty), `RECIPES`, `UPG` (vylepšování kladivem), `LOOT`, ikony, `genWorld()` – terén jako hustotní pole, město, domy, chatky, příroda |
| `03-render.js` | renderer, obloha, terén přes **surface nets** s triplanar shaderem, instancované bloky, stromy/keře/balvany/tráva, dveře, praskliny, světla ohňů, baterka, mraky |
| `04-entities.js` | fyzika postav (`move`, `groundAt`, `solidAt`), zombíci (model z kloubů, AI, kousání bloků, navigace `nav*` – Dijkstra kolem hráče, cena = čas chůze + prokousání bloků), šípy, částice, ruka a nástroje ve výhledu |
| `05-animals-xp-map.js` | jeleni a králíci, XP/úrovně/dovednosti (`perks`), mapa s odhalováním, okolní zvuky a kroky |
| `06-fx-weather-assets.js` | PBR materiály s normálovými mapami (`std()`), post-processing (barvy, vinětace, zrnění), počasí, krev, vlastní textury a zvuky (IndexedDB + složka `assets/`) |
| `07-game.js` | syntetické zvuky `sfx()`, inventář a výroba, interakce (E), kladivo, čas a obloha, HUD, ovládání, ukládání (`localStorage`, klíč `pustina-save-v5`), hlavní smyčka |
| `08-build.js` | **stavění ve stylu Wardogs**: stavební tábor (zóna `CAMP_R` 14 m, zásoby materiálu, panel `#camp`), kolo staveb (Q s kladivem, `#wheel`), šablony `PREFABS`, náhled (duch) s přichytáváním na konce zdí a dorovnáním svahu, staveniště z lešení (`SCAF`) dostavované kladivem (`buildHit`, cena `BCOST`, pracnost `BWORK`), rozebírání (vrací 50 %), ukládání `bd` |

Svět: 384 × 384 m (`WC`=24 kusů po 16 m). Městečko uprostřed, 2–3 vesnice spojené silnicemi (`road()` – oblouk, vyhlazená výška, zářezy/náspy),
benzínka u silnice, farma s polem, 10 chatek; jména míst pro mapu v `pois`. Příroda je v oblastech 64×64 m (`REG`, `updRegions()` v `03`):
vzdálené oblasti za mlhou (`REG_FAR`) a mimo výhled se nekreslí, stíny vrhají jen oblasti u hráče, vzdálené balvany mají hrubší síť (`rock-lo`).

Při změně generátoru světa nebo formátu uložení zvyš klíč uložení (`SAVE_KEY`), jinak se staré hry rozbijí.

## Stavění (08-build.js)
- Kladiva mají úroveň `IT[..].hammer`: 1 kamenné (121), 2 železné (124), 3 stavební (125). Úroveň určuje, které šablony jdou postavit, a rychlost stavění i vylepšování.
- Šablona: `PREFABS.klíč = {n, tier, camp, w, follow, cells:grid([...řádky odspodu...], {znak:blok}), icon, d}`. `camp:1` = jen v zóně tábora, `follow:1` = každý sloupec kopíruje terén (drát, bodce), jinak se zeď dorovná výplní (až 2 bloky) nebo zapustí do svahu (1 blok).
- Nová stavba = položka v `PREFABS` + cena a pracnost bloku v `BCOST`/`BWORK` (a případně nový blok v `BLK` s texturou v `genTextures`). Kolo i panel tábora se doplní samy.
- Hotové stavby jsou obyčejné bloky; `builds` (Map id → {pf, c:[[index bloku, typ]], w, sx, sz, y, R}) a `cellBuild` (index → id) slouží jen k dostavění, přichytávání a rozebírání.
- Tábor je blok `CAMP`; když ho zničí zombíci, zásoby zmizí (`campRemoved`), když ho hráč vytěží, vrátí se do batohu (`campRefund`).
- **Nájezd na tábor** (`campRaid()`): v noci, když je hráč do 24 m od tábora, dostane každý zombík cíl `z.goal` – 35 % (za krvavého měsíce 50 %) jde po táboře (`goal=2`), ostatní po hráči. Po táboře jdou podle druhého navigačního pole `navC` (stejný Dijkstra jako `nav`, zdroj = tábor, staví se mezi přestavbami `nav`); když je hráč blíž než 4 m, jdou po něm. Do táboru se prokousají jako do každého bloku (hp 60).
- Varování (`buildDamaged`, volá `damageBlock`): útok na tábor a blok stavby pod 60 % HP → hláška se světovou stranou od hráče (`dirFrom`).
- Hromadná oprava (`repairBuild`): levé tlačítko kladiva na hotové stavbě opraví až 3 nejpoškozenější bloky celé stavby (materiál `REPMAT`, z tábora a pak z batohu); jinak běžné `repairBlock`.
- Přichytávání: ve stejné ose navazuje za konec stavby, kolmo začíná vedle krajního bloku (roh do L).

## Modely (SDF)
- Modelová funkce vrací `SDF.model([{s:tvar,k:hladkost,tag:oblast,bone:kost,sub:odečíst}],{disp,dispMax})`. Registruje se `SDFQ.fn(fce)` a úloha `SDFQ.add(klíč,{fn,args,cell,opt})`;
  geometrie je pak v `SDFQ.get(klíč)` (až po `await models` při startu). Modelová funkce běží ve workeru – smí používat jen `THREE`, `SDF`, `vnoise3` a `SDFQ.consts`.
- Zombíci a jelen jsou `SkinnedMesh`: kosti mají stejnou hierarchii jako dřív (animace v `updZombies`/`updAnimals` se nemění), model je v A-póze kvůli vahám.
  V r128 nesmí skinovaná a obyčejná síť sdílet materiál (proto `zMat(...,true/false)`).
- Ruka a předmět v ruce se kreslí ve **druhém průchodu** (vrstva 1, vlastní hloubkový buffer) – `renderFrame()` v `06`. Nové předměty v ruce projdou `vmLayer()`.
- Náhled modelů zblízka: `python tools/models_preview.py` (sekce `ONLY=vm,zombie,animal,world`, `DETAIL=1` jen detaily ruky, `THREE_LOCAL=…` bez přístupu na cdnjs).

## Vlastní 3D modely (.glb)
- Petr dodává modely z Meshy (.glb, ~10 MB). Zmenši je `tools/optimize_glb.sh vstup.glb assets/models/<slot>.glb [ratio] [textura]`
  (cíl ~1–2 MB, desítky tisíc trojúhelníků) a ulož do `assets/models/`. Bez meshopt/draco – GLTFLoader (r128) je vložený z `src/vendor/`.
- Sloty jsou v `MSLOTS` (`06-fx-weather-assets.js`), načítá `loadModels()` při startu do `GLB[slot]` (vycentrovaná a zmenšená šablona).
  Kde model chybí, zůstává procedurální/SDF verze – proto vždy jen `if(GLB.x)…else původní kód`.
- Hotovo: `car` (vraky aut, `03-render.js`), `handgun` (ruka s pistolí v jednom modelu, `vmModel`; `pistol` = záloha bez ruky, soubor není), `axe`/`hammer`/`machete` (nástroje v ruce přes `glbTool()`),
  `hand` (pěst s rukávem v prázdné ruce i u nástrojů – násada prochází pěstí, `vmInit`/`setHandPose`), `walker`, `walker2`–`walker4` (varianty chodce, náhodně), `fat`, `feral` + `*_lod` (zombíci), `deer` + `deer_lod` (jelen).
- Meshy postavy nemají kostru: `glbSkinGeo(slot,segs,nb)` dopočítá váhy ke kostem hry z kapslí podle orientačních bodů `rig` v `MSLOTS`
  (zombík: rameno, kyčel, koleno, kotník, poloměry trupu; jelen: nohy, kořen krku, hlava, nos, paroží). Nový model postavy = změř body
  (řezy sítě po zmenšení) a doplň `rig`. Zombíci musí být v A-póze (paže ~35–40° od těla), čelem do +Z. Utržená hlava = `head.scale≈0`.

## Spolupráce s Gemini CLI
Gemini CLI je nainstalované (`gemini`). Používej ho jako **druhého člena týmu** pro tyto věci:

1. **Generování textur** (rozšíření nanobanana). Spouštěj neinteraktivně, např.:
   ```
   gemini --yolo -p "Pomocí nanobanana vygeneruj bezešvou opakovatelnou texturu: old dirty red brick wall with grey mortar, grime and water stains, seamless tileable texture, flat even lighting, no shadows, no objects, no text, photorealistic, square. Výsledek ulož."
   ```
   Výstup se uloží do `./nanobanana-output/`. Vyber nejlepší obrázek, zmenši ho na 512×512 a přesuň do
   `assets/textures/<slot>.png`. Platné sloty a výchozí prompty jsou v poli `ASLOTS` v `06-fx-weather-assets.js`
   (grass, dirt, rock, sand, asphalt, brick, plaster, planks, concrete, stonewall, steel, roof, floor, skin, cloth, bark).
   Po přidání textury se podívej na screenshot (viz Testování) a posuď, jestli textura sedí do hry.
2. **Druhý názor na návrh nebo kód**: `gemini -p "@src/04-entities.js Zhodnoť AI zombíků a navrhni 3 vylepšení ve stylu 7 Days to Die"`.
   Gemini výstup ber jako podklad, rozhoduješ ty – nic z něj nezapracovávej slepě.
3. **Herní obsah**: názvy, popisy předmětů, nápady na recepty a události.

Zvuky Gemini CLI generovat neumí – zvukové soubory dodá Petr nebo se stáhnou z freesound.org (licence CC0) do `assets/sounds/`
(sloty: groan, horde, ambDay, ambNight, rainS, music).

## Postup při každém zadání
1. Ujasni si požadavek; při větší změně napiš krátký plán.
2. Uprav `src/`, spusť `node build.js` (kontroluje i syntaxi).
3. Otestuj: `npm start` v pozadí a `python tools/smoke_test.py` – projdi screenshoty v `tools/out/` a chyby z konzole.
4. Shrň Petrovi, co se změnilo, co se nepodařilo ověřit a co doporučuješ dál.

## Zásady
- Styl: realistický, špinavý post-apo jako 7DTD. Žádné kostičkové/minecraftové prvky kromě stavebních bloků.
- Výkon: cílí na běžné herní PC. Instancuj, neplýtvej světly (počet světel ve scéně musí být stálý – mění se jen intenzita).
- Nepoužívej obrázky z internetu bez jasné licence; skutečné značky, loga ani postavy z jiných her ne.
