// summarizer.js
// This file never knows about ChatGPT, Claude, or any other site — it only
// deals in the common { role, text } message format. That's what makes it
// reusable for every future extractor.

const Summarizer = {
  generate(messages, platform) {
    const clean = csClean;
    const shorten = csShorten;

    const deduped = csDedupeMessages(messages).filter((m) => !csIsNoise(m.text));
    const userMessages = deduped.filter((m) => m.role === "user");
    const assistantMessages = deduped.filter((m) => m.role === "assistant");

    const lastUser = clean(userMessages.at(-1)?.text || "No user message found");
    const firstUser = clean(userMessages[0]?.text || "");

    // Short trailing requests ("continue", "do that") lose meaning on their
    // own — stitch in the previous meaningful request for context.
    let currentUserRequest = lastUser;
    if (lastUser.length < 30 && userMessages.length > 1) {
      const previousMeaningful = [...userMessages]
        .slice(0, -1)
        .reverse()
        .find((m) => clean(m.text).length > 50);
      if (previousMeaningful) {
        currentUserRequest = `${shorten(previousMeaningful.text, 200)} -> ${lastUser}`;
      }
    }

    const scoredAssistant = [...assistantMessages].sort(
      (a, b) => csImportanceScore(b.text) - csImportanceScore(a.text)
    );

    const keyFacts = scoredAssistant
      .filter((m) => clean(m.text).length > 80)
      .slice(0, 5)
      .map((m) => shorten(m.text, 160));

    const decisionPattern =
      /\b(decided|switch(?:ed)?|instead of|use[d]?\s|remov(?:ed|e)|replace[d]?|going with|final(?:ize|ized)?|chose|selected)\b/i;
    const majorDecisions = deduped
      .filter((m) => decisionPattern.test(m.text) && clean(m.text).length > 20)
      .slice(0, 6)
      .map((m) => shorten(m.text, 160));

    const currentState = clean(assistantMessages.at(-1)?.text || "No assistant response yet");

    const recentContext = deduped
      .slice(-8)
      .map((m) => `${m.role.toUpperCase()}: ${shorten(m.text, 220)}`)
      .join("\n");

    const topic = shorten(firstUser || lastUser, 80) || "Conversation Continuation";

    return `
=== AI CONTINUATION PACK ===

PLATFORM:
${platform}

TOPIC:
${topic}

INITIAL OBJECTIVE:
${shorten(firstUser, 240) || "Not detected"}

KEY FACTS:
${keyFacts.length ? [...new Set(keyFacts)].map((f) => `- ${f}`).join("\n") : "- None detected"}

MAJOR DECISIONS:
${majorDecisions.length ? [...new Set(majorDecisions)].map((d) => `- ${d}`).join("\n") : "- None detected"}

CURRENT STATE:
${shorten(currentState, 300)}

RECENT CONTEXT:
${recentContext}

CURRENT USER REQUEST:
${currentUserRequest}

INSTRUCTION:
Continue naturally from the current user request.
Preserve all previous context, assumptions, and decisions above.
Do not repeat explanations already covered.
`.trim();
  },

  generateRaw(messages) {
    return csDedupeMessages(messages)
      .filter((m) => !csIsNoise(m.text))
      .map((m) => `${m.role.toUpperCase()}: ${csClean(m.text)}`)
      .join("\n\n");
  }
};
