document.addEventListener("DOMContentLoaded", () => {
  const statusEl = document.getElementById("status");

  const setStatus = (text, ok) => {
    statusEl.style.color = ok ? "#10b981" : "#ef4444"; // Cyber Green / Tech Red
    statusEl.textContent = text;
  };

  // --- QUICK LAUNCH LINKS ---
  document.querySelectorAll(".launch-link").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const destination = link.getAttribute("href");
      if (typeof chrome !== "undefined" && chrome.tabs) {
        chrome.tabs.create({ url: destination });
      } else {
        window.open(destination, "_blank");
      }
    });
  });

  // If the tab was already open before the extension was installed/updated,
  // the declarative content script from manifest.json won't be there yet.
  // Ping first; only inject manually if nothing answers.
  async function ensureContentScript(tabId) {
    try {
      await chrome.tabs.sendMessage(tabId, { action: "ping" });
    } catch {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: [
          "utils.js",
          "platformDetector.js",
          "extractors/chatgpt.js",
          "extractors/claude.js",
          "summarizer.js",
          "content.js"
        ]
      });
    }
  }

  async function runAction(action, successLabel) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) return setStatus("ERR: NO_ACTIVE_TAB", false);

      await ensureContentScript(tab.id);
      const response = await chrome.tabs.sendMessage(tab.id, { action });

      if (!response || response.error) {
        const code = response?.error || "UNKNOWN";
        const message =
          code === "UNSUPPORTED_PLATFORM"
            ? "ERR: OPEN CHATGPT OR CLAUDE"
            : code === "NO_MESSAGES_FOUND"
            ? "ERR: NO_CHAT_FOUND"
            : `ERR: ${code}`;
        setStatus(message, false);
        return;
      }

      await navigator.clipboard.writeText(response.text);
      setStatus(`${successLabel} (${response.count} msgs, ${response.platform})`, true);
    } catch (err) {
      console.error(err);
      setStatus("ERR: EXECUTION_EXCEPTION", false);
    }
  }

  document.getElementById("summaryBtn").addEventListener("click", () => {
    runAction("getSummary", "SUCCESS: PACK_COPIED");
  });

  document.getElementById("rawBtn").addEventListener("click", () => {
    runAction("getRaw", "SUCCESS: RAW_CHAT_COPIED");
  });
});
