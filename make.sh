#!/usr/bin/env bash
# One command, whole production line:  ./make.sh ep001-elevator
set -euo pipefail; cd "$(dirname "$0")"; E="episodes/$1"; W="${WORKERS:-$(nproc)}"
python3 tools/voice.py "$E"; node engine/render.mjs "$E" --workers "$W"; python3 tools/sound.py "$E"; python3 tools/edit.py "$E"; python3 tools/qc.py "$E"
