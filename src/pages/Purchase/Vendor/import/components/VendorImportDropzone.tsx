import React from 'react';
import { MdCloudUpload } from 'react-icons/md';

interface VendorImportDropzoneProps {
  dragActive: boolean;
  setDragActive: (active: boolean) => void;
  onFileSelected: (file: File) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
}

export const VendorImportDropzone: React.FC<VendorImportDropzoneProps> = ({
  dragActive,
  setDragActive,
  onFileSelected,
  fileInputRef,
}) => {
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          onFileSelected(e.dataTransfer.files[0]);
        }
      }}
      onClick={() => fileInputRef.current?.click()}
      className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all duration-150 flex flex-col items-center justify-center gap-2 ${
        dragActive
          ? 'border-primary bg-primary/5 dark:bg-primary/10'
          : 'border-slate-300 dark:border-slate-700 hover:border-primary/60 hover:bg-slate-50/60 dark:hover:bg-meta-4/10'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onFileSelected(e.target.files[0]);
          }
        }}
      />

      <div className="w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center">
        <MdCloudUpload size={24} />
      </div>

      <div>
        <p className="font-bold text-sm text-slate-800 dark:text-slate-100">
          Click to browse or drag &amp; drop Excel / CSV here
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          or press{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono font-bold text-slate-700 dark:text-slate-200 text-[10px]">
            Ctrl + V
          </kbd>{' '}
          anywhere in this popup to paste copied cells from Excel / Google Sheets
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 pt-1">
        <span className="font-bold text-slate-700 dark:text-slate-200">12 Columns:</span>
        <span>Vendor Name *</span>
        <span>•</span>
        <span>Account Code</span>
        <span>•</span>
        <span>Ledger Page #</span>
        <span>•</span>
        <span>Opening Bal</span>
        <span>•</span>
        <span>Nature (Cr/Dr)</span>
        <span>•</span>
        <span>Contact Person</span>
        <span>•</span>
        <span>Mobile</span>
        <span>•</span>
        <span>Email</span>
        <span>•</span>
        <span>Office Phone</span>
        <span>•</span>
        <span className="font-bold text-primary">City *</span>
        <span>•</span>
        <span>Area</span>
        <span>•</span>
        <span>Address</span>
      </div>
    </div>
  );
};
