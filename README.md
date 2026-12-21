# Pokémon: Ash's Discrete Math Journey

A 3D Pokémon-style adventure where every attack is powered by a university-level discrete math question (counting, pigeonhole and Ramsey, recursion, probability, random variables, the probabilistic method). 300 questions, 6 gyms, 18 stars.

## Play

- **In your browser:** https://YOUR-USERNAME.github.io/YOUR-REPO/  (replace with your Pages link)
- **Mac app:** download the `.dmg` from the [latest release](../../releases/latest). Works on Apple Silicon and Intel (macOS 11+). The app is unsigned, so on first launch right-click it and choose Open.
- **Offline HTML:** download this repo as a ZIP, open the `dist` folder and double-click `index.html`.

Controls: WASD/arrows move, Shift runs, Q/E or mouse drag turns the camera, wheel zooms, F/Enter interacts, Esc menu.

## Build the Mac app yourself
```bash
rustup target add aarch64-apple-darwin x86_64-apple-darwin
cargo install tauri-cli --version "^2" --locked
cargo tauri build --target universal-apple-darwin
```

## Repo layout
- `dist/` the game (single `index.html` + bundled KaTeX), used by both the web and Mac versions
- `game-src/` readable source parts of the game
- `src-tauri/` Rust (Tauri 2) desktop wrapper
- `.github/workflows/` automatic web deploy and Mac build

Pokémon is a trademark of Nintendo/Game Freak/The Pokémon Company. This is an unofficial fan project for education, not affiliated with or endorsed by them.
