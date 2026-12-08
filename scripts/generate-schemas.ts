import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { DatasetSchema } from "@/lib/schema/dataset";
import { LanguageRegistrySchema } from "@/lib/schema/language";

/** Writes JSON Schema files for editors and external contributors. Run `npm run data:schemas` after changing a Zod schema. */
const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "schemas");
fs.mkdirSync(outDir, { recursive: true });

const targets = [
  { file: "dataset.schema.json", schema: DatasetSchema, title: "Sikho vocabulary dataset" },
  { file: "languages.schema.json", schema: LanguageRegistrySchema, title: "Sikho language registry" },
];

for (const { file, schema, title } of targets) {
  const json = z.toJSONSchema(schema, { target: "draft-7", io: "input" });
  fs.writeFileSync(path.join(outDir, file), JSON.stringify({ ...json, title }, null, 2) + "\n");
  console.log(`Wrote schemas/${file}`);
}
