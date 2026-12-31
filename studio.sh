#!/bin/sh
# Arsevan Studio komutları, macOS ve Linux için. Nasıl kullanılacağı AGENTS.md dosyasında yazıyor. Programı açmak için bu klasörde npm start yaz.
KOK=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
# studio.cmd ile aynı koşul: bilgisayardaki Node.js 22.18 veya yenisi.
if ! node -e 'const [a,b]=process.versions.node.split(".");process.exit(a>22||(a==22&&b>17)?0:1)' >/dev/null 2>&1; then
  printf '%s\n' 'OLMADI: Bu bilgisayarda Node.js 22.18 veya yenisi bulunamadı. Kişiye söyle: "Bu program için bilgisayarında Node.js 22.18 veya yenisi kurulu olmalı. Kurunca bana '\''kurdum'\'' yaz." Cevabını bekle, sonra komutu yeniden çalıştır.' >&2
  exit 1
fi
exec node "$KOK/studio.mjs" "$@"
