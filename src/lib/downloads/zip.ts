import { zipSync, strToU8, type Zippable } from "fflate";
import { toReadme, type ExportContext } from "./readme";

export interface ZipMember {
  fileName: string;
  bytes: Uint8Array;
}

/** Text of LICENSE-DATA.txt: the dataset license, attribution, and cited source licenses. */
export function toDataLicense({ language, dataset }: ExportContext): string {
  const { license, sources } = dataset.meta;
  const lines = [
    `License for the ${language.englishName} vocabulary data (version ${dataset.meta.version})`,
    "",
    `License: ${license.name} (${license.id})`,
    ...(license.url ? [`Full text: ${license.url}`] : []),
    "",
    "Attribution",
    license.attribution,
    "",
  ];
  if (sources.length > 0) {
    lines.push("Cited sources and their licenses", "");
    for (const source of sources) {
      lines.push(`- ${source.title}${source.url ? ` (${source.url})` : ""}. License: ${source.license}.${source.attribution ? ` ${source.attribution}` : ""}`);
    }
    lines.push("");
  }
  lines.push(
    "This license covers the data in this archive. The Sikho website code is licensed separately.",
    "",
  );
  return lines.join("\n");
}

export interface ZipInput {
  context: ExportContext;
  /** The data files to bundle (csv, tsv, xlsx, pdf, json). */
  members: ZipMember[];
  /** Text of the Open Font License, included when the PDF is bundled. */
  fontLicense?: string | null;
}

export function toZip({ context, members, fontLicense }: ZipInput): Uint8Array {
  // A fixed modification time keeps the archive byte-stable for the same data.
  const mtime = new Date(`${context.dataset.meta.lastUpdated}T00:00:00Z`);
  const archive: Zippable = {};
  const add = (name: string, data: Uint8Array) => {
    archive[name] = [data, { mtime }];
  };
  add("README.txt", strToU8(toReadme(context, members.map((member) => member.fileName))));
  add("LICENSE-DATA.txt", strToU8(toDataLicense(context)));
  for (const member of members) add(member.fileName, member.bytes);
  if (fontLicense && members.some((member) => member.fileName.endsWith(".pdf"))) {
    add("FONTS-OFL.txt", strToU8(`The PDF in this archive embeds Noto fonts, licensed under the SIL Open Font License 1.1.\n\n${fontLicense}`));
  }
  return zipSync(archive);
}
