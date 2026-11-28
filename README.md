# Pustina: 7 nocí

3D survival ve stylu 7 Days to Die, běží v prohlížeči. Vývoj přes Claude Code v terminálu, grafické podklady přes Gemini CLI.

## 1. Co nainstalovat (jednou)
1. **Node.js 20+** – https://nodejs.org (Gemini CLI ho potřebuje, build hry taky).
2. **Git** – na Windows Git for Windows (Claude Code pak umí používat bash).
3. **Claude Code**
   - Windows PowerShell: `irm https://claude.ai/install.ps1 | iex`
   - macOS / Linux / WSL: `curl -fsSL https://claude.ai/install.sh | bash`
   - kontrola: `claude --version` (při prvním spuštění se přihlásíš svým účtem Claude)
4. **Gemini CLI**: `npm install -g @google/gemini-cli` a pak jednou spusť `gemini` a přihlas se Google účtem.
5. **Generování obrázků v Gemini CLI** (rozšíření Nano Banana):
   `gemini extensions install https://github.com/gemini-cli-extensions/nanobanana`
   Rozšíření potřebuje API klíč z Google AI Studio (https://aistudio.google.com/apikey) v proměnné
   `NANOBANANA_GEMINI_API_KEY` (nebo `GEMINI_API_KEY`). Generování obrázků přes API může být zpoplatněné – zkontroluj si limity.
6. (volitelně, pro automatické testy) Python + `pip install playwright` + `python -m playwright install chromium`

## 2. Spuštění
```
cd pustina
git init && git add . && git commit -m "Pustina v0.4"   # doporučeno – Claude pak může bezpečně dělat změny
npm start                                                # hra na http://localhost:8080
```

## 3. Práce s Claude + Gemini
V jiném terminálu ve složce projektu spusť `claude` a piš požadavky česky, např.:
- „Vygeneruj přes Gemini nové textury cihel, omítky a asfaltu a zapoj je do hry."
- „Přidej do města benzínku s bednami a vrakem cisterny."
- „Nech Gemini zhodnotit AI zombíků a zapracuj to, co dává smysl."

Claude si přečte `CLAUDE.md` (popis projektu a pravidla spolupráce s Gemini), upraví kód v `src/`, přestaví hru
a otestuje ji. Gemini volá sám přes `gemini -p "…"`.

## Struktura
- `src/` – zdrojový kód (skládá se do `index.html` příkazem `node build.js`, průběžně `npm run watch`)
- `assets/textures`, `assets/sounds` – vlastní textury a zvuky (přepíšou ty generované)
- `tools/smoke_test.py` – rychlý test se screenshoty do `tools/out/`
- `index.html` – hotová hra (jde nahrát i na Raspberry Pi / web hosting spolu se složkou `assets/`)

Ladicí režim: http://localhost:8080/#dev (v konzoli prohlížeče je pak objekt `dev`).

## Provoz na Raspberry Pi (pustina.neonbay.eu)
- Web: nginx na portu 8090 servíruje `/srv/pustina` (konfigurace v `deploy/nginx-pustina.conf`), Cloudflare tunel `neonbay` → `localhost:8090`.
- Žebříček: `server/server.js` (Node.js bez závislostí) na `127.0.0.1:8091` jako služba `pustina-api` (`deploy/pustina-api.service`),
  data v `/srv/pustina-data` (mimo repozitář). Při změně `server.js` se služba sama restartuje.
- Aktualizace: cron každou minutu `git pull` v `/srv/pustina`.
- Lokální vývoj se žebříčkem: `node server/server.js` + `npm start` (serve.js přeposílá `/api/` na port 8091).
