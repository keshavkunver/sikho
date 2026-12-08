// Minimal typing for the fontkit calls used by the PDF glyph-coverage check.
declare module "fontkit" {
  interface Font {
    hasGlyphForCodePoint(codePoint: number): boolean;
  }
  export function openSync(path: string): Font;
}
