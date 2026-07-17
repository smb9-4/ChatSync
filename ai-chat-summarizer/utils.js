// utils.js
// Shared helpers used by platformDetector.js, every file in extractors/,
// and summarizer.js. Loaded first (see manifest.json) so its functions are
// available as globals to the scripts injected after it.

function csClean(text = "") {
  return text
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function csShorten(text = "", max = 180) {
  const clean = csClean(text);
  return clean.length > max ? clean.slice(0, max).trim() + "..." : clean;
}

// UI chrome / low-value strings we never want in a summary or raw export.
const CS_NOISE_PATTERNS = [
  /^(copy code|copy|edit|regenerate|retry|continue generating|show more|show less)$/i,
  /^(chatgpt said:|you said:)$/i,
  /^\d+\s*\/\s*\d+$/, // pagination like "2 / 5"
  /enumerating objects/i,
  /counting objects/i,
  /writing objects/i,
  /delta compression/i,
  /pack-reused/i,
  /remote: resolving/i,
  /^(thanks|thank you|thx|ok|okay|yes|yep|no|correct|got it|continue|sure|great|perfect)[.!]?$/i
];

function csIsNoise(text = "") {
  const t = csClean(text).toLowerCase();
  if (!t) return true;
  return CS_NOISE_PATTERNS.some((re) => re.test(t));
}

// Heuristic importance score (see PROJECT notes, Problem 5).
function csImportanceScore(text = "") {
  const t = csClean(text);
  let score = 0;
  if (t.length > 200) score += 2;
  if (t.length > 500) score += 1;
  if (/https?:\/\/|www\./i.test(t)) score += 2;
  if (/\d/.test(t)) score += 1;
  if (/```|=>|function\s|class\s|import\s|return\s|def\s|const\s|let\s/i.test(t)) score += 3;
  if (/^\s*\|.+\|\s*$/m.test(t)) score += 2; // markdown table row
  if (/^\d+\.\s|^[-•*]\s/m.test(t)) score += 2; // list
  if (/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}/i.test(t)) score += 1;
  if (/[\w-]+\.(js|py|json|html|css|txt|md|csv|xlsx|docx|pdf|java|cpp|ts|tsx|jsx)\b/i.test(t)) score += 1;
  if (/[=+\-*/%]/.test(t) && /\d/.test(t)) score += 1;
  return score;
}

// Removes exact-duplicate messages (repeated "thanks"/"ok"/etc. included
// via csIsNoise upstream, this catches true duplicates like re-sent text).
function csDedupeMessages(messages) {
  const seen = new Set();
  return messages.filter((m) => {
    const key = csClean(m.text).toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
