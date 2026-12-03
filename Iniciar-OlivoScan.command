#!/bin/zsh
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  echo "Instala Node.js 24 y vuelve a abrir este archivo."
  read -k 1 "?Pulsa una tecla para cerrar."
  exit 1
fi
node scripts/launch.mjs "$@"
olivoscan_launch_exit_code=$?
if [ "$olivoscan_launch_exit_code" -ne 0 ] && [ "$olivoscan_launch_exit_code" -ne 130 ]; then
  read -k 1 "?Revisa el mensaje anterior. Pulsa una tecla para cerrar."
fi
exit "$olivoscan_launch_exit_code"
