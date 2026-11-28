// Pustina – žebříček nejlepších přeživších.
// Bez závislostí (jen vestavěné moduly Node.js). Běží za nginx na 127.0.0.1:8091, nginx na něj posílá /api/.
// Data: $DATA_DIR/scores.json a runs.json (mimo git repozitář, aby je git pull nepřepsal).
// Při změně tohoto souboru (git pull) se proces sám ukončí a systemd ho spustí s novým kódem.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');

const PORT = +process.env.PORT || 8091;
const DATA = process.env.DATA_DIR || path.join(__dirname, '..', '..', 'pustina-data');
const DAY_LEN = +process.env.DAY_LEN || 480;               // délka herního dne v sekundách – musí odpovídat RANKED_DAY v 07-game.js
const MAX_RUNS_PER_HOUR = 40;      // ochrana proti spamu z jedné IP
const BEAT_MIN = process.env.BEAT_MIN_MS !== undefined ? +process.env.BEAT_MIN_MS : 10000;          // nejkratší rozestup průběžných hlášení jedné hry (ms)
const BEAT_CAP = 180;              // max. připsaný čas za jedno hlášení (s) – delší výpadek se nezapočítá
const KILL_RATE = 1.5;             // max. zabití za sekundu odehraného času (+ rezerva KILL_SLACK)
const KILL_SLACK = 30;
fs.mkdirSync(DATA, { recursive: true });

function load(name, def) { try { return JSON.parse(fs.readFileSync(path.join(DATA, name), 'utf8')); } catch (e) { return def; } }
function store(name, obj) { const f = path.join(DATA, name), tmp = f + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(obj)); fs.renameSync(tmp, f); }
let scores = load('scores.json', []);          // [{name,nights,score,kills,heads,moons,level,date}]
let runs = load('runs.json', {});              // id -> {start, ip, done, st:{play,credit,at,nights,kills,heads,moons}, flag}
let runsDirty = false;
setInterval(() => { if (runsDirty) { runsDirty = false; store('runs.json', runs); } }, 15000).unref();
const ipLog = new Map();                       // ip -> [timestamps]

const rankSort = (a, b) => b.nights - a.nights || b.score - a.score || a.date - b.date;
const top = (n = 10) => scores.slice(0, n).map(s => ({ name: s.name, nights: s.nights, score: s.score, kills: s.kills, date: s.date }));
function cleanName(n) {
  n = String(n || '').normalize('NFC').replace(/[\u0000-\u001f<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  return n.length >= 2 ? n : null;
}
function ipOf(req) { return String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(); }
function pruneRuns() { const lim = Date.now() - 14 * 864e5; for (const id in runs) if (runs[id].start < lim) delete runs[id]; }

// Ověření průběhu hry. Klient každých ~30 s hlásí odehraný čas a stav. Server připíše nejvýš tolik času, kolik
// skutečně uplynulo od minulého hlášení (a nejvýš BEAT_CAP), takže noci nejde „napočítat" čekáním se zavřenou hrou
// ani jedním velkým skokem. Zabití a noci nesmí klesat ani růst rychleji, než dovoluje odehraný čas.
function nums(b) {
  const f = v => Math.floor(+v);
  return { play: +b.play, nights: f(b.nights), kills: f(b.kills) || 0, heads: f(b.heads) || 0, moons: f(b.moons) || 0 };
}
function advance(run, b, now) {
  const st = run.st || (run.st = { play: 0, credit: 0, at: run.start, nights: 0, kills: 0, heads: 0, moons: 0 });
  const v = nums(b);
  if (!(v.play >= 0 && v.nights >= 0 && v.kills >= 0 && v.heads >= 0 && v.moons >= 0)) return 'Neplatná data.';
  const add = Math.max(0, Math.min(v.play - st.play, (now - st.at) / 1000, BEAT_CAP));
  const credit = st.credit + add;
  if (v.nights < st.nights || v.kills < st.kills || v.heads < st.heads || v.moons < st.moons) return 'Hodnoty klesly.';
  if (v.kills - st.kills > KILL_SLACK + add * KILL_RATE) return 'Příliš mnoho zabití za odehraný čas.';
  if (v.nights > 0 && v.nights * DAY_LEN * 0.85 > credit + Math.min(60, DAY_LEN * 0.1)) return 'Noci neodpovídají odehranému času.';
  Object.assign(st, { play: Math.max(st.play, v.play), credit, at: now, nights: v.nights, kills: v.kills, heads: v.heads, moons: v.moons });
  return null;
}

function send(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }
function body(req) {
  return new Promise((ok, bad) => { let d = ''; req.on('data', c => { d += c; if (d.length > 4096) { bad(new Error('too big')); req.destroy(); } }); req.on('end', () => { try { ok(d ? JSON.parse(d) : {}); } catch (e) { bad(e); } }); });
}

http.createServer(async (req, res) => {
  const url = req.url.split('?')[0].replace(/^\/api/, '');
  try {
    if (req.method === 'GET' && url === '/top') return send(res, 200, { top: top(10), total: scores.length });

    if (req.method === 'POST' && url === '/run') {           // začátek nového běhu
      const ip = ipOf(req), now = Date.now(), log = (ipLog.get(ip) || []).filter(t => now - t < 36e5);
      if (log.length >= MAX_RUNS_PER_HOUR) return send(res, 429, { error: 'Příliš mnoho nových her, zkus to později.' });
      log.push(now); ipLog.set(ip, log);
      const id = crypto.randomBytes(12).toString('hex');
      runs[id] = { start: now, ip }; pruneRuns(); store('runs.json', runs);
      return send(res, 200, { id, dayLen: DAY_LEN });
    }

    if (req.method === 'POST' && url === '/beat') {          // průběžné hlášení během hry
      const b = await body(req), run = runs[b.id], now = Date.now();
      if (!run || run.done) return send(res, 400, { error: 'Neznámá hra.' });
      if (run.st && now - run.st.at < BEAT_MIN) return send(res, 429, { error: 'Příliš časté hlášení.' });
      const err = advance(run, b, now);
      if (err && !run.flag) run.flag = err;
      runsDirty = true;
      return send(res, 200, { ok: true });
    }

    if (req.method === 'POST' && url === '/score') {         // konec běhu – zápis výsledku
      const b = await body(req), run = runs[b.id];
      if (!run) return send(res, 400, { error: 'Neznámá hra.' });
      if (run.done) return send(res, 409, { error: 'Výsledek už byl zapsán.' });
      const name = cleanName(b.name); if (!name) return send(res, 400, { error: 'Jméno musí mít 2–16 znaků.' });
      const nights = Math.floor(+b.nights), kills = Math.floor(+b.kills) || 0, heads = Math.floor(+b.heads) || 0, moons = Math.floor(+b.moons) || 0, level = Math.floor(+b.level) || 1;
      if (!(nights >= 0 && nights <= 500 && kills >= 0 && kills <= 20000 && heads <= kills && moons <= Math.floor(nights / 7) + 1))
        return send(res, 400, { error: 'Neplatný výsledek.' });
      // přežít N nocí trvá aspoň N herních dní reálného času (s rezervou 15 %)
      const elapsed = (Date.now() - run.start) / 1000;
      if (nights > 0 && elapsed < nights * DAY_LEN * 0.85) return send(res, 400, { error: 'Výsledek neodpovídá délce hry.' });
      if (run.flag) return send(res, 400, { error: 'Výsledek neodpovídá průběhu hry (' + run.flag + ')' });
      const err = advance(run, b, Date.now());
      if (err) { run.flag = err; runsDirty = true; return send(res, 400, { error: 'Výsledek neodpovídá průběhu hry (' + err + ')' }); }
      const score = nights * 1000 + moons * 3000 + kills * 10 + heads * 5;   // stejný vzorec jako ve hře
      run.done = true; store('runs.json', runs);
      const entry = { name, nights, score, kills, heads, moons, level, date: Date.now() };
      scores.push(entry); scores.sort(rankSort); scores = scores.slice(0, 1000); store('scores.json', scores);
      const rank = scores.indexOf(entry) + 1;
      return send(res, 200, { rank: rank || null, score, top: top(10), total: scores.length });
    }
    send(res, 404, { error: 'Nenalezeno' });
  } catch (e) { send(res, 400, { error: 'Chybný požadavek.' }); }
}).listen(PORT, '127.0.0.1', () => console.log(`Pustina API na 127.0.0.1:${PORT}, data v ${DATA}`));

fs.watchFile(__filename, { interval: 5000 }, () => { console.log('server.js se změnil – restartuji'); process.exit(0); });
