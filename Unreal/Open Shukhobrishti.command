#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export UE="${UE:-/Users/Shared/Epic Games/UE_5.9}"
app="$UE/Engine/Binaries/Mac/UnrealEditor.app"
editor="$app/Contents/MacOS/UnrealEditor"
project="$PWD/Shukhobrishti.uproject"
module=Binaries/Mac/libUnrealEditor-Shukhobrishti.dylib
fail() { print -u2 -- "$1"; exit 1; }
[[ -x "$editor" ]] || fail "Install Unreal Engine 5.9 with Templates and Feature Packs. If installed elsewhere, set UE to the UE_5.9 directory."
[[ -f "$project" && -f Content/NewTown/Shukhobrishti.umap ]] || fail "Extract the entire repository before starting the game. Keep this launcher in the Unreal folder."
[[ "$(uname -m)" == arm64 ]] || fail "This launcher targets Apple silicon. Use an arm64 Terminal on this Mac."
command -v python3 >/dev/null || fail "Install Python 3 and Xcode before launching."
xcodebuild -version >/dev/null || fail "Open Xcode and complete its first-run setup, then try again."
metal=$(xcodebuild -showComponent MetalToolchain 2>/dev/null | awk '/Identifier:/ {print $NF; exit}')
if [[ -n "$metal" ]]; then
  TOOLCHAINS="$metal" xcrun --find metal >/dev/null 2>&1 || fail "Metal is unavailable. Run xcodebuild -downloadComponent MetalToolchain and retry."
else
  xcrun --find metal >/dev/null 2>&1 || fail "Run xcodebuild -downloadComponent MetalToolchain and retry."
fi
print 'Preparing local character and vehicle assets…'
python3 Tools/provision.py
if [[ ! -f "$module" || ! -f Binaries/Mac/UnrealEditor.modules || "$project" -nt "$module" || -n "$(find Source -type f -newer "$module" -print -quit)" ]]; then
  print 'Building Shukhobrishti. The first build can take several minutes.'
  "$UE/Engine/Build/BatchFiles/Mac/Build.sh" ShukhobrishtiEditor Mac Development -Project="$project" -architecture=arm64 -NoHotReloadFromIDE -MaxParallelActions=5
fi
if [[ -n "$metal" ]]; then export TOOLCHAINS="$metal"; fi
if [[ "${1:-}" == --check ]]; then
  print 'Ready. Unreal, Metal, local assets and the game module are available.'
  exit 0
fi
if [[ "${1:-}" == --play-window ]]; then
  mkdir -p Saved/Logs
  log="$PWD/Saved/Logs/Play.log"
  if [[ -f "$log" ]]; then
    mv "$log" "$PWD/Saved/Logs/Play-$(date +%Y%m%d-%H%M%S)-$$.log"
  fi
  args=()
  if [[ -n "$metal" ]]; then args+=(--env "TOOLCHAINS=$metal"); fi
  print 'Opening the game. First launch can take a few minutes while shaders compile.'
  print "Startup log is in $log"
  /usr/bin/open -n "${args[@]}" "$app" --args "$project" -game -windowed -ResX=1280 -ResY=720 -ForceRes -NoP4 "-abslog=$log"
  for ((n=0; n<240; n++)); do
    if [[ -s "$log" ]]; then
      if grep -q 'TOWN possessed' "$log"; then
        print 'Ready. Select the game window. Click inside it, then use WASD to walk. Press 4 and E to drive.'
        exit 0
      fi
      if grep -Eq 'Fatal error:|LogExit: Exiting|Engine exit requested' "$log"; then
        tail -n 15 "$log"
        fail "Unreal exited before the character appeared. See $log"
      fi
    fi
    sleep 1
  done
  fail "Still waiting for Unreal. Check the game window and $log before retrying."
fi
exec "$editor" "$project" -NoSplash "$@"
