export interface VendorImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export interface ParsedVendor {
  id: string;
  name: string;
  accountCode: string;
  pageNo: string;
  balance: number;
  balanceNature: 'Credit' | 'Debit';
  contactPerson: string;
  phone: string;
  email: string;
  officePhone: string;
  city: string;
  area: string;
  address: string;
  ntnStrn?: string;
  creditTerms?: string;
  isValid: boolean;
  validationError?: string;
  isExisting?: boolean;
  isInFileDuplicate?: boolean;
  existingId?: string | number;
  existingBalance?: number;
  existingCity?: string;
}

export interface VendorImportResultRow {
  id: string;
  name: string;
  accountCode: string;
  openingBalance: number;
  voucherNo: string;
  status: 'added' | 'skipped' | 'failed';
  message: string;
}

export interface VendorImportSummary {
  insertedCount: number;
  skippedCount: number;
  failedCount: number;
  results: VendorImportResultRow[];
}
