#!/bin/sh
# Ejecuta las pruebas con JavaScriptCore (incluido en macOS). Uso: sh tests/run.sh
cd "$(dirname "$0")/.."
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
CORE="src/i18n.js src/m3_tiempo/easing.js src/m1_parser/mathlib.js src/m1_parser/lexer.js src/m1_parser/parser.js src/m1_parser/compiler.js src/m1_parser/program.js src/m2_coordenadas/viewport.js src/m2_coordenadas/cellgrid.js src/m3_tiempo/clock.js src/m4_render/scene.js src/m4_render/matrix.js src/app/presets.js"
$JSC $CORE tests/test_m1.js && $JSC $CORE tests/test_all.js
