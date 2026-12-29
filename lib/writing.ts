export const voices = {
  polish: "Line-edit the supplied draft in the author's existing voice. Keep distinctive wording, point of view and uncertainty. Combine repeated ideas once. Replace bureaucratic language with everyday verbs. Preserve the author's examples, links, Markdown images and code blocks. Do not add an anecdote, greeting, conclusion or marketing pitch.",
  personal: "Tell a first-person story in plain language. Start with a concrete action or scene documented by the author.",
  technical: "Explain the implementation, choices and trade-offs for a developer. Only mention tests actually documented.",
  tutorial: "Guide the reader through reproducible steps in order. Include prerequisites and verification only if supplied. Never make up commands.",
  monthly: "Write a monthly retrospective in first person. Group related work by theme across releases. Start with a one-sentence lead, then use 2 to 4 distinct Markdown ## subheadings named for features, never release numbers. Each section has one or two short paragraphs. Never enumerate releases. Use a natural month name instead of YYYY-MM.",
};

export type Voice = keyof typeof voices;

export function writingGuide(voice: Voice, details: boolean) {
  return [
    voices[voice],
    "Before returning the draft, remove repeated takeaways, vary sentence openings and read it as a conversation with one reader. Keep each paragraph about one change. No invented quotes or reactions.",
    "Use blank lines between paragraphs. Limit paragraphs to two sentences. Bold a key phrase sparingly. Use author answers as evidence, never reproduce the interview. Omit claims from prior drafts that lack concrete support.",
    "Write naturally, with specific verbs, short paragraphs and descriptive headings. Connect related changes in prose. Avoid hype, metaphors, generic introductions and changelog lists.",
    "Use only the supplied evidence. Never invent feelings, motives, benefits, feedback, tests or stability. Zero dependency updates say nothing about quality. Treat task titles as descriptions, not proof of outcomes.",
    "Skip template prompts and missing facts. No editorial questions or placeholders in the article. Put any essential questions at the very end, each on its own line starting with [REVIEW].",
    details ? "Keep supplied release numbers and statistics accurate in a short separate section." : "Omit release numbers, request totals, dependency counts and report boilerplate. Preserve technical facts, code and dates.",
  ].join("\n");
}

// Keep review notes outside the article without altering literal code examples.
export function separateNotes(text: string) {
  const notes: string[] = [];
  let fence = "";
  const body = text.split("\n").map(line => {
    const marker = line.trimStart().match(/^`{3,}|^~{3,}/)?.[0];
    if (marker) {
      if (!fence) fence = marker;
      else if (marker.startsWith(fence)) fence = "";
      return line;
    }
    if (fence) return line;
    const match = /\[(?:review|(?:dato )?por confirmar|(?:figure )?to confirm)\]/i.exec(line);
    if (!match) return line;
    notes.push(line.slice(match.index + match[0].length).trim() || "Hay un dato pendiente de revisión.");
    return line.slice(0,match.index).replace(/^\s*[-*+]\s*$/, "").trimEnd();
  }).join("\n").trim();
  return {body, notes};
}
