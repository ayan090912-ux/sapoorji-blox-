#!/bin/zsh
set -eu
cd "$(dirname "$0")"
exec "./Open Shukhobrishti.command" -game -windowed -ResX=1280 -ResY=720 "$@"
