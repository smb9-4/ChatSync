// platformDetector.js
// Single source of truth for "which site am I on". Adding a new platform
// later just means: add a case here + a new extractors/<name>.js file.

function detectPlatform() {
  const host = location.hostname;
  if (host.includes("chatgpt.com") || host.includes("chat.openai.com")) return "chatgpt";
  if (host.includes("claude.ai")) return "claude";
  return "unknown";
}
