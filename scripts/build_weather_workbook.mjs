import fs from "node:fs/promises";
import path from "node:path";
import ExcelJS from "exceljs";

const root = process.cwd();
const outputDir = path.join(root, "outputs");
const outputPath = path.join(outputDir, "open-meteo-weather-pipeline-demo.xlsx");
const fallbackOutputPath = path.join(outputDir, "open-meteo-weather-pipeline-demo-preview.xlsx");

const theme = {
  fontFamily: "Segoe UI",
  slate900: "FF0F172A",
  slate700: "FF334155",
  slate500: "FF64748B",
  slate200: "FFE2E8F0",
  slate100: "FFF1F5F9",
  slate50: "FFF8FAFC",
  indigo600: "FF4F46E5",
  indigo100: "FFE0E7FF",
  indigo50: "FFEEF2FF",
  amber600: "FFD97706",
  amber100: "FEF3C7",
  amber50: "FFFDF8E6",
  emerald600: "FF059669",
  emerald100: "FFD1FAE5",
  emerald50: "FFECFDF5",
  sky600: "FF0284C7",
  sky100: "FFE0F2FE",
  sky50: "FFF0F9FF",
  white: "FFFFFFFF",
};

const cityNames = {
  da_nang: "Da Nang",
  ha_noi: "Ha Noi",
  ho_chi_minh: "Ho Chi Minh",
};

function parseCsv(text) {
  const [headerLine, ...lines] = text.trim().split(/\r?\n/);
  const headers = headerLine.split(",");
  return lines.map((line) => {
    const values = line.split(",");
    return Object.fromEntries(headers.map((header, index) => [header, values[index]]));
  });
}

function normalize(value) {
  if (value === undefined || value === null) return "";
  const numeric = Number(value);
  return Number.isNaN(numeric) || String(value).startsWith("0") ? value : numeric;
}

function asTable(headers, rows) {
  return rows.map((row) => headers.map((header) => normalize(row[header])));
}

function number(row, key) {
  return Number(row[key] ?? 0);
}

function round(value, digits = 2) {
  return Number(value.toFixed(digits));
}

function labelCity(city) {
  return cityNames[city] ?? city;
}

function setFill(cell, argb) {
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb } };
}

function styleCard(sheet, startRow, endRow, startCol, endCol, fillColor, accentColor) {
  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const cell = sheet.getCell(r, c);
      setFill(cell, fillColor);
      
      const border = {
        top: r === startRow ? { style: "thin", color: { argb: theme.slate200 } } : null,
        bottom: r === endRow ? { style: "thin", color: { argb: theme.slate200 } } : null,
        left: c === startCol ? { style: "medium", color: { argb: accentColor } } : null,
        right: c === endCol ? { style: "thin", color: { argb: theme.slate200 } } : null,
      };
      cell.border = border;
    }
  }
}

function addCard(sheet, startRow, startCol, title, value, caption, fillColor, accentColor) {
  const endRow = startRow + 2;
  const endCol = startCol + 1;
  
  styleCard(sheet, startRow, endRow, startCol, endCol, fillColor, accentColor);
  
  sheet.mergeCells(startRow, startCol, startRow, endCol);
  sheet.mergeCells(startRow + 1, startCol, startRow + 1, endCol);
  sheet.mergeCells(startRow + 2, startCol, startRow + 2, endCol);
  
  const titleCell = sheet.getCell(startRow, startCol);
  titleCell.value = title.toUpperCase();
  titleCell.font = { name: theme.fontFamily, size: 8.5, bold: true, color: { argb: theme.slate500 } };
  titleCell.alignment = { vertical: "bottom", horizontal: "center" };
  
  const valueCell = sheet.getCell(startRow + 1, startCol);
  valueCell.value = value;
  valueCell.font = { name: theme.fontFamily, size: 20, bold: true, color: { argb: accentColor } };
  valueCell.alignment = { vertical: "middle", horizontal: "center" };
  
  const captionCell = sheet.getCell(startRow + 2, startCol);
  captionCell.value = caption;
  captionCell.font = { name: theme.fontFamily, size: 8.5, italic: true, color: { argb: theme.slate500 } };
  captionCell.alignment = { vertical: "top", horizontal: "center" };
}

function addSectionTitle(sheet, row, title, subtitle) {
  sheet.mergeCells(row, 1, row, 8);
  const cell = sheet.getCell(row, 1);
  cell.value = title;
  cell.font = { name: theme.fontFamily, bold: true, size: 13, color: { argb: theme.slate900 } };
  cell.alignment = { vertical: "middle" };
  sheet.getRow(row).height = 24;

  for (let col = 1; col <= 8; col++) {
    const borderCell = sheet.getCell(row, col);
    borderCell.border = {
      bottom: { style: "medium", color: { argb: theme.indigo600 } },
    };
  }

  if (subtitle) {
    sheet.mergeCells(row + 1, 1, row + 1, 8);
    const subtitleCell = sheet.getCell(row + 1, 1);
    subtitleCell.value = subtitle;
    subtitleCell.font = { name: theme.fontFamily, size: 9.5, italic: true, color: { argb: theme.slate500 } };
    subtitleCell.alignment = { vertical: "top" };
    sheet.getRow(row + 1).height = 18;
  }
}

function addDashboardTable(sheet, startRow, headers, rows, widths = [], startCol = 1) {
  const headerRow = sheet.getRow(startRow);
  headerRow.height = 24;
  
  headers.forEach((header, index) => {
    const cell = headerRow.getCell(startCol + index);
    cell.value = header;
    cell.font = { name: theme.fontFamily, bold: true, size: 10, color: { argb: theme.white } };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    setFill(cell, theme.slate700);
    cell.border = {
      top: { style: "thin", color: { argb: theme.slate700 } },
      bottom: { style: "medium", color: { argb: theme.slate900 } },
      left: { style: "thin", color: { argb: theme.slate700 } },
      right: { style: "thin", color: { argb: theme.slate700 } },
    };
  });

  rows.forEach((rowValues, rowIndex) => {
    const r = startRow + rowIndex + 1;
    const row = sheet.getRow(r);
    row.height = 20;
    
    rowValues.forEach((value, colIndex) => {
      const cell = row.getCell(startCol + colIndex);
      cell.value = value;
      cell.font = { name: theme.fontFamily, size: 9.5, color: { argb: theme.slate900 } };
      cell.alignment = {
        vertical: "middle",
        horizontal: colIndex === 0 ? "left" : "center",
      };
      
      setFill(cell, rowIndex % 2 === 0 ? theme.white : theme.slate50);
      
      cell.border = {
        top: { style: "thin", color: { argb: theme.slate200 } },
        bottom: { style: "thin", color: { argb: theme.slate200 } },
        left: { style: "thin", color: { argb: theme.slate200 } },
        right: { style: "thin", color: { argb: theme.slate200 } },
      };
    });
  });

  widths.forEach((width, index) => {
    sheet.getColumn(startCol + index).width = width;
  });
}

function addMergedMapTable(sheet, startRow) {
  const headerRow = sheet.getRow(startRow);
  headerRow.height = 24;

  const colsMap = [
    { start: 1, end: 2, label: "Sheet" },
    { start: 3, end: 5, label: "Purpose" },
    { start: 6, end: 8, label: "Best use" },
  ];

  colsMap.forEach((colInfo) => {
    sheet.mergeCells(startRow, colInfo.start, startRow, colInfo.end);
    const cell = headerRow.getCell(colInfo.start);
    cell.value = colInfo.label;
    cell.font = { name: theme.fontFamily, bold: true, size: 10, color: { argb: theme.white } };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    
    for (let c = colInfo.start; c <= colInfo.end; c++) {
      const cellToStyle = headerRow.getCell(c);
      setFill(cellToStyle, theme.slate700);
      cellToStyle.border = {
        top: { style: "thin", color: { argb: theme.slate700 } },
        bottom: { style: "medium", color: { argb: theme.slate900 } },
        left: { style: "thin", color: { argb: theme.slate700 } },
        right: { style: "thin", color: { argb: theme.slate700 } },
      };
    }
  });

  const data = [
    ["summary", "Dashboard", "Present quick KPI and city/day highlights"],
    ["daily_weather_metrics", "Daily aggregation", "Explain transform output by city and date"],
    ["city_weather_summary", "City summary", "Compare total rain, humidity, temperature, and wind"],
  ];

  data.forEach((rowValues, rowIndex) => {
    const r = startRow + rowIndex + 1;
    const dataRow = sheet.getRow(r);
    dataRow.height = 20;

    colsMap.forEach((colInfo, colIndex) => {
      sheet.mergeCells(r, colInfo.start, r, colInfo.end);
      const cell = dataRow.getCell(colInfo.start);
      cell.value = rowValues[colIndex];
      cell.font = { name: theme.fontFamily, size: 9.5, color: { argb: theme.slate900 } };
      cell.alignment = {
        vertical: "middle",
        horizontal: "left",
      };

      for (let c = colInfo.start; c <= colInfo.end; c++) {
        const cellToStyle = dataRow.getCell(c);
        setFill(cellToStyle, rowIndex % 2 === 0 ? theme.white : theme.slate50);
        cellToStyle.border = {
          top: { style: "thin", color: { argb: theme.slate200 } },
          bottom: { style: "thin", color: { argb: theme.slate200 } },
          left: { style: "thin", color: { argb: theme.slate200 } },
          right: { style: "thin", color: { argb: theme.slate200 } },
        };
      }
    });
  });
}

function addDataTable(sheet, tableName, headers, rows) {
  sheet.addTable({
    name: tableName,
    ref: "A1",
    headerRow: true,
    totalsRow: false,
    style: {
      theme: "TableStyleMedium2",
      showRowStripes: true,
    },
    columns: headers.map((name) => ({ name })),
    rows,
  });

  sheet.views = [
    { state: "frozen", ySplit: 1, showGridLines: true }
  ];

  const headerRow = sheet.getRow(1);
  headerRow.height = 25;
  headers.forEach((_, colIndex) => {
    const cell = headerRow.getCell(colIndex + 1);
    cell.font = { name: theme.fontFamily, bold: true, size: 10, color: { argb: theme.white } };
    setFill(cell, theme.slate700);
    cell.border = {
      bottom: { style: "medium", color: { argb: theme.slate900 } },
    };
  });

  for (let r = 2; r <= rows.length + 1; r++) {
    const row = sheet.getRow(r);
    row.height = 20;
    headers.forEach((_, colIndex) => {
      const cell = row.getCell(colIndex + 1);
      cell.font = { name: theme.fontFamily, size: 9.5, color: { argb: theme.slate900 } };
      cell.border = {
        top: { style: "thin", color: { argb: theme.slate200 } },
        bottom: { style: "thin", color: { argb: theme.slate200 } },
        left: { style: "thin", color: { argb: theme.slate200 } },
        right: { style: "thin", color: { argb: theme.slate200 } },
      };
    });
  }

  sheet.columns.forEach((column) => {
    let width = 12;
    column.eachCell({ includeEmpty: true }, (cell) => {
      const valStr = cell.value ? String(cell.value) : "";
      width = Math.max(width, valStr.length + 3);
    });
    column.width = Math.min(width, 28);
  });
}

function formatDetailSheet(sheet, colFormats) {
  for (let r = 2; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    colFormats.forEach((format, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      if (format.numFmt) {
        cell.numFmt = format.numFmt;
      }
      if (format.align) {
        cell.alignment = { vertical: "middle", horizontal: format.align };
      } else {
        cell.alignment = { vertical: "middle" };
      }
    });
  }
}

// -------------------------------------------------------------
// MAIN EXECUTION FLOW
// -------------------------------------------------------------

// Read processed CSV files
const dailyCsv = await fs.readFile(path.join(root, "data", "processed", "daily_weather_metrics.csv"), "utf8");
const cityCsv = await fs.readFile(path.join(root, "data", "processed", "city_weather_summary.csv"), "utf8");
const dailyRows = parseCsv(dailyCsv);
const cityRows = parseCsv(cityCsv);

const workbook = new ExcelJS.Workbook();
workbook.creator = "Open-Meteo Weather Pipeline Demo";
workbook.created = new Date();
workbook.modified = new Date();

const summary = workbook.addWorksheet("summary", {
  properties: { defaultRowHeight: 20 },
  views: [{ showGridLines: false }],
});
const daily = workbook.addWorksheet("daily_weather_metrics");
const city = workbook.addWorksheet("city_weather_summary");

// Calculate core statistics
const totalObservations = cityRows.reduce((sum, row) => sum + number(row, "observations"), 0);
const totalCities = cityRows.length;
const avgTemperature = cityRows.reduce((sum, row) => sum + number(row, "avg_temperature_c"), 0) / totalCities;
const totalRain = cityRows.reduce((sum, row) => sum + number(row, "total_precipitation_mm"), 0);
const hottestCity = [...cityRows].sort((a, b) => number(b, "avg_temperature_c") - number(a, "avg_temperature_c"))[0];
const wettestCity = [...cityRows].sort((a, b) => number(b, "total_precipitation_mm") - number(a, "total_precipitation_mm"))[0];
const maxCityRain = Math.max(...cityRows.map((row) => number(row, "total_precipitation_mm")));
const maxCityTemp = Math.max(...cityRows.map((row) => number(row, "avg_temperature_c")));

// Column layouts for summary
summary.columns = [
  { width: 20 }, // A
  { width: 16 }, // B
  { width: 4 },  // C (spacer)
  { width: 18 }, // D
  { width: 16 }, // E
  { width: 4 },  // F (spacer)
  { width: 18 }, // G
  { width: 18 }, // H
];

// 1. Title block (SaaS Dashboard style)
summary.getRow(1).height = 12; // Empty top spacer

summary.mergeCells("A2:H2");
const badgeCell = summary.getCell("A2");
badgeCell.value = "WEATHER PIPELINE DASHBOARD";
badgeCell.font = { name: theme.fontFamily, bold: true, size: 9, color: { argb: theme.indigo600 } };
badgeCell.alignment = { vertical: "middle", horizontal: "left" };
summary.getRow(2).height = 15;

summary.mergeCells("A3:H3");
const titleCell = summary.getCell("A3");
titleCell.value = "Regional Weather Analysis";
titleCell.font = { name: theme.fontFamily, bold: true, size: 20, color: { argb: theme.slate900 } };
titleCell.alignment = { vertical: "middle", horizontal: "left" };
summary.getRow(3).height = 28;

summary.mergeCells("A4:H4");
const subtitleCell = summary.getCell("A4");
subtitleCell.value = "Automated weather ETL pipeline insights for Da Nang, Ha Noi, and Ho Chi Minh City";
subtitleCell.font = { name: theme.fontFamily, size: 10, color: { argb: theme.slate500 } };
subtitleCell.alignment = { vertical: "middle", horizontal: "left" };
summary.getRow(4).height = 18;

// Bottom divider line for header
for (let col = 1; col <= 8; col++) {
  const cell = summary.getCell(4, col);
  cell.border = {
    bottom: { style: "thin", color: { argb: theme.slate200 } }
  };
}

summary.getRow(5).height = 15; // Spacer row

// 2. KPI Cards
summary.getRow(6).height = 16;
summary.getRow(7).height = 26;
summary.getRow(8).height = 16;

addCard(summary, 6, 1, "Hourly observations", totalObservations.toLocaleString("en-US"), "raw records processed", theme.sky50, theme.sky600);
addCard(summary, 6, 4, "Average temp", `${round(avgTemperature, 1)} °C`, `${labelCity(hottestCity.city)} is warmest`, theme.amber50, theme.amber600);
addCard(summary, 6, 7, "Total rain", `${round(totalRain, 1)} mm`, `${labelCity(wettestCity.city)} has most rain`, theme.emerald50, theme.emerald600);

summary.getRow(9).height = 20; // Spacer row

// 3. Section: City comparison
addSectionTitle(summary, 10, "City comparison", "A quick scan of temperature, rain, humidity, and wind by city.");

summary.getRow(12).height = 10; // Spacer row

addDashboardTable(
  summary,
  13,
  ["City", "Avg Temp", "Temp Bar", "Rainfall", "Rain Bar", "Humidity", "Max Wind"],
  cityRows
    .map((row) => [
      labelCity(row.city),
      number(row, "avg_temperature_c"),
      number(row, "avg_temperature_c"),
      number(row, "total_precipitation_mm"),
      number(row, "total_precipitation_mm"),
      number(row, "avg_humidity_pct") / 100, // divided by 100 for percent display
      number(row, "max_wind_speed_kmh"),
    ])
    .sort((a, b) => b[3] - a[3]), // Sorted by Rainfall descending
  [18, 14, 20, 14, 20, 14, 14],
);

// Format cells for City Comparison Table
for (let r = 14; r < 14 + cityRows.length; r++) {
  const row = summary.getRow(r);
  row.getCell(2).numFmt = '0.0" °C"';
  row.getCell(3).numFmt = ';;;'; // Hide numeric values, showing only Data Bar
  row.getCell(4).numFmt = '0.0" mm"';
  row.getCell(5).numFmt = ';;;'; // Hide numeric values, showing only Data Bar
  row.getCell(6).numFmt = '0%';
  row.getCell(7).numFmt = '0" km/h"';
}

// Add native Excel Data Bars (using conditional formatting)
summary.addConditionalFormatting({
  ref: `C14:C${14 + cityRows.length - 1}`,
  rules: [
    {
      type: "dataBar",
      cfvo: [
        { type: "num", value: 0 },
        { type: "max" }
      ],
      color: { argb: "FFF59E0B" }, // Amber Bar
      priority: 1,
    }
  ]
});

summary.addConditionalFormatting({
  ref: `E14:E${14 + cityRows.length - 1}`,
  rules: [
    {
      type: "dataBar",
      cfvo: [
        { type: "num", value: 0 },
        { type: "max" }
      ],
      color: { argb: "FF3B82F6" }, // Soft Blue Bar
      priority: 2,
    }
  ]
});

// Spacer row after Table 1
const rowAfterTable1 = 14 + cityRows.length;
summary.getRow(rowAfterTable1).height = 20;

// 4. Section: Most important days
const section2Start = rowAfterTable1 + 1; // Row 18
addSectionTitle(summary, section2Start, "Most important days", "Top days worth checking first when explaining the workbook.");

// Spacer row
summary.getRow(section2Start + 2).height = 10; // Row 20

const wettestDays = [...dailyRows]
  .sort((a, b) => number(b, "total_precipitation_mm") - number(a, "total_precipitation_mm"))
  .slice(0, 8);
const hottestDays = [...dailyRows]
  .sort((a, b) => number(b, "avg_temperature_c") - number(a, "avg_temperature_c"))
  .slice(0, 8);

const table2StartRow = section2Start + 3; // Row 21

addDashboardTable(
  summary,
  table2StartRow,
  ["Wettest day", "City", "Rain", "Avg Temp"],
  wettestDays.map((row) => [
    row.date,
    labelCity(row.city),
    number(row, "total_precipitation_mm"),
    number(row, "avg_temperature_c"),
  ]),
  [16, 18, 12, 12],
);

addDashboardTable(
  summary,
  table2StartRow,
  ["Hottest day", "City", "Avg Temp", "Max Temp"],
  hottestDays.map((row) => [
    row.date,
    labelCity(row.city),
    number(row, "avg_temperature_c"),
    number(row, "max_temperature_c"),
  ]),
  [16, 18, 12, 12],
  5, // startCol = 5 (Column E)
);

// Format side-by-side tables
for (let r = table2StartRow + 1; r <= table2StartRow + wettestDays.length; r++) {
  const row = summary.getRow(r);
  row.getCell(3).numFmt = '0.0" mm"';
  row.getCell(4).numFmt = '0.0" °C"';
  row.getCell(7).numFmt = '0.0" °C"';
  row.getCell(8).numFmt = '0.0" °C"';
}

// Spacer row after Table 2
const rowAfterTable2 = table2StartRow + wettestDays.length; // Row 29
const section3SpacerRow = rowAfterTable2 + 1; // Row 30
summary.getRow(section3SpacerRow).height = 20;

// 5. Section: Workbook map
const section3Start = section3SpacerRow + 1; // Row 31
addSectionTitle(summary, section3Start, "Workbook map", "Open each sheet to inspect the data layer behind this dashboard.");

summary.getRow(section3Start + 2).height = 10; // Row 33

addMergedMapTable(summary, section3Start + 3); // Row 34

// -------------------------------------------------------------
// DETAIL WORKSHEETS GENERATION
// -------------------------------------------------------------
const dailyHeaders = [
  "city",
  "date",
  "observations",
  "avg_temperature_c",
  "min_temperature_c",
  "max_temperature_c",
  "avg_humidity_pct",
  "total_precipitation_mm",
  "max_wind_speed_kmh",
];
const cityHeaders = [
  "city",
  "observations",
  "avg_temperature_c",
  "min_temperature_c",
  "max_temperature_c",
  "avg_humidity_pct",
  "total_precipitation_mm",
  "max_wind_speed_kmh",
];

addDataTable(daily, "DailyWeatherMetrics", dailyHeaders, asTable(dailyHeaders, dailyRows));
addDataTable(city, "CityWeatherSummary", cityHeaders, asTable(cityHeaders, cityRows));

const dailyColFormats = [
  { align: "left" },        // city
  { align: "center" },      // date
  { align: "right", numFmt: "#,##0" }, // observations
  { align: "right", numFmt: "0.0\" °C\"" }, // avg_temperature_c
  { align: "right", numFmt: "0.0\" °C\"" }, // min_temperature_c
  { align: "right", numFmt: "0.0\" °C\"" }, // max_temperature_c
  { align: "right", numFmt: "0\"%\"" },    // avg_humidity_pct
  { align: "right", numFmt: "0.0\" mm\"" }, // total_precipitation_mm
  { align: "right", numFmt: "0.0\" km/h\"" }, // max_wind_speed_kmh
];

const cityColFormats = [
  { align: "left" },        // city
  { align: "right", numFmt: "#,##0" }, // observations
  { align: "right", numFmt: "0.0\" °C\"" }, // avg_temperature_c
  { align: "right", numFmt: "0.0\" °C\"" }, // min_temperature_c
  { align: "right", numFmt: "0.0\" °C\"" }, // max_temperature_c
  { align: "right", numFmt: "0\"%\"" },    // avg_humidity_pct
  { align: "right", numFmt: "0.0\" mm\"" }, // total_precipitation_mm
  { align: "right", numFmt: "0.0\" km/h\"" }, // max_wind_speed_kmh
];

formatDetailSheet(daily, dailyColFormats);
formatDetailSheet(city, cityColFormats);

// Ensure the target directory exists and save the workbook
await fs.mkdir(outputDir, { recursive: true });
try {
  await workbook.xlsx.writeFile(outputPath);
  console.log(outputPath);
} catch (error) {
  if (error.code !== "EBUSY") throw error;
  await workbook.xlsx.writeFile(fallbackOutputPath);
  console.log(`${outputPath} is locked. Wrote preview workbook instead:`);
  console.log(fallbackOutputPath);
}
