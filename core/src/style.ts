/** House style applied to every model-written sentence before a person sees it. */
export const BANNED_WORDS = [
  "revolutionary", "seamless", "cutting-edge", "world-class", "game-changing", "paradigm",
  "unleash", "empower", "supercharge", "military-grade", "zero-trust", "mathematically", "guaranteed",
];

export function houseStyle(text: string): string {
  let out = text
    .replace(/[\p{Extended_Pictographic}‍️]/gu, "")
    .replace(/(\d)\s*[–—]\s*(\d)/g, "$1 to $2")
    .replace(/\s*[–—]\s*/g, ", ");
  for (const word of BANNED_WORDS) out = out.replace(new RegExp(`\\b${word}(ly|s|ed)?\\b\\s?`, "gi"), "");
  return out.replace(/\s+/g, " ").replace(/\s+([,.])/g, "$1").trim();
}

/** A model sentence is used only if it states no number the facts do not contain. */
export function sentenceKeepsFacts(sentence: string, facts: string): boolean {
  const numbers: string[] = sentence.match(/\d+/g) ?? [];
  const known = new Set<string>(facts.match(/\d+/g) ?? []);
  return sentence.length > 0 && sentence.length <= 260 && numbers.every((n) => known.has(n));
}
