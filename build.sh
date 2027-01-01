#!/bin/sh
# Builds the whole site into dist/: first the page, then the dots for the browser.
set -e
cd "$(dirname "$0")"
# Blood borrows a linker for browser code. Rust already ships one.
: "${BLOOD_WASM_LD:=$(command -v wasm-ld || ls "$(rustc --print sysroot)"/lib/rustlib/*/bin/gcc-ld/wasm-ld)}"
export BLOOD_WASM_LD
blood run
blood build portfolio --release --target wasm32-unknown-unknown --emit cdylib -o dist/dots.wasm
