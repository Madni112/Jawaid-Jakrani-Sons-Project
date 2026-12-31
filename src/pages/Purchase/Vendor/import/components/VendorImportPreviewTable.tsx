import React, { useState } from 'react';
import { MdCheckCircle, MdWarning, MdDeleteOutline, MdPersonAdd, MdContentCopy } from 'react-icons/md';
import { ParsedVendor } from '../types/vendorImportTypes';

type PreviewFilterTab = 'all' | 'ready' | 'duplicates' | 'errors';

interface VendorImportPreviewTableProps {
  parsedData: ParsedVendor[];
  fileName: string;
  skipDuplicates: boolean;
  setSkipDuplicates: (val: boolean) => void;
  onClear: () => void;
}

export const VendorImportPreviewTable: React.FC<VendorImportPreviewTableProps> = ({
  parsedData,
  fileName,
  skipDuplicates,
  setSkipDuplicates,
  onClear,
}) => {
  const [activeFilter, setActiveFilter] = useState<PreviewFilterTab>('all');

  const errorRows = parsedData.filter((r) => !r.isValid);
  const duplicateRows = parsedData.filter((r) => r.isValid && (r.isExisting || r.isInFileDuplicate));
  const readyRows = parsedData.filter((r) => r.isValid && !r.isExisting && !r.isInFileDuplicate);

  const filteredRows =
    activeFilter === 'ready'
      ? readyRows
      : activeFilter === 'duplicates'
      ? duplicateRows
      : activeFilter === 'errors'
      ? errorRows
      : parsedData;

  const tabs: { id: PreviewFilterTab; label: string; count: number; colorClass: string }[] = [
    { id: 'all', label: 'All', count: parsedData.length, colorClass: 'bg-primary text-white' },
    { id: 'ready', label: 'Ready to Import', count: readyRows.length, colorClass: 'bg-emerald-600 text-white' },
    { id: 'duplicates', label: 'Duplicates', count: duplicateRows.length, colorClass: 'bg-amber-600 text-white' },
    { id: 'errors', label: 'Missing Required / Errors', count: errorRows.length, colorClass: 'bg-rose-600 text-white' },
  ];

  return (
    <div className="space-y-3">
      {/* Filter Tabs & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-100/80 dark:bg-meta-4/30 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          {tabs.map((t) => {
            const isAct = activeFilter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveFilter(t.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  isAct
                    ? t.colorClass
                    : 'bg-white dark:bg-boxdark text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    isAct ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
          {fileName && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate max-w-[160px] ml-1">
              ({fileName})
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          {duplicateRows.length > 0 && (
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={skipDuplicates}
                onChange={(e) => setSkipDuplicates(e.target.checked)}
                className="rounded border-amber-400 text-primary focus:ring-primary"
              />
              <span>Skip Duplicates</span>
            </label>
          )}
          <button
            type="button"
            onClick={onClear}
            className="text-rose-600 hover:text-rose-700 dark:text-rose-400 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <MdDeleteOutline size={14} /> Clear List
          </button>
        </div>
      </div>

      <div className="max-h-72 overflow-auto border border-stroke dark:border-strokedark rounded-xl shadow-2xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/90 sticky top-0 border-b border-stroke dark:border-strokedark text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase">
            <tr>
              <th className="p-2.5 w-10 text-center">#</th>
              <th className="p-2.5 min-w-[170px]">Vendor Name *</th>
              <th className="p-2.5 min-w-[95px]">Status</th>
              <th className="p-2.5 min-w-[95px]">Code</th>
              <th className="p-2.5 min-w-[70px]">Page #</th>
              <th className="p-2.5 min-w-[100px] text-right">Opening Bal</th>
              <th className="p-2.5 min-w-[85px] text-center">Nature</th>
              <th className="p-2.5 min-w-[120px]">Contact</th>
              <th className="p-2.5 min-w-[110px]">Mobile</th>
              <th className="p-2.5 min-w-[130px]">Email</th>
              <th className="p-2.5 min-w-[100px]">Office Ph</th>
              <th className="p-2.5 min-w-[100px]">City *</th>
              <th className="p-2.5 min-w-[100px]">Area</th>
              <th className="p-2.5 min-w-[140px]">Address</th>
              <th className="p-2.5 min-w-[110px]">NTN / STRN</th>
              <th className="p-2.5 min-w-[110px]">Credit Terms</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stroke dark:divide-strokedark font-medium">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={16} className="p-6 text-center text-xs text-slate-400">
                  No rows in this filter tab.
                </td>
              </tr>
            ) : (
              filteredRows.map((row, idx) => {
                const isDup = row.isValid && (row.isExisting || row.isInFileDuplicate);
                const rowBg = !row.isValid
                  ? 'bg-rose-50/70 dark:bg-rose-950/25'
                  : isDup
                  ? 'bg-amber-50/60 dark:bg-amber-950/20'
                  : 'bg-emerald-50/30 dark:bg-emerald-950/10';

                return (
                  <tr key={row.id} className={`${rowBg} hover:bg-slate-50/80 dark:hover:bg-meta-4/20 transition-colors`}>
                    <td className="p-2.5 text-center text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                    <td className="p-2.5 font-bold text-slate-900 dark:text-slate-100">
                      {row.name || <span className="italic text-rose-500">Missing Name</span>}
                      {!row.isValid && (
                        <span className="block text-[10px] text-rose-600 dark:text-rose-400 font-semibold">
                          {row.validationError}
                        </span>
                      )}
                    </td>
                    <td className="p-2.5">
                      {!row.isValid ? (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-300 dark:border-rose-700">
                          <MdWarning size={10} /> ERROR
                        </span>
                      ) : isDup ? (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                          <MdContentCopy size={10} /> {row.isExisting ? 'DB DUP' : 'FILE DUP'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                          <MdCheckCircle size={10} /> READY
                        </span>
                      )}
                    </td>
                    <td className="p-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {row.accountCode || <span className="text-slate-400 italic">Auto</span>}
                    </td>
                    <td className="p-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">{row.pageNo || '-'}</td>
                    <td className="p-2.5 text-right font-mono font-bold text-slate-800 dark:text-slate-100">
                      Rs. {row.balance.toLocaleString()}
                    </td>
                    <td className="p-2.5 text-center">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          row.balanceNature === 'Credit'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-300 dark:border-blue-700'
                        }`}
                      >
                        {row.balanceNature}
                      </span>
                    </td>
                    <td className="p-2.5 text-[11px] text-slate-700 dark:text-slate-300">{row.contactPerson || '-'}</td>
                    <td className="p-2.5 font-mono text-[11px] text-slate-700 dark:text-slate-300">{row.phone || '-'}</td>
                    <td className="p-2.5 text-[11px] text-slate-600 dark:text-slate-300 truncate max-w-[140px]">{row.email || '-'}</td>
                    <td className="p-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">{row.officePhone || '-'}</td>
                    <td className="p-2.5">
                      {row.city ? (
                        <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-semibold text-[11px]">
                          {row.city}
                        </span>
                      ) : (
                        <span className="text-rose-500 font-bold text-[11px]">Missing</span>
                      )}
                    </td>
                    <td className="p-2.5 text-[11px] text-slate-600 dark:text-slate-300">{row.area || '-'}</td>
                    <td className="p-2.5 text-[11px] text-slate-600 dark:text-slate-300 truncate max-w-[150px]" title={row.address}>
                      {row.address || '-'}
                    </td>
                    <td className="p-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">{row.ntnStrn || '-'}</td>
                    <td className="p-2.5 text-[11px] text-slate-600 dark:text-slate-300">{row.creditTerms || '-'}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
