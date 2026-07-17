// extractors/chatgpt.js
// Knows how to read ChatGPT's DOM, and nothing else. Returns messages in the
// common format: [{ role: "user" | "assistant", text: "..." }, ...]

const ChatGPTExtractor = {
  platform: "chatgpt",
  selectors: {
    turn: "[data-message-author-role]"
  },

  async extract() {
    for (let attempt = 0; attempt < 20; attempt++) {
      const nodes = document.querySelectorAll(this.selectors.turn);

      if (nodes.length > 0) {
        const messages = [];
        nodes.forEach((node) => {
          const role = node.getAttribute("data-message-author-role");
          let text = (node.innerText || "").trim();
          text = text.replace(/^(chatgpt said:|you said:)\s*/i, "");
          if (!role || !text || csIsNoise(text)) return;
          messages.push({ role: role === "assistant" ? "assistant" : "user", text });
        });
        if (messages.length) return messages;
      }

      await new Promise((r) => setTimeout(r, 300));
    }
    return [];
  }
};
