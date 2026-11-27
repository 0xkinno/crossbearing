import { decide, RULES, type Fix, type Reading } from "@crossbearing/core";

/** Small fixed cases for the diagrams, decided by the same code as the product. */
export function sampleFix(kind: "one" | "fix" | "hat"): Fix {
  const reading = (bearing: "device" | "cloud", printedText: string): Reading => ({
    id: bearing,
    bearing,
    source: bearing === "device" ? "on_device" : "in_cloud",
    printedText,
    role: "expiry",
    abstained: false,
  });
  const readings =
    kind === "one" ? [reading("device", "06/2028")] : [reading("device", "06/2028"), reading("cloud", kind === "hat" ? "09/2028" : "JUN 2028")];
  return decide({ readings, rule: RULES.pyrotechnic, eta: "2026-11-29", today: "2026-11-27", marginDays: 30 });
}
