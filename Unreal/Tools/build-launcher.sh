#!/bin/zsh
set -eu
cd "$(dirname "$0")/.."
mkdir -p Saved/Swift "Play New Town.app/Contents/MacOS"
xcrun swiftc -O -module-cache-path "$PWD/Saved/Swift" Tools/Launcher.swift -o "Play New Town.app/Contents/MacOS/Launch"
/usr/bin/codesign --force --sign - --timestamp=none "Play New Town.app"
/usr/bin/codesign --verify --strict "Play New Town.app"
