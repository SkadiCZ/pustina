#!/usr/bin/env bash
# Zmenší .glb z Meshy pro hru: svaří vrcholy, zjednoduší síť, textury na 1024 px a JPEG.
# Použití: tools/optimize_glb.sh vstup.glb assets/models/<slot>.glb [ratio=0.3] [texture=1024]
# Potřebuje Node.js (stáhne @gltf-transform/cli přes npx). Nepoužívá meshopt/draco – hra je načítá bez dekodérů.
set -euo pipefail
IN="$1"; OUT="$2"; RATIO="${3:-0.3}"; TEX="${4:-1024}"
T=$(mktemp -d); G="npx -y @gltf-transform/cli@4"
$G weld "$IN" "$T/a.glb"
$G simplify "$T/a.glb" "$T/b.glb" --ratio "$RATIO" --error 0.0008
$G resize "$T/b.glb" "$T/c.glb" --width "$TEX" --height "$TEX"
$G jpeg "$T/c.glb" "$OUT" --formats "*" --quality 88
rm -rf "$T"; ls -la "$OUT"
