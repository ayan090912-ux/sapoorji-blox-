#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export UE="${UE:-/Users/Shared/Epic Games/UE_5.9}"
editor="$UE/Engine/Binaries/Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor"
if [[ ! -x "$editor" ]]; then
  echo "Unreal Editor 5.9 is missing. Set UE to the UE_5.9 folder and retry."
  exit 1
fi
python3 Tools/provision.py
project="$PWD/Shukhobrishti.uproject"
module=Binaries/Mac/libUnrealEditor-Shukhobrishti.dylib
if [[ ! -f "$module" || "$project" -nt "$module" || -n "$(find Source -type f -newer "$module" -print -quit)" ]]; then
  "$UE/Engine/Build/BatchFiles/Mac/Build.sh" ShukhobrishtiEditor Mac Development -Project="$project" -architecture=arm64 -NoHotReloadFromIDE -MaxParallelActions=5
fi
metal=$(xcodebuild -showComponent MetalToolchain 2>/dev/null | awk '/Identifier:/ {print $NF; exit}')
if [[ -n "$metal" ]]; then export TOOLCHAINS="$metal"; fi
if ! xcrun --find metal >/dev/null 2>&1; then
  echo "Install Metal with xcodebuild -downloadComponent MetalToolchain and retry."
  exit 1
fi
exec "$editor" "$project" -NoSplash "$@"
