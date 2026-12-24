#!/bin/zsh
set -eu
cd "$(dirname "$0")"
if (( $# == 0 )); then
  exec /bin/zsh "./Open Shukhobrishti.command" --play-window
fi
if [[ "$1" == --check ]]; then
  exec /bin/zsh "./Open Shukhobrishti.command" --check
fi
# Capture and automated tests need a synchronous process with its original stdout.
exec /bin/zsh "./Open Shukhobrishti.command" -game -windowed -ResX=1280 -ResY=720 "$@"
