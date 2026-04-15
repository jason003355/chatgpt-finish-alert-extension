(function () {
  const QUIET_MS = 1800;
  const POLL_MS = 500;
  const SUBMIT_DEBOUNCE_MS = 600;
  const STOP_KEYWORDS = ["stop", "\u505c\u6b62", "cancel"];
  const SEND_KEYWORDS = ["send", "\u53d1\u9001", "submit"];

  const state = {
    awaitingCompletion: false,
    sawGeneration: false,
    lastDomActivityAt: 0,
    lastSubmitAt: 0
  };

  function normalizeText(value) {
    return String(value || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function isEditable(element) {
    if (!(element instanceof HTMLElement)) {
      return false;
    }

    return (
      element.tagName === "TEXTAREA" ||
      element.isContentEditable ||
      (element.tagName === "INPUT" && element.getAttribute("type") === "text")
    );
  }

  function getEditableText(element) {
    if (!(element instanceof HTMLElement)) {
      return "";
    }

    if (element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement) {
      return element.value || "";
    }

    return element.innerText || element.textContent || "";
  }

  function isVisible(element) {
    if (!(element instanceof HTMLElement)) {
      return false;
    }

    const style = window.getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden";
  }

  function getButtonSignals(button) {
    return normalizeText(
      [
        button.innerText,
        button.textContent,
        button.getAttribute("aria-label"),
        button.getAttribute("title"),
        button.getAttribute("data-testid"),
        button.getAttribute("name")
      ]
        .filter(Boolean)
        .join(" ")
    );
  }

  function looksLikeStopButton(button) {
    const signals = getButtonSignals(button);
    return STOP_KEYWORDS.some((keyword) => signals.includes(keyword));
  }

  function looksLikeSendButton(button) {
    if (button.type === "submit") {
      return true;
    }

    const signals = getButtonSignals(button);
    return SEND_KEYWORDS.some((keyword) => signals.includes(keyword)) || signals.includes("send-button");
  }

  function hasDraftPrompt() {
    const editables = Array.from(document.querySelectorAll("textarea, input[type='text'], [contenteditable='true']"));
    return editables.some((element) => isVisible(element) && getEditableText(element).trim().length > 0);
  }

  function markPromptSubmitted() {
    const now = Date.now();

    if (now - state.lastSubmitAt < SUBMIT_DEBOUNCE_MS) {
      return;
    }

    state.awaitingCompletion = true;
    state.sawGeneration = false;
    state.lastDomActivityAt = now;
    state.lastSubmitAt = now;
  }

  function cancelCurrentWatch() {
    state.awaitingCompletion = false;
    state.sawGeneration = false;
    state.lastDomActivityAt = 0;
  }

  function isGeneratingNow() {
    const buttons = Array.from(document.querySelectorAll("button"));
    return buttons.some(looksLikeStopButton);
  }

  function sendFinishedNotification() {
    chrome.runtime.sendMessage({
      type: "CHATGPT_RESPONSE_COMPLETE",
      message: "\u4f60\u53ef\u4ee5\u56de\u5230 ChatGPT \u9875\u9762\u67e5\u770b\u5b8c\u6574\u56de\u590d\u3002"
    });
  }

  document.addEventListener(
    "submit",
    () => {
      if (hasDraftPrompt()) {
        markPromptSubmitted();
      }
    },
    true
  );

  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Enter" || event.shiftKey || event.isComposing) {
        return;
      }

      if (!isEditable(event.target)) {
        return;
      }

      if (!getEditableText(event.target).trim()) {
        return;
      }

      window.setTimeout(markPromptSubmitted, 0);
    },
    true
  );

  document.addEventListener(
    "click",
    (event) => {
      const button = event.target instanceof Element ? event.target.closest("button") : null;
      if (!button) {
        return;
      }

      if (looksLikeStopButton(button)) {
        cancelCurrentWatch();
        return;
      }

      if (looksLikeSendButton(button) && hasDraftPrompt()) {
        markPromptSubmitted();
      }
    },
    true
  );

  const observer = new MutationObserver(() => {
    if (!state.awaitingCompletion) {
      return;
    }

    state.lastDomActivityAt = Date.now();
  });

  function startObserverWhenReady() {
    if (!document.body) {
      window.setTimeout(startObserverWhenReady, 200);
      return;
    }

    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true
    });
  }

  function poll() {
    if (!state.awaitingCompletion) {
      return;
    }

    if (isGeneratingNow()) {
      state.sawGeneration = true;
      state.lastDomActivityAt = Date.now();
      return;
    }

    if (!state.sawGeneration) {
      return;
    }

    const now = Date.now();
    if (now - state.lastDomActivityAt < QUIET_MS) {
      return;
    }

    sendFinishedNotification();
    cancelCurrentWatch();
  }

  startObserverWhenReady();
  window.setInterval(poll, POLL_MS);
})();
