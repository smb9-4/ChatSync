// extractors/claude.js
// Knows how to read Claude.ai's DOM, and nothing else. Returns messages in
// the common format: [{ role: "user" | "assistant", text: "..." }, ...]
//
// MAINTENANCE NOTE: Claude.ai has no public/stable DOM contract, so these
// selectors are best-effort and may break if Claude ships a front-end
// redesign. If extraction stops finding messages: open devtools on
// claude.ai, inspect a user bubble and an assistant bubble, and update the
// `selectors` object below — the rest of the file doesn't need to change.

const ClaudeExtractor = {
  platform: "claude",
  selectors: {
    user: '[data-testid="user-message"]',
    assistant: '.font-claude-message, [data-testid="chat-message"] .prose'
  },

  async extract() {
    for (let attempt = 0; attempt < 20; attempt++) {
      const userNodes = document.querySelectorAll(this.selectors.user);
      const assistantNodes = document.querySelectorAll(this.selectors.assistant);

      if (userNodes.length || assistantNodes.length) {
        const tagged = [];
        userNodes.forEach((n) => tagged.push({ node: n, role: "user" }));
        assistantNodes.forEach((n) => tagged.push({ node: n, role: "assistant" }));

        // Nodes come from two separate querySelectorAll calls, so re-sort
        // them into document order to preserve the real conversation flow.
        tagged.sort((a, b) => {
          const pos = a.node.compareDocumentPosition(b.node);
          if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
          if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
          return 0;
        });

        const messages = [];
        tagged.forEach(({ node, role }) => {
          const text = (node.innerText || "").trim();
          if (!text || csIsNoise(text)) return;
          messages.push({ role, text });
        });

        if (messages.length) return messages;
      }

      await new Promise((r) => setTimeout(r, 300));
    }
    return [];
  }
};
