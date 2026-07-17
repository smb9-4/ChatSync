// content.js
// Orchestrator only — no site-specific DOM knowledge lives here. It picks
// the right extractor via platformDetector.js, hands the result to
// summarizer.js, and answers messages sent from popup.js.

const CS_PLATFORM = detectPlatform();

function csGetExtractor() {
  if (CS_PLATFORM === "chatgpt") return ChatGPTExtractor;
  if (CS_PLATFORM === "claude") return ClaudeExtractor;
  return null;
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "ping") {
    sendResponse({ ok: true, platform: CS_PLATFORM });
    return true;
  }

  (async () => {
    const extractor = csGetExtractor();
    if (!extractor) {
      sendResponse({ error: "UNSUPPORTED_PLATFORM" });
      return;
    }

    const messages = await extractor.extract();
    if (!messages.length) {
      sendResponse({ error: "NO_MESSAGES_FOUND" });
      return;
    }

    if (request.action === "getSummary") {
      sendResponse({
        text: Summarizer.generate(messages, CS_PLATFORM),
        platform: CS_PLATFORM,
        count: messages.length
      });
    } else if (request.action === "getRaw") {
      sendResponse({
        text: Summarizer.generateRaw(messages),
        platform: CS_PLATFORM,
        count: messages.length
      });
    } else {
      sendResponse({ error: "UNKNOWN_ACTION" });
    }
  })();

  return true; // keep the message channel open for the async response
});
