import { z } from "zod";

/**
 * Language registry schema. `data/languages.json` is the single list of every
 * language Sikho knows about, published or not. Adding a language is a data
 * change: add an entry here, then (when curated) a dataset in `data/datasets/`.
 */

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const LanguageGroupSchema = z.enum(["south-asian", "world"]);
export type LanguageGroup = z.infer<typeof LanguageGroupSchema>;

export const TextDirectionSchema = z.enum(["ltr", "rtl"]);
export type TextDirection = z.infer<typeof TextDirectionSchema>;

/**
 * Registry status is the editorial intent. Whether a language is actually
 * available is decided at build time (see `resolveAvailability`): a
 * `published` entry must also have a dataset that passes publication checks.
 */
export const RegistryStatusSchema = z.enum(["published", "in-curation", "planned"]);
export type RegistryStatus = z.infer<typeof RegistryStatusSchema>;

export const ScriptSchema = z.object({
  /** ISO 15924 code, e.g. "Deva", "Arab", "Latn". */
  code: z.string().regex(/^[A-Z][a-z]{3}$/),
  name: z.string().min(1),
  direction: TextDirectionSchema,
});
export type Script = z.infer<typeof ScriptSchema>;

export const LanguageRegistryEntrySchema = z
  .object({
    id: z.string().regex(SLUG_PATTERN),
    slug: z.string().regex(SLUG_PATTERN),
    englishName: z.string().min(1),
    nativeName: z.string().min(1),
    /** BCP 47 tag used for the `lang` attribute on native-script text. */
    bcp47: z.string().regex(/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/),
    iso639_1: z.string().regex(/^[a-z]{2}$/).nullable(),
    iso639_3: z.string().regex(/^[a-z]{3}$/).nullable(),
    group: LanguageGroupSchema,
    /** First script is the one Sikho datasets use; others are listed for reference. */
    scripts: z.array(ScriptSchema).min(1),
    /** The regional variant or standard a dataset targets, and dialect notes. */
    variant: z.string().min(1).nullable(),
    dialectNotes: z.string().min(1).nullable(),
    direction: TextDirectionSchema,
    status: RegistryStatusSchema,
    /** Lower numbers are curated first. Only set for languages actively in curation. */
    curationPriority: z.number().int().positive().nullable(),
    description: z.string().min(1),
  })
  .strict()
  .superRefine((entry, ctx) => {
    if (entry.scripts[0].direction !== entry.direction) {
      ctx.addIssue({
        code: "custom",
        path: ["direction"],
        message: `direction "${entry.direction}" does not match primary script ${entry.scripts[0].code} (${entry.scripts[0].direction})`,
      });
    }
  });
export type LanguageRegistryEntry = z.infer<typeof LanguageRegistryEntrySchema>;

export const LanguageRegistrySchema = z
  .object({
    $comment: z.string().optional(),
    schemaVersion: z.literal(1),
    languages: z.array(LanguageRegistryEntrySchema).min(1),
  })
  .strict();
export type LanguageRegistry = z.infer<typeof LanguageRegistrySchema>;
