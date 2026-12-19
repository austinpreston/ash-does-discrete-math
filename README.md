# Pokemon: Ash's Discrete Math Journey (macOS, universal)

Rust + Tauri 2 desktop app. The game (3D world, 300-question bank, KaTeX) lives in `dist/` and runs fully offline.

## Build on your Mac
```bash
xcode-select --install
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
rustup target add aarch64-apple-darwin x86_64-apple-darwin
cargo install tauri-cli --version "^2" --locked
cd PokemonAshMath
cargo tauri dev
cargo tauri build --target universal-apple-darwin   # one .dmg for Apple Silicon AND Intel
```
Output: `src-tauri/target/universal-apple-darwin/release/bundle/`. Unsigned app: right-click > Open the first time.

## No Mac handy?
Push this folder to GitHub and run Actions > "Build macOS (universal)"; download the .dmg artifact.

## Graphics
HDR + 4x MSAA, bloom, SSAO, ACES grading, vignette, grain, 4096 shadows, up to 2x pixel ratio, outlined and rim-lit characters, smoother models, per-district ambient particles (pollen, fireflies, snow, embers, sparks). Settings has toggles for post-processing and SSAO.

## Source
Readable parts are in `game-src/`; `dist/index.html` is them concatenated after Three.js (order: p1 head, bank, p2, p3, p4, p5a, p5b, p5c, p5f, p5d, p5e, p5g, p6, p7).
