export function normalizeSearchText(str: unknown): string {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[_./\\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wordSubsequenceScore(word: string, token: string): number {
  if (token.length < 2 || token.length > word.length) return -1;
  let ti = 0;
  let gapPenalty = 0;
  let lastIdx = -1;
  for (let wi = 0; wi < word.length && ti < token.length; wi++) {
    if (word[wi] === token[ti]) {
      if (lastIdx >= 0) gapPenalty += wi - lastIdx - 1;
      else gapPenalty += wi * 0.5;
      lastIdx = wi;
      ti++;
    }
  }
  if (ti < token.length) return -1;
  // Reject very sparse matches on short tokens (e.g. "ab" across a 20-char word)
  if (gapPenalty > token.length * 3) return -1;
  return Math.max(1, 20 - gapPenalty);
}

/**
 * Fragmented & fuzzy matcher:
 * - Accent- and separator-insensitive ("sefaz_se" == "sefaz se", "camara" == "Câmara")
 * - Splits query into tokens; every token must match somewhere in the haystack
 * - Prefers exact/prefix substring matches, falls back to in-word subsequence fuzzy match
 * Returns a positive score when matched, or 0 when not matched.
 */
export function fuzzyScore(haystack: unknown, query: unknown): number {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return 1;

  const normHay = normalizeSearchText(haystack);
  if (!normHay) return 0;

  const tokens = normQuery.split(" ").filter(Boolean);
  if (tokens.length === 0) return 1;

  let words: string[] | null = null;
  let totalScore = 0;

  for (const tok of tokens) {
    const idx = normHay.indexOf(tok);
    if (idx !== -1) {
      const isWordStart = idx === 0 || normHay[idx - 1] === " ";
      totalScore += isWordStart ? 100 : 70;
      continue;
    }

    if (!words) words = normHay.split(" ");
    let bestWordScore = -1;
    for (const w of words) {
      const s = wordSubsequenceScore(w, tok);
      if (s > bestWordScore) bestWordScore = s;
    }
    if (bestWordScore < 0) return 0;
    totalScore += bestWordScore;
  }

  // Slight bonus when the full query appears verbatim as a substring
  if (tokens.length > 1 && normHay.includes(normQuery)) {
    totalScore += 50;
  }

  return totalScore;
}

export function fuzzyMatch(haystack: unknown, query: unknown): boolean {
  return fuzzyScore(haystack, query) > 0;
}
