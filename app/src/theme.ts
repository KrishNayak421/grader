// Every text/background pair below is checked against WCAG AA (4.5:1) in test/theme.test.ts.
export const colors = {
  bg: "#f3f4f6",
  card: "#ffffff",
  border: "#d1d5db",
  text: "#111827",
  muted: "#4b5563",
  primary: "#1d4ed8",
  onPrimary: "#ffffff",
  danger: "#7f1d1d",
  dangerBg: "#fee2e2",
  noticeText: "#78350f",
  noticeBg: "#fef3c7",
} as const;

export const radius = { card: 14, control: 10, chip: 999 } as const;

export type ChipKind = "missing" | "pending" | "late" | "graded";
export const chipColors: Record<ChipKind, { bg: string; fg: string; border: string; glyph: string }> = {
  missing: { bg: "#fee2e2", fg: "#7f1d1d", border: "#fca5a5", glyph: "✕" },
  pending: { bg: "#fef3c7", fg: "#78350f", border: "#fcd34d", glyph: "…" },
  late: { bg: "#ffedd5", fg: "#7c2d12", border: "#fdba74", glyph: "!" },
  graded: { bg: "#dcfce7", fg: "#14532d", border: "#86efac", glyph: "✓" },
};

/** Required pairs for the contrast test: [foreground, background, description] */
export const contrastPairs: [string, string, string][] = [
  [colors.text, colors.card, "text on card"],
  [colors.text, colors.bg, "text on screen"],
  [colors.muted, colors.card, "muted on card"],
  [colors.muted, colors.bg, "muted on screen"],
  [colors.primary, colors.card, "primary link/outline button on card"],
  [colors.primary, colors.bg, "primary on screen"],
  [colors.onPrimary, colors.primary, "primary button label"],
  [colors.danger, colors.dangerBg, "error banner"],
  [colors.noticeText, colors.noticeBg, "refresh notice"],
  ...Object.entries(chipColors).map(([k, c]) => [c.fg, c.bg, `${k} chip`] as [string, string, string]),
];
