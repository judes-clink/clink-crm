export const STAGES = [
  { key: "cold_outreach", n: 1, label: "Cold outreach", short: "Cold", color: "#56B4E9" },
  { key: "warm_contact", n: 2, label: "Warm contact", short: "Warm", color: "#E69F00" },
  { key: "demo_pitch", n: 3, label: "Demo & first pitch", short: "Demo", color: "#CC79A7" },
  { key: "signed", n: 4, label: "Signed", short: "Signed", color: "#009E73" },
] as const;
// Okabe-Ito colours: distinguishable with the common types of colour blindness.
// Every segment also shows its number and label, so colour is never the only cue.

export type StageKey = (typeof STAGES)[number]["key"];

export const stageByKey = Object.fromEntries(STAGES.map((s) => [s.key, s])) as Record<
  StageKey,
  (typeof STAGES)[number]
>;
