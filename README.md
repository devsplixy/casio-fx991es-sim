<h1><img src="assets/app.ico" width="24" height="24"> CASIO FX-991ES PLUS Simulator</h1>

<img src="docs/calculator.png?v=2" width="379" height="568">

Windows simulator of the CASIO fx-991ES PLUS (2nd Edition).

This is a simulation, not an emulator. It contains no ROM or firmware; the calculator functions were written in code. You must own the physical calculator to use it.

The engine is built in `JavaScript`, and the software is packaged using `Rust`.

⚠️ This project is not affiliated with, endorsed by, or sponsored by CASIO in any way.

## Requirements

- Windows 10 or 11
- <a href="https://developer.microsoft.com/en-us/microsoft-edge/webview2">WebView2 Runtime</a>

## Releases

- `fx991es-sim-setup.exe`
- `fx991es-sim-portable.zip`

## Controls

- Numbers and Numpad-Numbers both work.
- `ON` to turn the calculator on, `SHIFT` + `AC` closes the calculator.
- Arrow keys work.
- You can change the size and contrast in `SHIFT` + `SETUP`.
- You can drag the calculator around the screen.
- When you close the app, it does not leave WebView2 or runtime files behind.

## Testing note

Some checks were done with a real calculator before, most of the features have been tested and confirmed to work as expected.

## Build from source

```powershell
cargo build --release
cargo build --release --features installed
```
