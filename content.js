// This script runs inside every page. It speaks text with the browser's built-in
// Web Speech API (window.speechSynthesis) and shows a floating toolbar near the
// selection with play / pause-resume / stop controls.
const api = typeof browser !== "undefined" ? browser : chrome;
const synth = window.speechSynthesis;

// ---------------------------------------------------------------------------
// Speech
// ---------------------------------------------------------------------------

let lastSelectionText = "";

async function getSettings() {
  const defaults = { rate: 1, pitch: 1, voice: "" };
  try {
    return { ...defaults, ...(await api.storage.local.get(defaults)) };
  } catch {
    return defaults;
  }
}

function isSpeaking() {
  return synth.speaking && !synth.paused;
}
function isPaused() {
  return synth.paused;
}

async function speak(text) {
  if (!text || !text.trim()) return;
  const settings = await getSettings();

  synth.cancel(); // interrupt anything already being read

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = settings.rate;
  utterance.pitch = settings.pitch;
  if (settings.voice) {
    const match = synth.getVoices().find((v) => v.name === settings.voice);
    if (match) utterance.voice = match;
  }

  // Keep the toolbar's buttons in sync with what the engine is actually doing.
  utterance.onstart = updateToolbar;
  utterance.onpause = updateToolbar;
  utterance.onresume = updateToolbar;
  utterance.onend = () => {
    updateToolbar();
    const sel = window.getSelection();
    if (!sel || !sel.toString().trim()) hideToolbar();
  };

  synth.speak(utterance);
}

function stop() {
  synth.cancel();
  updateToolbar();
}

// ---------------------------------------------------------------------------
// Floating toolbar (isolated in a shadow root so page CSS can't touch it)
// ---------------------------------------------------------------------------

let host, playBtn, stopBtn;

function ensureToolbar() {
  if (host || !document.body) return;

  host = document.createElement("div");
  host.style.all = "initial";
  host.style.position = "absolute";
  host.style.zIndex = "2147483647";
  host.style.display = "none";

  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = `
    .bar { display: inline-flex; gap: 2px; padding: 4px;
           background: #1c1b22; border-radius: 8px;
           box-shadow: 0 2px 10px rgba(0,0,0,.35);
           font-family: system-ui, sans-serif; }
    button { all: unset; cursor: pointer; color: #fff; font-size: 15px;
             line-height: 1; padding: 6px 10px; border-radius: 6px; }
    button:hover { background: rgba(255,255,255,.16); }
    button[hidden] { display: none; }
  `;
  shadow.appendChild(style);

  const bar = document.createElement("div");
  bar.className = "bar";
  // Pressing a button must not collapse the page's text selection.
  bar.addEventListener("mousedown", (e) => e.preventDefault());

  playBtn = document.createElement("button");
  playBtn.addEventListener("click", onPlayPause);

  stopBtn = document.createElement("button");
  stopBtn.textContent = "⏹";
  stopBtn.title = "Stop";
  stopBtn.addEventListener("click", stop);

  bar.append(playBtn, stopBtn);
  shadow.appendChild(bar);
  document.body.appendChild(host);
}

function positionToolbar(rect) {
  // rect is viewport-relative; convert to document coordinates.
  const top = rect.top + window.scrollY - 40; // sit just above the selection
  const left = rect.left + window.scrollX;
  host.style.top = `${Math.max(top, window.scrollY + 4)}px`;
  host.style.left = `${Math.max(left, window.scrollX + 4)}px`;
}

function updateToolbar() {
  if (!playBtn) return;
  if (isSpeaking()) {
    playBtn.textContent = "⏸";
    playBtn.title = "Pause";
    stopBtn.hidden = false;
  } else if (isPaused()) {
    playBtn.textContent = "▶";
    playBtn.title = "Resume";
    stopBtn.hidden = false;
  } else {
    playBtn.textContent = "▶";
    playBtn.title = "Read aloud";
    stopBtn.hidden = true;
  }
}

function showToolbar(rect) {
  ensureToolbar();
  if (!host) return;
  positionToolbar(rect);
  host.style.display = "block";
  updateToolbar();
}

function hideToolbar() {
  if (host) host.style.display = "none";
}

function onPlayPause() {
  if (isSpeaking()) {
    synth.pause();
  } else if (isPaused()) {
    synth.resume();
  } else {
    speak(lastSelectionText);
  }
  updateToolbar();
}

// Re-evaluate the selection after the user finishes selecting (mouse or keyboard).
function onSelectionMaybeChanged() {
  const sel = window.getSelection();
  const text = sel ? sel.toString().trim() : "";

  if (text) {
    lastSelectionText = text;
    showToolbar(sel.getRangeAt(0).getBoundingClientRect());
  } else if (!synth.speaking && !synth.paused) {
    // No selection and nothing playing — nothing to control.
    hideToolbar();
  }
  // If audio is still playing/paused with no selection, leave the toolbar up.
}

document.addEventListener("mouseup", () => setTimeout(onSelectionMaybeChanged, 10));
document.addEventListener("keyup", (e) => {
  if (e.shiftKey || e.key === "Escape") setTimeout(onSelectionMaybeChanged, 10);
});

// ---------------------------------------------------------------------------
// Messages from the background script (context menu / shortcuts) and popup
// ---------------------------------------------------------------------------

api.runtime.onMessage.addListener((message) => {
  if (message.command === "stop") {
    stop();
    return;
  }

  const sel = window.getSelection();
  const text =
    message.command === "read" ? message.text : sel ? sel.toString() : "";

  if (text && text.trim()) {
    lastSelectionText = text.trim();
    speak(text);
    // Surface the controls so the user can pause/stop what they just started.
    if (sel && sel.rangeCount) showToolbar(sel.getRangeAt(0).getBoundingClientRect());
  }
});

// Don't keep talking after the user navigates away.
window.addEventListener("beforeunload", () => synth.cancel());
