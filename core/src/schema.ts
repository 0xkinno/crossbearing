/** One reading shape, two encodings: Chrome's responseConstraint and the cloud responseSchema. */
export const DATE_ROLES = [
  "next_service",
  "expiry",
  "manufacture",
  "last_service",
  "hydro_test",
  "unknown",
] as const;

export type DateRole = (typeof DATE_ROLES)[number];

export interface LabelReading {
  /** The date line exactly as printed, or "" when none is readable. */
  printedText: string;
  /** What the label says the date is, from words printed next to it. */
  role: DateRole;
  /** What the object appears to be. Free text, never used for a decision. */
  itemGuess: string;
  /** false means the model abstains. */
  readable: boolean;
}

export const READING_KEYS = ["printedText", "role", "itemGuess", "readable"] as const;

export const DEVICE_CONSTRAINT = {
  type: "object",
  properties: {
    printedText: { type: "string", maxLength: 60 },
    role: { type: "string", enum: [...DATE_ROLES] },
    itemGuess: { type: "string", maxLength: 40 },
    readable: { type: "boolean" },
  },
  required: [...READING_KEYS],
  additionalProperties: false,
};

/** Parses a model response. Anything malformed is an abstention, never a guess. */
export function parseModelReading(raw: string): LabelReading {
  const abstain: LabelReading = { printedText: "", role: "unknown", itemGuess: "", readable: false };
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return abstain;
  let value: unknown;
  try {
    value = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return abstain;
  }
  if (typeof value !== "object" || value === null) return abstain;
  const v = value as Record<string, unknown>;
  if (typeof v.printedText !== "string" || typeof v.readable !== "boolean") return abstain;
  const role = (DATE_ROLES as readonly string[]).includes(v.role as string) ? (v.role as DateRole) : "unknown";
  const printedText = v.printedText.trim().slice(0, 60);
  const itemGuess = typeof v.itemGuess === "string" ? v.itemGuess.trim().slice(0, 40) : "";
  const readable = v.readable && printedText.length > 0;
  return { printedText: readable ? printedText : "", role, itemGuess, readable };
}
