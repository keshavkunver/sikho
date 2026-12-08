import type { CSSProperties } from "react";
import { Noto_Naskh_Arabic, Noto_Nastaliq_Urdu, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Gurmukhi } from "next/font/google";

/**
 * Native-script fonts, loaded only for the language route (imported by the
 * language page, never by the root layout). Lean approach: next/font emits one
 * @font-face per font with unicode-range, so the browser downloads a file only
 * when text in that script is on screen, and `preload: false` keeps them out of
 * the critical path. Other scripts fall back to the Noto stack in globals.css.
 * Add a font here when a language in a new script is published.
 */
const devanagari = Noto_Sans_Devanagari({ display: "swap", preload: false, subsets: ["devanagari", "latin"], variable: "--font-noto-devanagari" });
const gurmukhi = Noto_Sans_Gurmukhi({ display: "swap", preload: false, subsets: ["gurmukhi", "latin"], variable: "--font-noto-gurmukhi" });
const bengali = Noto_Sans_Bengali({ display: "swap", preload: false, subsets: ["bengali", "latin"], variable: "--font-noto-bengali" });
const naskh = Noto_Naskh_Arabic({ display: "swap", preload: false, subsets: ["arabic", "latin"], variable: "--font-noto-naskh" });
const nastaliq = Noto_Nastaliq_Urdu({ display: "swap", preload: false, subsets: ["arabic", "latin"], variable: "--font-noto-nastaliq" });

const ALL_VARIABLE_CLASSES = [devanagari, gurmukhi, bengali, naskh, nastaliq].map((font) => font.variable).join(" ");

/** Which loaded font leads the native stack for a language. Null means use the CSS fallback stack. */
function leadingVariable(scriptCode: string, bcp47: string): string | null {
  if (bcp47 === "ur") return "--font-noto-nastaliq";
  switch (scriptCode) {
    case "Deva":
      return "--font-noto-devanagari";
    case "Guru":
      return "--font-noto-gurmukhi";
    case "Beng":
      return "--font-noto-bengali";
    case "Arab":
      return "--font-noto-naskh";
    default:
      return null;
  }
}

/**
 * Props for a wrapper element: the class declares the font variables, and the
 * inline style points `--font-native` (used by `.native`) at the right face.
 */
export function nativeFontProps(scriptCode: string, bcp47: string): { className: string; style?: CSSProperties } {
  const lead = leadingVariable(scriptCode, bcp47);
  return {
    className: ALL_VARIABLE_CLASSES,
    style: lead
      ? {
          "--font-native": `var(${lead}), "Noto Sans", ui-sans-serif, system-ui, sans-serif`,
        } as CSSProperties
      : undefined,
  };
}
