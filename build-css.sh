#!/bin/sh
# Sestaví assets/css/*.css z tříd použitých v HTML. Spusť po každé změně HTML.
set -e
cd "$(dirname "$0")"
for set in home pages admin; do
    printf '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n' |
        CSS_SET=$set npx --yes tailwindcss@3.4.17 -i - -o "assets/css/$set.css" --minify
done
