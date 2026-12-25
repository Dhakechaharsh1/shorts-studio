#!/usr/bin/env bash
# Gets a fresh machine ready to make episodes (free tools only).
set -euo pipefail; cd "$(dirname "$0")"; export STUDIO_MODELS="${STUDIO_MODELS:-$HOME/models}"
npm ci --silent; pip install -q -r requirements.txt 2>/dev/null || pip install -q --break-system-packages -r requirements.txt
mkdir -p "$STUDIO_MODELS"; for f in kokoro-v1.0.onnx voices-v1.0.bin; do [ -s "$STUDIO_MODELS/$f" ] || curl -sSfL -o "$STUDIO_MODELS/$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"; done
echo "studio ready"
