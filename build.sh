#!/bin/sh
# Fabrique la version installable sur téléphone dans hanaso-github/
# Il faut : Node, Playwright avec Chromium, Python 3 avec « fonttools » et « brotli ».
set -e
cd "$(dirname "$0")"
G=hanaso-github
mkdir -p $G/vendor $G/fonts $G/icons src-fonts
[ -d node_modules ] || npm ci
B=https://raw.githubusercontent.com/google/fonts/main/ofl
for f in Regular Medium Bold ExtraBold; do
  [ -s src-fonts/$f.ttf ] || curl -sfo src-fonts/$f.ttf "$B/mplusrounded1c/MPLUSRounded1c-$f.ttf"
done
[ -s src-fonts/Lexend.ttf ] || curl -sfgo src-fonts/Lexend.ttf "$B/lexend/Lexend[wght].ttf"
cp node_modules/@fontsource/lexend/LICENSE $G/fonts/OFL-Lexend.txt
cp node_modules/@fontsource/m-plus-rounded-1c/LICENSE $G/fonts/OFL-MPLUSRounded1c.txt
cp node_modules/react/umd/react.production.min.js node_modules/react-dom/umd/react-dom.production.min.js \
   node_modules/lucide-react/dist/umd/lucide-react.min.js node_modules/htm/dist/htm.umd.js $G/vendor/
cp node_modules/@tailwindcss/browser/dist/index.global.js $G/vendor/tailwind.js
node icon.cjs
python3 build_github.py
echo "Prêt : $G/"
