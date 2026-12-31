import * as XLSX from 'xlsx';
import { toast } from 'react-hot-toast';

export const normalizeVendorText = (s: string) =>
  String(s || '')
    .trim()
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF\u200E\u200F]/g, '')
    .replace(/[\u064B-\u065F]/g, '')
    .replace(/[يى]/g, 'ی')
    .replace(/[ك]/g, 'ک')
    .replace(/[ة]/g, 'ہ')
    .replace(/[أإآ]/g, 'ا')
    .replace(/\s+/g, ' ');

export const VENDOR_TEMPLATE_ROWS: (string | number)[][] = [
  [
    'Vendor Corporate / Trade Name *',
    'Vendor / Account Code',
    'Ledger Page #',
    'Opening Balance (PKR)',
    'Balance Nature',
    'Contact Person / Representative',
    'Mobile / WhatsApp No.',
    'Email Address',
    'Office / Landline Phone',
    'City *',
    'Area',
    'Business / Factory Physical Address',
    'NTN / STRN',
    'Credit Terms',
  ],
  [
    'Al-Karam Textile Mills',
    '2010-001',
    '101',
    450000,
    'Credit',
    'Tariq Mahmood',
    '03001122334',
    'sales@alkaram.com',
    '02135061122',
    'Karachi',
    'SITE Area',
    'Plot # 45, Industrial Zone, SITE',
    '1234567-8',
    '30 Days Net',
  ],
  [
    'Gul Ahmed Bedding & Fabrics',
    '',
    '102',
    0,
    'Credit',
    'Salman Ahmed',
    '03219988776',
    'info@gulahmed.com',
    '02135012233',
    'Karachi',
    'Landhi Industrial',
    'Sector 12, Landhi Industrial Area',
    '',
    'Cash / Advance',
  ],
];

export const handleDownloadVendorTemplate = () => {
  const ws = XLSX.utils.aoa_to_sheet(VENDOR_TEMPLATE_ROWS);

  // Force text format on Account Code (col 1), Ledger Page # (col 2), Mobile (col 6), Office Phone (col 8), NTN/STRN (col 12)
  const textCols = [1, 2, 6, 8, 12];
  for (let r = 1; r < VENDOR_TEMPLATE_ROWS.length; r++) {
    for (const c of textCols) {
      const ref = XLSX.utils.encode_cell({ r, c });
      if (ws[ref]) {
        ws[ref].t = 's';
        ws[ref].z = '@';
      }
    }
  }

  ws['!cols'] = [
    { wch: 30 },
    { wch: 22 },
    { wch: 14 },
    { wch: 20 },
    { wch: 16 },
    { wch: 28 },
    { wch: 20 },
    { wch: 24 },
    { wch: 22 },
    { wch: 16 },
    { wch: 20 },
    { wch: 34 },
    { wch: 18 },
    { wch: 18 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Vendors Template');
  XLSX.writeFile(wb, 'ARB_Vendors_Import_Template.xlsx');
  toast.success('Downloaded .xlsx Vendor Template');
};

export const handleDownloadVendorCsvTemplate = () => {
  const csvLines = VENDOR_TEMPLATE_ROWS.map((row) =>
    row
      .map((cell) => {
        const str = String(cell ?? '');
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      })
      .join(',')
  );
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ARB_Vendors_Import_Template.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast.success('Downloaded .csv Vendor Template');
};
