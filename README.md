# YouTube-focus-# YouTube Power Player & Focus Suite

A lightweight userscript that upgrades the YouTube web player with granular playback speeds, a 300% Web Audio volume booster, 1-click native-resolution screenshots, and a distraction-free Zen Mode.

**Author:** Sulayman Jahangir

---

## Features

* **Granular Playback Speed (0.25x – 4x):** Adjust video speed in `0.25x` increments or jump straight to `2x` and `3x` using the inline control bar or keyboard hotkeys.
* **300% Volume Booster:** Uses the Web Audio API (`GainNode`) to amplify quiet videos up to `200%` or `300%` without leaving the page.
* **Native HD Screenshots:** Captures the raw `<video>` frame at its full source resolution (1080p / 4K) without UI overlays or pause icons and downloads it directly as a `.png`.
* **Zen Focus Mode:** Hides recommended sidebars, comment sections, and Shorts shelves while centering the video player for distraction-free watching.
* **SPA-Aware:** Seamlessly persists across YouTube's single-page navigation without requiring manual reloads.

---

## Installation

1. Install a userscript manager extension in your browser:
   * [Tampermonkey](https://tampermonkey.net) (Chrome, Edge, Firefox, Safari)
   * [Violentmonkey](https://github.io) (Chrome, Edge, Firefox)
2. Open your userscript manager dashboard and click **Create a new script** (`+`).
3. Copy the contents of `youtube-power-player.user.js` from this repository and paste it into the editor.
4. Press `Ctrl + S` (or `Cmd + S` on macOS) to save.
5. Open any video on [YouTube](https://youtube.com) to see the control bar below the video title.

---

## Keyboard Shortcuts

All shortcuts automatically ignore keystrokes while you are typing in the search bar or comment boxes.

| Shortcut | Action |
| :--- | :--- |
| `[` | Decrease playback speed by `0.25x` |
| `]` | Increase playback speed by `0.25x` |
| `\` | Reset playback speed to `1.0x` |
| `Alt + Z` | Toggle **Zen Focus Mode** on/off |
| `Alt + S` | Capture and download a full-resolution **Screenshot** |

---

## License

MIT License — feel free to use, modify, and distribute.
