import * as XLSX from 'xlsx';

export function exportRowsToExcel(
  sheetName: string,
  fileName: string,
  rows: Array<Record<string, string | number | boolean>>
): void {
  const safeRows = rows.length > 0 ? rows : [{ 'Thông báo': 'Chưa có dữ liệu để xuất' }];
  const worksheet = XLSX.utils.json_to_sheet(safeRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, `${fileName}.xlsx`);
}

export function exportMultiSheetExcel(
  fileName: string,
  sheets: Array<{ name: string; rows: Array<Record<string, string | number | boolean>> }>
): void {
  const workbook = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const safeRows =
      sheet.rows.length > 0 ? sheet.rows : [{ 'Thông báo': 'Chưa có dữ liệu trong mục này' }];
    const ws = XLSX.utils.json_to_sheet(safeRows);
    XLSX.utils.book_append_sheet(workbook, ws, sheet.name.slice(0, 31));
  }
  XLSX.writeFile(workbook, `${fileName}.xlsx`);
}

export function printCurrentReportAsPdf(): void {
  window.print();
}
