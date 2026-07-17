# ChatSync

**Summarize any AI conversation. Continue it anywhere.**

ChatSync is a browser extension that reads your ChatGPT or Claude conversation, compresses it into a structured "continuation pack," and copies it to your clipboard — ready to paste into any other LLM so you never have to re-explain context from scratch.

---

## 1. Problem Statement

AI conversations are trapped inside the platform they started on.

- **Context doesn't travel.** If you start a debugging session in ChatGPT and want a second opinion from Claude, you either re-explain everything by hand or paste the entire raw chat log — most of which is filler.
- **Long chats become unusable.** Past a certain length, you can't feasibly copy-paste the whole thread into a new session; token limits and signal-to-noise both work against you.
- **Existing "summarizer" tools summarize content, not state.** They compress *what was said* into a paragraph, but lose *what actually needs to happen next* — open questions, decisions already made, the current ask. The receiving LLM ends up "not getting it" even after reading the summary.
- **Every platform has a different DOM.** A tool built for ChatGPT's markup breaks instantly on Claude, Gemini, or Grok, so most extensions only ever support one site.

## 2. Solution

ChatSync sits in your browser toolbar as a one-click popup. On supported platforms it:

1. Detects which AI platform you're on.
2. Extracts the full conversation into a common `{ role, text }` format, platform-specific quirks handled separately per site.
3. Runs it through a platform-agnostic summarizer that scores messages for importance, strips noise, removes duplicates, and reconstructs an **AI Continuation Pack** — a structured handoff document, not just a paragraph.
4. Copies the result straight to your clipboard, ready to paste into ChatGPT, Claude, Gemini, Grok, DeepSeek, or anywhere else.

Because the summarizer never touches the DOM directly, adding support for a new platform is just a new extractor file — the summarization logic doesn't change.

## 3. Features

**Core**
- 🔁 **Copy Continuation Pack** — a structured summary (objective, key facts, decisions, current state, recent context, current request) built specifically to hand off to another LLM.
- 📋 **Copy Raw Chat** — full deduplicated, noise-free transcript for when you want the whole conversation instead of a summary.
- 🌐 **Multi-platform** — currently supports ChatGPT and Claude, architected so new platforms drop in without touching existing code.
- 🚀 **Quick Launch** — one-click open ChatGPT, Claude, Gemini, Grok, or DeepSeek in a new tab.

**Under the hood**
- **Importance scoring** — messages are scored on length, code blocks, links, lists, tables, dates, filenames, etc., so the summary keeps what matters instead of the first/last message only.
- **Noise filtering** — strips UI chrome ("Copy", "Regenerate", "Show more"), git/log spam, and single-word acknowledgements ("ok", "thanks", "continue").
- **Deduplication** — exact-repeat messages are collapsed so the pack doesn't pad itself out.
- **Short-request context stitching** — a trailing "continue" or "do that" gets automatically linked back to the last meaningful request so it doesn't lose meaning out of context.
- **Decision detection** — flags sentences with decision language ("switched to", "instead of", "removed", "chose") into a dedicated `MAJOR DECISIONS` section.

**Design**
- Dark, techy, terminal-inspired UI with animated gradient accents and platform-branded hover glows — matches the "built by developers, for developers" feel of the tool itself.

## 4. Architecture

```
ChatSync/
├── manifest.json          # Extension config, permissions, content script registration
├── popup.html             # Toolbar popup UI
├── popup.js                # Popup logic — messages the content script, copies result to clipboard
├── styles.css              # Popup styling
├── content.js               # Orchestrator: picks extractor, runs summarizer, replies to popup
├── platformDetector.js      # Detects chatgpt.com / claude.ai from the current URL
├── summarizer.js            # Platform-agnostic: builds the Continuation Pack from messages[]
├── utils.js                  # Shared helpers: cleaning, scoring, noise filtering, dedupe
├── extractors/
│   ├── chatgpt.js            # Knows ChatGPT's DOM only
│   └── claude.js              # Knows Claude's DOM only
└── logo.png / icons/          # Extension icons
```

The summarizer only ever sees `[{ role: "user" | "assistant", text: "..." }]` — it has no idea which site the data came from. That separation is what makes adding a new platform a small, isolated change instead of a rewrite.

## 5. How to Install on Your PC (Unpacked Extension)

ChatSync isn't on the Chrome Web Store yet, so it's installed locally in **Developer Mode**. Takes about a minute.

### Step 1 — Unzip
Extract the `ai-chat-summarizer.zip` (or your ChatSync folder) somewhere permanent, e.g. `C:\Extensions\ChatSync` or `~/Extensions/ChatSync`. Don't delete this folder later — the browser loads the extension directly from it.

### Step 2 — Open your browser's extension page
- **Chrome / Edge / Brave:** go to `chrome://extensions` (or `edge://extensions`, `brave://extensions`)

### Step 3 — Enable Developer Mode
Toggle **Developer mode** on — it's usually a switch in the top-right corner of the extensions page.

### Step 4 — Load the extension
Click **Load unpacked**, then select the folder you unzipped in Step 1 (the one that directly contains `manifest.json`).

### Step 5 — Pin it
Click the puzzle-piece icon in your toolbar and pin **ChatSync** so it's always one click away.

### Step 6 — Use it
1. Open a conversation on **chatgpt.com** or **claude.ai**.
2. Click the ChatSync icon.
3. Click **Copy Continuation Pack** (or **Copy Raw Chat**).
4. Paste into ChatGPT, Claude, or any other LLM to continue where you left off.

> **Updating later:** if you replace any files in the folder (e.g. a new `styles.css`), go back to `chrome://extensions` and click the reload icon (⟳) on the ChatSync card — no need to remove and re-add it.

## 6. Permissions Used (and why)

| Permission | Why |
|---|---|
| `activeTab` | Read the current tab only when you click the extension — not in the background. |
| `scripting` | Inject the content script if the page was open before install/update. |
| `clipboardWrite` | Copy the generated pack/transcript to your clipboard. |
| `host_permissions` (chatgpt.com, claude.ai) | Required to read the conversation DOM on those two sites only. ChatSync doesn't run on any other site. |

ChatSync does not send your conversations anywhere — everything runs locally in your browser.

## 7. Roadmap

- Unresolved-question tracking (surface questions the AI asked that were never answered)
- Contradiction/decision-override detection ("switched from X to Y" resolves to the latest state)
- Code/artifact version tracking across a long thread
- Cross-session memory (save and search past continuation packs)
- Gemini, Grok, and DeepSeek extractors
- Adjustable summary length / token budget
