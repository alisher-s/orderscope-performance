import ExcelJS from 'exceljs';
import { MONTHS } from '@shared/data/reference';
import type { Order } from '@shared/types';

// BASELINE: ExcelJS (~1 MB minified) is imported statically, so it is downloaded
// and parsed on first load even though most users never press "Export".
export async function exportOrdersToExcel(orders: Order[], pivot: { category: string; months: number[] }[]) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'OrderScope';

  const sheet = workbook.addWorksheet('Orders');
  sheet.columns = [
    { header: 'Order', key: 'orderNo', width: 14 },
    { header: 'Date', key: 'createdAt', width: 22 },
    { header: 'Customer', key: 'customer', width: 22 },
    { header: 'Country', key: 'country', width: 18 },
    { header: 'Category', key: 'category', width: 16 },
    { header: 'Product', key: 'product', width: 26 },
    { header: 'Qty', key: 'quantity', width: 6 },
    { header: 'Total (USD)', key: 'total', width: 12 },
    { header: 'Status', key: 'status', width: 12 },
  ];
  sheet.addRows(orders);
  sheet.getRow(1).font = { bold: true };

  const pivotSheet = workbook.addWorksheet('Revenue by month');
  pivotSheet.addRow(['Category', ...MONTHS, 'Total']).font = { bold: true };
  for (const row of pivot) {
    pivotSheet.addRow([row.category, ...row.months.map((v) => Math.round(v)), Math.round(row.months.reduce((a, b) => a + b, 0))]);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'orderscope-report.xlsx';
  link.click();
  URL.revokeObjectURL(url);
}
