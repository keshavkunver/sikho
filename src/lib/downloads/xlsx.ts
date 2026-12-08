import ExcelJS from "exceljs";
import { aboutLines, fixtureNotice, type ExportContext } from "./readme";
import { COLUMNS } from "./tabular";

const TERRACOTTA = "FFB65D43";
const CLAY = "FFF0DFD4";

export async function toXlsx(context: ExportContext): Promise<Buffer> {
  const { dataset, language } = context;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = context.siteName;
  // Fixed timestamps keep the file byte-stable between builds of the same data.
  const stamp = new Date(`${dataset.meta.lastUpdated}T00:00:00Z`);
  workbook.created = stamp;
  workbook.modified = stamp;

  const words = workbook.addWorksheet("Words", {
    views: [{ state: "frozen", ySplit: 1, rightToLeft: false }],
  });
  words.columns = COLUMNS.map((column) => ({
    header: column.header,
    key: column.key,
    width: column.key === "rank" ? 7 : column.key === "usage_notes" || column.key.startsWith("example") ? 40 : 20,
  }));
  for (const entry of dataset.entries) {
    words.addRow(Object.fromEntries(COLUMNS.map((column) => [column.key, column.value(entry)])));
  }
  const header = words.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: TERRACOTTA } };
  words.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLUMNS.length } };
  if (language.direction === "rtl") {
    // Only the native column reads right to left. The sheet itself stays LTR.
    words.getColumn("native").alignment = { horizontal: "right", readingOrder: "rtl" };
    words.getColumn("example_native").alignment = { horizontal: "right", readingOrder: "rtl", wrapText: true };
  }

  const about = workbook.addWorksheet("About");
  about.columns = [
    { header: "Field", key: "field", width: 24 },
    { header: "Details", key: "details", width: 100 },
  ];
  const notice = fixtureNotice(dataset);
  if (notice) about.addRow({ field: "WARNING", details: notice }).font = { bold: true, color: { argb: "FF9A3412" } };
  for (const [field, details] of aboutLines(context)) about.addRow({ field, details });
  about.getRow(1).font = { bold: true };
  about.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: CLAY } };
  about.getColumn("details").alignment = { wrapText: true, vertical: "top" };
  about.getColumn("field").alignment = { vertical: "top" };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
