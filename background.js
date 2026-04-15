const COOLDOWN_MS = 4000;
const lastNotifiedAtByTab = new Map();
const NOTIFICATION_PREFIX = "chatgpt-finish";

function focusSourceTab(tabId) {
  if (typeof tabId !== "number") {
    return;
  }

  chrome.tabs.get(tabId, (tab) => {
    if (chrome.runtime.lastError || !tab) {
      return;
    }

    chrome.windows.update(tab.windowId, { focused: true }, () => {
      chrome.tabs.update(tabId, { active: true });
    });
  });
}

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message?.type !== "CHATGPT_RESPONSE_COMPLETE") {
    return;
  }

  const tabId = sender.tab?.id;
  const now = Date.now();
  const lastNotifiedAt = typeof tabId === "number" ? lastNotifiedAtByTab.get(tabId) ?? 0 : 0;

  if (now - lastNotifiedAt < COOLDOWN_MS) {
    return;
  }

  if (typeof tabId === "number") {
    lastNotifiedAtByTab.set(tabId, now);
  }

  const notificationId = `${NOTIFICATION_PREFIX}-${tabId ?? "global"}-${now}`;
  const title = "ChatGPT \u5df2\u5b8c\u6210\u56de\u7b54";
  const messageText = message.message || "\u5f53\u524d\u5bf9\u8bdd\u7684\u56de\u590d\u5df2\u7ecf\u751f\u6210\u5b8c\u6210\u3002";

  chrome.notifications.create(notificationId, {
    type: "basic",
    iconUrl: chrome.runtime.getURL("icon.png"),
    title,
    message: messageText,
    priority: 2
  });

});

chrome.notifications.onClicked.addListener((notificationId) => {
  const match = notificationId.match(new RegExp(`^${NOTIFICATION_PREFIX}-(\\d+|global)-\\d+$`));
  const tabId = match?.[1] && match[1] !== "global" ? Number(match[1]) : undefined;

  focusSourceTab(tabId);
  chrome.notifications.clear(notificationId);
});
