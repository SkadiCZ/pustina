// Složí src/*.js do jednoho souboru index.html (hra je jeden HTML soubor).
// Použití: node build.js        (jednorázově)
//          node build.js --watch (přestaví při každé změně v src/)
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, 'src');
const ORDER = [
  '01-util-textures.js',     // pomocné funkce, šum, procedurální textury
  '01b-sdf.js',              // SDF modelování organických tvarů (ruka, zombíci, zvěř)
  '02-defs-world.js',        // bloky, předměty, recepty, ikony, generátor světa
  '03-render.js',            // renderer, obloha, terén (surface nets), bloky, stromy, dveře, světla
  '04-entities.js',          // fyzika, zombíci, šípy, částice, ruka a nástroje
  '05-animals-xp-map.js',    // zvěř, zkušenosti a dovednosti, mapa, atmosféra
  '06-fx-weather-assets.js', // PBR materiály, post-processing, počasí, krev, vlastní textury/zvuky
  '07-game.js',              // zvuk, inventář, interakce, čas, HUD, ovládání, ukládání, hlavní smyčka
  '08-build.js',             // stavění ve stylu Wardogs: tábor, kolo staveb, náhled, staveniště, rozebírání
];
function build() {
  const head = fs.readFileSync(path.join(SRC, 'head.html'), 'utf8');
  const js = ORDER.map(f => `/* ===== ${f} ===== */\n` + fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n');
  const out = head +
    '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>\n' +
    '<script>\n' + fs.readFileSync(path.join(SRC, 'vendor', 'GLTFLoader.js'), 'utf8') + '\n</script>\n' +   // načítání .glb modelů (Three r128)
    '<script>\n{\n' + js + '\n}\n</script>\n</body>\n</html>\n';
  try { new Function(js); } catch (e) { console.error('✗ Syntaktická chyba:', e.message); return false; }
  fs.writeFileSync(path.join(__dirname, 'index.html'), out);
  console.log(`✓ index.html (${(out.length / 1024).toFixed(0)} kB, ${out.split('\n').length} řádků)`);
  return true;
}
const ok = build();
if (process.argv.includes('--watch')) {
  let t = null;
  fs.watch(SRC, () => { clearTimeout(t); t = setTimeout(build, 150); });
  console.log('Sleduji src/ …');
} else if (!ok) process.exit(1);
