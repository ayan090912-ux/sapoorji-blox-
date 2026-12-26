#!/bin/bash
# From source: set PY to the Python environment with requirements.txt. Nothing installed here.
set -eu
cd "$(dirname "$0")"
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
PY="${PY:-python3}"
"$PY" src/materials.py
"$BLENDER" -b -t 6 --factory-startup --python-exit-code 1 -P src/build.py
"$BLENDER" -b results/T_-9_10.blend -t 6 --python-exit-code 1 -P src/qa.py
"$BLENDER" -b -t 6 --factory-startup --python-exit-code 1 -P src/reimport.py
node viewer/bundle.cjs
if [ "${1:-}" = "--renders" ]; then
 for view in top aerial walk;do "$BLENDER" -b results/T_-9_10.blend -t 6 --python-exit-code 1 -P src/render.py -- "$view"; done
fi
