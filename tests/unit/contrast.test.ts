import { describe, expect, it } from "vitest";

/** Mirrors the tokens in src/app/globals.css. Update both together. */
const T = {
  ivory: "#faf7f2",
  clay: "#f0dfd4",
  white: "#ffffff",
  ink: "#292524",
  taupe: "#75665d",
  taupeStrong: "#5f5047",
  terracottaStrong: "#9a4630",
  terracottaDeep: "#7f3825",
};

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const PAIRS: Array<[string, string, string]> = [
  ["ink on ivory", T.ink, T.ivory],
  ["ink on clay", T.ink, T.clay],
  ["ink on white", T.ink, T.white],
  ["terracotta-strong on ivory", T.terracottaStrong, T.ivory],
  ["terracotta-strong on clay", T.terracottaStrong, T.clay],
  ["terracotta-strong on white", T.terracottaStrong, T.white],
  ["terracotta-deep on ivory (hover)", T.terracottaDeep, T.ivory],
  ["terracotta-deep on clay (hover)", T.terracottaDeep, T.clay],
  ["white on terracotta-strong (primary button)", T.white, T.terracottaStrong],
  ["white on terracotta-deep (primary hover)", T.white, T.terracottaDeep],
  ["taupe on ivory", T.taupe, T.ivory],
  ["taupe on white", T.taupe, T.white],
  ["taupe-strong on ivory", T.taupeStrong, T.ivory],
  ["taupe-strong on clay", T.taupeStrong, T.clay],
  ["taupe-strong on white", T.taupeStrong, T.white],
];

describe("brand color contrast (WCAG AA, 4.5:1)", () => {
  it("computes known reference ratios", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrast("#777777", "#ffffff")).toBeGreaterThan(4.4);
    expect(contrast("#777777", "#ffffff")).toBeLessThan(4.6);
  });
  for (const [name, fg, bg] of PAIRS) {
    it(`${name}`, () => {
      expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
