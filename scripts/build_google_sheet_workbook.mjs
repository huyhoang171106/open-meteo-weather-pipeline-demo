import fs from "node:fs/promises";
import path from "node:path";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const root = process.cwd();
const outputDir = path.join(root, "outputs");
const outputPath = path.join(outputDir, "big-data-google-sheets-demo.xlsx");

function parseCsv(text) {
  const [headerLine, ...lines] = text.trim().split(/\r?\n/);
  const headers = headerLine.split(",");
  return lines.map((line) => {
    const values = line.split(",");
    return Object.fromEntries(headers.map((header, index) => [header, values[index]]));
  });
}

function asTable(headers, rows) {
  return [headers, ...rows.map((row) => headers.map((header) => normalize(row[header])))];
}

function normalize(value) {
  if (value === undefined || value === null) return "";
  const numeric = Number(value);
  return Number.isNaN(numeric) || String(value).startsWith("0") ? value : numeric;
}

function writeMatrix(sheet, startCell, values) {
  const rowCount = values.length;
  const colCount = values[0].length;
  const range = sheet.getRangeByIndexes(
    startCell.row,
    startCell.col,
    rowCount,
    colCount,
  );
  range.values = values;
}

const dailyCsv = await fs.readFile(path.join(root, "data", "processed", "daily_metrics.csv"), "utf8");
const channelCsv = await fs.readFile(path.join(root, "data", "processed", "channel_metrics.csv"), "utf8");
const dailyRows = parseCsv(dailyCsv);
const channelRows = parseCsv(channelCsv);

const workbook = Workbook.create();
const summary = workbook.worksheets.add("summary");
const daily = workbook.worksheets.add("daily_metrics");
const channel = workbook.worksheets.add("channel_metrics");

const totalRevenue = dailyRows.reduce((sum, row) => sum + Number(row.revenue), 0);
const totalOrders = dailyRows.reduce((sum, row) => sum + Number(row.orders), 0);
const totalChannels = new Set(channelRows.map((row) => row.channel)).size;

writeMatrix(summary, { row: 0, col: 0 }, [
  ["Big Data Pipeline Demo", ""],
  ["Generated rows", totalOrders],
  ["Total orders", totalOrders],
  ["Total revenue", totalRevenue],
  ["Channels", totalChannels],
  ["Source", "Python chunk pipeline -> CSV -> Google Sheets"],
]);

writeMatrix(
  daily,
  { row: 0, col: 0 },
  asTable(["date", "orders", "active_users", "revenue", "avg_order_value"], dailyRows),
);

writeMatrix(
  channel,
  { row: 0, col: 0 },
  asTable(["channel", "orders", "active_users", "revenue", "avg_order_value"], channelRows),
);

for (const sheet of [summary, daily, channel]) {
  const used = sheet.getUsedRange();
  used.format.autofitColumns();
}

await fs.mkdir(outputDir, { recursive: true });
const exported = await SpreadsheetFile.exportXlsx(workbook);
await exported.save(outputPath);
console.log(outputPath);
