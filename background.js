const STORAGE_KEY = "tabHistory";

async function getHistory() {
  const result = await chrome.storage.session.get(STORAGE_KEY);
  return result[STORAGE_KEY] || {};
}

async function setHistory(history) {
  await chrome.storage.session.set({ [STORAGE_KEY]: history });
}

chrome.tabs.onActivated.addListener(async ({ tabId, windowId }) => {
  const allHistory = await getHistory();
  const history = allHistory[windowId] ?? { current: null, previous: null };

  if (history.current !== tabId) {
    history.previous = history.current;
    history.current = tabId;
    allHistory[windowId] = history;
    await setHistory(allHistory);
  }
});

chrome.windows.onRemoved.addListener(async windowId => {
  const allHistory = await getHistory();
  delete allHistory[windowId];
  await setHistory(allHistory);
});

chrome.tabs.onRemoved.addListener(async (tabId, { windowId, isWindowClosing }) => {
  if (isWindowClosing) return;

  const allHistory = await getHistory();
  const history = allHistory[windowId];
  if (!history) return;

  if (history.current === tabId) history.current = null;
  if (history.previous === tabId) history.previous = null;
  await setHistory(allHistory);
});

chrome.commands.onCommand.addListener(async command => {
  if (command !== "switch-to-previous-tab") return;

  try {
    const window = await chrome.windows.getLastFocused();
    const allHistory = await getHistory();
    const history = allHistory[window.id];

    if (history?.previous) {
      await chrome.tabs.update(history.previous, { active: true });
    }
  } catch (error) {
    console.error("Failed to switch tab:", error);
  }
});
