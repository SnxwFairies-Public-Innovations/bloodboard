#!/bin/sh
# Rebuild the Blood core to worker/blood_causal.wasm. Needs the `blood` compiler on PATH (or BLOOD=...)
# and wasm-ld. Pinned compiler used for the committed artifact: see worker/BLOOD_VERSION.txt.
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
BLOOD=${BLOOD:-blood}
cd "$here/core"
"$BLOOD" check
"$BLOOD" build causal.main -o "$here/worker/blood_causal.wasm" --cdylib --target wasm32-unknown-unknown
"$BLOOD" --version > "$here/worker/BLOOD_VERSION.txt"
echo "built $here/worker/blood_causal.wasm ($(wc -c < "$here/worker/blood_causal.wasm") bytes)"
