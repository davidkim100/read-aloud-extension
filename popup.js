const api = typeof browser !== "undefined" ? browser : chrome;

const voiceSelect = document.getElementById("voice");
const rate = document.getElementById("rate");
const pitch = document.getElementById("pitch");
const rateVal = document.getElementById("rateVal");
const pitchVal = document.getElementById("pitchVal");

// The list of system voices loads asynchronously, so populate it now and on change.
function populateVoices() {
  const current = voiceSelect.value;
  voiceSelect.innerHTML = '<option value="">Default</option>';
  for (const v of speechSynthesis.getVoices()) {
    const opt = document.createElement("option");
    opt.value = v.name;
    opt.textContent = `${v.name} (${v.lang})`;
    voiceSelect.appendChild(opt);
  }
  voiceSelect.value = current;
}
populateVoices();
speechSynthesis.onvoiceschanged = populateVoices;

// Load saved settings into the controls.
(async function load() {
  const s = await api.storage.local.get({ rate: 1, pitch: 1, voice: "" });
  rate.value = s.rate;
  pitch.value = s.pitch;
  voiceSelect.value = s.voice;
  rateVal.textContent = s.rate;
  pitchVal.textContent = s.pitch;
})();

// Persist any change so the content script picks it up next time it speaks.
function save() {
  rateVal.textContent = rate.value;
  pitchVal.textContent = pitch.value;
  api.storage.local.set({
    rate: parseFloat(rate.value),
    pitch: parseFloat(pitch.value),
    voice: voiceSelect.value
  });
}
rate.addEventListener("input", save);
pitch.addEventListener("input", save);
voiceSelect.addEventListener("change", save);

// Buttons forward commands to the active tab's content script.
async function sendToActiveTab(command) {
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  if (tab) api.tabs.sendMessage(tab.id, { command });
}

document.getElementById("read").addEventListener("click", () => {
  sendToActiveTab("read-selection");
  window.close();
});
document.getElementById("stop").addEventListener("click", () => sendToActiveTab("stop"));
