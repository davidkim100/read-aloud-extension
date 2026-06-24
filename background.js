// Firefox exposes the WebExtension API as `browser`; fall back to `chrome` for portability.
const api = typeof browser !== "undefined" ? browser : chrome;

// Add a "Read aloud" item to the right-click menu, shown only when text is selected.
api.runtime.onInstalled.addListener(() => {
  api.contextMenus.create({
    id: "read-aloud",
    title: 'Read "%s" aloud',
    contexts: ["selection"]
  });
});

// When the menu item is clicked, hand the selected text to the content script to speak.
api.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "read-aloud" && info.selectionText) {
    api.tabs.sendMessage(tab.id, { command: "read", text: info.selectionText });
  }
});

// Keyboard shortcuts defined in manifest.json -> "commands".
api.commands.onCommand.addListener(async (command) => {
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  if (command === "read-selection") {
    api.tabs.sendMessage(tab.id, { command: "read-selection" });
  } else if (command === "stop-reading") {
    api.tabs.sendMessage(tab.id, { command: "stop" });
  }
});
