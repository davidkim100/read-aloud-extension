# Read Aloud — Firefox extension

Select text on any web page and have it read out loud using the browser's
built-in text-to-speech. No account, API key, or network connection required.

## How to use it

Select any text and a small **floating toolbar** appears just above it:

- **▶** — start reading (becomes **⏸** to pause, then **▶** again to resume)
- **⏹** — stop

The toolbar stays put while audio plays, so you can pause even after clicking
away and losing the selection.

You can also start reading three other ways:

1. **Right-click** selected text → **Read "…" aloud**
2. Press **Ctrl+Shift+S** while text is selected
3. Click the toolbar icon → **Read selection**

Stop anywhere with **Ctrl+Shift+X** or the popup's **Stop** button. The popup
also lets you pick a voice and adjust rate and pitch (saved automatically).

## Load it in Firefox (temporary, for development)

1. Go to `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on…**
3. Select the `manifest.json` file in this folder

The extension stays loaded until you restart Firefox. Use the **Reload** button
in `about:debugging` after editing any file.

## How it works

| File            | Role                                                                 |
| --------------- | -------------------------------------------------------------------- |
| `manifest.json` | Declares permissions, scripts, the toolbar popup, and shortcuts.     |
| `background.js` | Creates the right-click menu and routes keyboard shortcuts.          |
| `content.js`    | Runs in the page; calls `speechSynthesis` to actually speak text.    |
| `popup.html/js` | Toolbar UI for voice/rate/pitch and quick read/stop buttons.         |

## Packaging for distribution

To share or self-install permanently, sign the add-on with Mozilla:

```
npm install -g web-ext
web-ext lint          # check for problems
web-ext sign --api-key=... --api-secret=...   # keys from addons.mozilla.org
```

`web-ext run` also launches a clean Firefox with the extension auto-loaded,
which is handy while developing.
