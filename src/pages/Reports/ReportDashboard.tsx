import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainReports from './MainReports';
import { useAuth } from '../../Context/Auth';
import { getBrandConfig } from '../../utils/brand';
import {
  MdSearch,
  MdClear,
  MdTrendingUp,
  MdReceipt,
  MdBarChart,
  MdLocalMall,
  MdInventory,
  MdPauseCircleFilled,
  MdAccountBalanceWallet,
  MdAccountBalance,
  MdBalance,
  MdAssessment,
  MdLayers,
  MdPeople,
  MdStorefront,
  MdFileDownload,
  MdPrint,
  MdAccessTime,
  MdCheckCircle,
  MdArrowForward,
  MdCategory,
  MdCorporateFare,
  MdCardGiftcard,
  MdReceiptLong,
  MdPrecisionManufacturing,
  MdMenuBook,
  MdDragIndicator,
  MdRestartAlt,
  MdKeyboardArrowDown,
  MdKeyboardArrowUp,
  MdTimeline,
  MdHistory,
  MdCompareArrows,
  MdPriceCheck,
  MdFormatListBulleted,
  MdStar,
  MdStarBorder,
  MdGridView,
  MdViewHeadline
} from 'react-icons/md';
import { exportMultiSheetExcel, ExcelColumn } from '../../utils/excelExport';
import { toast } from 'react-hot-toast';
import {
  getSavedAccentColor,
  getSavedSidebarColor,
  getContrastTextColor,
  getSafeAccentTextColor,
  isDarkModeActive,
  getReportLayoutMode,
} from '../../constant/themeConfig';
import { fetchSystemMasterConfig, SystemMasterConfig } from '../../utils/systemPermissions';

interface ReportItem {
  id: string;
  title: string;
  category: 'sales' | 'purchases' | 'inventory' | 'accounts' | 'business';
  description: string;
  badge?: string;
  badgeType?: 'new' | 'audited' | 'accrual';
  createdAt?: string; // ISO / YYYY-MM-DD date string
  path: string;
  state?: any;
  icon: any;
}

export const shouldShowBadge = (report: { badge?: string; badgeType?: string; createdAt?: string }): boolean => {
  if (!report.badge) return false;
  if (report.badgeType === 'new') {
    if (!report.createdAt) return true;
    const createdTime = new Date(report.createdAt).getTime();
    const now = Date.now();
    const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
    return Math.abs(now - createdTime) <= THIRTY_DAYS_MS;
  }
  return true;
};

const BASIC_REPORTS: ReportItem[] = [
  {
    id: 'basic-sales-report',
    title: 'Sales Report',
    category: 'sales',
    description: 'Basic commercial sales audit, invoice register, customer ledger summaries, and net turnover.',
    path: '/basic-sales-report',
    icon: MdTrendingUp
  },
  {
    id: 'basic-purchase-report',
    title: 'Purchase Report',
    category: 'purchases',
    description: 'Basic procurement register, supplier purchase bills, and vendor commitments.',
    path: '/basic-purchase-report',
    icon: MdLocalMall
  },
  {
    id: 'basic-stock-report',
    title: 'Stock Report',
    category: 'inventory',
    description: 'Basic inventory balance, on-hand product stock quantities, and physical counts.',
    path: '/basic-stock-report',
    icon: MdInventory
  },
  {
    id: 'manufacturing-report',
    title: 'Manufacturing & Batch Expiry Report',
    category: 'inventory',
    description: 'Track production yields, batch traceability, expiry dates, wastage, and actual batch costs.',
    path: '/Reports/Manufacturing-Report',
    icon: MdPrecisionManufacturing
  },
  {
    id: 'basic-account-report',
    title: 'Accounts Report',
    category: 'accounts',
    description: 'Basic party ledgers, cash daybook, customer balances, and account summaries.',
    path: '/basic-account-report',
    icon: MdAccountBalanceWallet
  }
];

const ALL_REPORTS: ReportItem[] = [
  // ── SALES REPORTS ──
  {
    id: 'category-wise-sales',
    title: 'Category-Wise Sales Report',
    category: 'sales',
    description: 'Header-wise category sales audit, product lines, net volumes, return credits, and revenue share.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-09-20',
    path: '/Reports/Sales-Report',
    state: { reportType: 'category-sales' },
    icon: MdCategory
  },
  {
    id: 'product-sales-history',
    title: 'Product Sales History Report',
    category: 'sales',
    description: 'Historical sales performance of products, market trends, units sold, returns, rates, and net revenue.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-09-19',
    path: '/Reports/Sales-Report',
    state: { reportType: 'product-sales-history' },
    icon: MdInventory
  },
  {
    id: 'sale-inv-detail',
    title: 'Sales Invoice Detail Report',
    category: 'sales',
    description: 'Line-level itemization including product items, quantities, UOM, and unit prices.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-09-17',
    path: '/Reports/Sales-Report',
    state: { reportType: 'invoice' },
    icon: MdReceipt
  },
  {
    id: 'commercial-sale-ledger',
    title: 'Sale (Salesmen wise)',
    category: 'sales',
    description: 'Master commercial sales register linked with salesman, carrier fleet & customer accounts.',
    badge: 'AUDITED',
    badgeType: 'audited',
    path: '/Reports/Sales-Report',
    state: { reportType: 'sale' },
    icon: MdTrendingUp
  },
  {
    id: 'sales-query-center',
    title: 'Sales Filter & Parameter Builder',
    category: 'sales',
    description: 'Custom multi-criteria query builder by customer, salesman, date window & categories.',
    path: '/Reports/Sales-Report',
    state: { reportType: 'sales-query' },
    icon: MdAssessment
  },
  {
    id: 'sales-return-ledger',
    title: 'Sales Return & Credit Ledger',
    category: 'sales',
    description: 'Chronological sales returns audit, credit adjustments, and restocked product logs.',
    path: '/Reports/Sales-Report',
    state: { reportType: 'return' },
    icon: MdLayers
  },
  {
    id: 'customer-sales-breakdown',
    title: 'Customer Sales & Volume Analysis',
    category: 'sales',
    description: 'Customer order cycles, top purchasing accounts, and credit settlement statuses.',
    path: '/Reports/Sales-Report',
    state: { reportType: 'customer-sales' },
    icon: MdPeople
  },
  {
    id: 'customer-loyalty-ledger',
    title: 'Customer Financial Statement & Invoice Ledger',
    category: 'sales',
    description: 'Audited chronological statement tracking sales invoices, cash settlements, and running net receivable balances per customer in PKR.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-09-17',
    path: '/Reports/Sales-Report',
    state: { reportType: 'loyalty' },
    icon: MdReceiptLong
  },

  // ── PURCHASES & PAYABLES ──
  {
    id: 'purchase-ledger',
    title: 'Purchase Invoice Register',
    category: 'purchases',
    description: 'Direct procurement entries and supplier bill liabilities categorized chronologically.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-09-17',
    path: '/Reports/Purchase-Report',
    state: { reportType: 'purchase' },
    icon: MdLocalMall
  },
  {
    id: 'category-purchases',
    title: 'Category-Wise Purchases Report',
    category: 'purchases',
    description: 'Header-wise category procurement spend, inward volume, return debits, and expenditure share.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-09-22',
    path: '/Reports/Purchase-Report',
    state: { reportType: 'category-purchases' },
    icon: MdCategory
  },
  {
    id: 'product-purchase-history',
    title: 'Product Purchase History & Price Trend',
    category: 'purchases',
    description: 'Historical inward procurement trends, purchase cost variations over time, batch quantities, and supplier pricing logs.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-09-22',
    path: '/Reports/Purchase-Report',
    state: { reportType: 'product-purchase-history' },
    icon: MdInventory
  },
  {
    id: 'purchase-invoice-detail',
    title: 'Purchase Invoice Detail Report',
    category: 'purchases',
    description: 'Line-level itemization including product items, inward quantities, UOM, and unit purchase prices.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-09-22',
    path: '/Reports/Purchase-Report',
    state: { reportType: 'purchase-invoice-detail' },
    icon: MdReceiptLong
  },
  {
    id: 'purchase-query-center',
    title: 'Purchase Parameter Builder',
    category: 'purchases',
    description: 'Filter vendor inward purchases across date brackets, warehouse destinations and payment terms.',
    path: '/Reports/Purchase-Report',
    state: { reportType: 'purchase-query' },
    icon: MdBarChart
  },
  {
    id: 'vendor-return-ledger',
    title: 'Purchase Returns & Debit Ledger',
    category: 'purchases',
    description: 'Outgoing debit adjustments for damaged or returned supplier merchandise.',
    path: '/Reports/Purchase-Report',
    state: { reportType: 'return' },
    icon: MdCorporateFare
  },
  {
    id: 'vendor-balance-detail',
    title: 'Vendor Balance Detail & Account Ledger',
    category: 'purchases',
    description: 'Comprehensive breakdown of vendor opening balances, period procurement liabilities, supplier payments, and net payables.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-09-18',
    path: '/Reports/Account-Report',
    state: { activeTab: 3 },
    icon: MdAccountBalanceWallet
  },
  {
    id: 'vendor-outstanding-report',
    title: 'Vendor Outstanding Payables Schedule',
    category: 'purchases',
    description: 'Unsettled supplier procurement bills and payment dues sorted by vendor account and invoice date.',
    badge: 'AUDITED',
    badgeType: 'audited',
    path: '/Reports/Account-Report',
    state: { activeTab: 6 },
    icon: MdCorporateFare
  },

  // ── INVENTORY & WAREHOUSES ──
  {
    id: 'stock-activity-ledger',
    title: 'Stock Activity & Movement Ledger',
    category: 'inventory',
    description: 'Chronological inventory trail auditing opening balances, inward procurement receipts, sales issues, net movements, and closing stock.',
    badge: 'AUDITED',
    badgeType: 'audited',
    path: '/Reports/Stock-Report',
    state: { activeTab: 1 },
    icon: MdTimeline
  },
  {
    id: 'current-stock-balance',
    title: 'Stock Balances & Valuation Registry',
    category: 'inventory',
    description: 'Real-time SKU quantities on hand, warehouse allocations, and unit asset valuations.',
    badge: 'AUDITED',
    badgeType: 'audited',
    path: '/Reports/Stock-Report',
    state: { activeTab: 2 },
    icon: MdInventory
  },
  {
    id: 'as-of-date-stock-status',
    title: 'As-Of-Date Stock Status Report',
    category: 'inventory',
    description: 'Historical inventory snapshot and asset quantities evaluated as of any past cutoff date.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-09-22',
    path: '/Reports/Stock-Report',
    state: { activeTab: 3 },
    icon: MdHistory
  },
  {
    id: 'inter-warehouse-transfers',
    title: 'Inter-Warehouse Transfer Statement',
    category: 'inventory',
    description: 'Internal stock movements and transfer audits between Shop Counter, Main Warehouse, and Godowns.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-09-22',
    path: '/Reports/Stock-Report',
    state: { activeTab: 4 },
    icon: MdCompareArrows
  },
  {
    id: 'category-wise-stock',
    title: 'Category-Wise Stock Valuation Ledger',
    category: 'inventory',
    description: 'Structured 3-tier category valuation (Parent Category, Sub-Category, Category) and value tier filters.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-09-22',
    path: '/Reports/Stock-Report',
    state: { activeTab: 7 },
    icon: MdCategory
  },
  {
    id: 'warehouse-location-report',
    title: 'Warehouse Bin & Location Stock Breakdown',
    category: 'inventory',
    description: 'Product distribution audit broken down across Shop Counter vs Main Warehouse vs Godowns.',
    badge: 'AUDITED',
    badgeType: 'audited',
    path: '/Reports/Stock-Report',
    state: { activeTab: 8 },
    icon: MdStorefront
  },
  {
    id: 'holding-stock-report',
    title: 'Holding Stock & Gatepass Queue',
    category: 'inventory',
    description: 'Reserved quantities allocated on approved delivery challans pending physical dispatch.',
    badge: 'AUDITED',
    badgeType: 'audited',
    path: '/Reports/Holding-Report',
    state: {},
    icon: MdPauseCircleFilled
  },

  // ── ACCOUNTS & FINANCIALS (Main / Classic Reports) ──
  {
    id: 'customer-ledger',
    title: 'Customer Account Ledger (General Ledger)',
    category: 'accounts',
    description: 'Detailed chronological debit/credit ledger per customer account with running balances, invoices, returns, and receipts.',
    badge: 'ACCRUAL',
    badgeType: 'accrual',
    path: '/Reports/Main-Reports?tab=customer-ledger',
    state: { tab: 'customer-ledger' },
    icon: MdPeople
  },
  {
    id: 'vendor-ledger',
    title: 'Vendor Account Ledger & Supplier Statement',
    category: 'accounts',
    description: 'Detailed chronological ledger per supplier account tracking purchases, payments, returns, and net payable balances.',
    badge: 'ACCRUAL',
    badgeType: 'accrual',
    path: '/Reports/Main-Reports?tab=vendor-ledger',
    state: { tab: 'vendor-ledger' },
    icon: MdCorporateFare
  },
  {
    id: 'combined-ledger',
    title: 'Combined Party Ledgers (Customers & Vendors)',
    category: 'accounts',
    description: 'Unified multi-party ledger statement auditing customer receivables and vendor payables in one view.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-10-01',
    path: '/Reports/Main-Reports?tab=combined-ledger',
    state: { tab: 'combined-ledger' },
    icon: MdCompareArrows
  },
  {
    id: 'profit-loss',
    title: 'Profit & Loss Financial Statement (P&L)',
    category: 'accounts',
    description: 'Audited financial profit and loss statement calculating gross margin, revenues, direct COGS, and net operating income.',
    badge: 'AUDITED',
    badgeType: 'audited',
    path: '/Reports/Main-Reports?tab=profit-loss',
    state: { tab: 'profit-loss' },
    icon: MdTrendingUp
  },
  {
    id: 'expense-report',
    title: 'Operational Expense Statement',
    category: 'accounts',
    description: 'Operating expenditures aggregated across rent, utilities, fuel, staff, and logistics fleets.',
    badge: 'AUDITED',
    badgeType: 'audited',
    path: '/Reports/Main-Reports?tab=expense-report',
    state: { tab: 'expense-report' },
    icon: MdReceiptLong
  },
  {
    id: 'daily-book',
    title: 'Daily Cash & Bank Daybook (Roznamcha)',
    category: 'accounts',
    description: 'Chronological daybook of daily cash inflows, customer receipts, vendor disbursements, and net cash-drawer balances.',
    badge: 'NEW',
    badgeType: 'new',
    createdAt: '2026-10-01',
    path: '/Reports/Main-Reports?tab=daily-book',
    state: { tab: 'daily-book' },
    icon: MdMenuBook
  },
  {
    id: 'daily-activity',
    title: 'Daily Activity Audit Trail Log',
    category: 'accounts',
    description: 'Real-time multi-dimensional audit log tracking Sales, Purchases, Receipts, Payments, Stock Movements & Expenses in one unified statement.',
    badge: 'AUDITED',
    badgeType: 'audited',
    path: '/Reports/Main-Reports?tab=daily-activity',
    state: { tab: 'daily-activity' },
    icon: MdHistory
  },

  // ── BUSINESS OVERVIEW & EXECUTIVE ──
  {
    id: 'balance-sheet-stat',
    title: 'Balance Sheet Financial Statement',
    category: 'business',
    description: 'Authoritative audit sheet of total assets, liabilities, and owners equity balances.',
    badge: 'AUDITED',
    badgeType: 'audited',
    path: '/Reports/Balance-Sheet',
    icon: MdBalance
  },
  {
    id: 'executive-summary-report',
    title: 'Commercial Executive Summary',
    category: 'business',
    description: 'High-level financial KPIs, sales vs purchase revenue trajectories, and liquid cash flows.',
    path: '/Reports/Balance-Sheet',
    icon: MdTrendingUp
  }
];


const CATEGORY_PALETTES: Record<string, { bg: string; text: string; border: string; darkBg: string; darkText: string; darkBorder: string }> = {
  sales: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200/80',
    darkBg: 'dark:bg-emerald-950/60',
    darkText: 'dark:text-emerald-300',
    darkBorder: 'dark:border-emerald-800/60',
  },
  purchases: {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200/80',
    darkBg: 'dark:bg-blue-950/60',
    darkText: 'dark:text-blue-300',
    darkBorder: 'dark:border-blue-800/60',
  },
  inventory: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200/80',
    darkBg: 'dark:bg-amber-950/60',
    darkText: 'dark:text-amber-300',
    darkBorder: 'dark:border-amber-800/60',
  },
  accounts: {
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200/80',
    darkBg: 'dark:bg-purple-950/60',
    darkText: 'dark:text-purple-300',
    darkBorder: 'dark:border-purple-800/60',
  },
  business: {
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    border: 'border-teal-200/80',
    darkBg: 'dark:bg-teal-950/60',
    darkText: 'dark:text-teal-300',
    darkBorder: 'dark:border-teal-800/60',
  },
};

const CATEGORY_META = [
  {
    key: 'sales',
    title: 'Sales Reports',
    subtitle: 'Receivables, order cycles & customer ledger metrics',
    icon: MdTrendingUp,
    color: 'emerald'
  },
  {
    key: 'purchases',
    title: 'Purchases & Payables',
    subtitle: 'Vendor commitments, disbursement runs & AP schedules',
    icon: MdLocalMall,
    color: 'blue'
  },
  {
    key: 'inventory',
    title: 'Inventory & Stock',
    subtitle: 'Real-time valuation, physical counts & dispatch queues',
    icon: MdInventory,
    color: 'amber'
  },
  {
    key: 'accounts',
    title: 'Accounts & Financials',
    subtitle: 'General ledgers, cash daybooks, receivable aging & financial statements',
    icon: MdAccountBalanceWallet,
    color: 'purple'
  },
  {
    key: 'business',
    title: 'Business Overview',
    subtitle: 'Executive statements, P&L balance & audit traces',
    icon: MdBalance,
    color: 'teal'
  }
];

const STORAGE_KEY = 'erp_reports_custom_order';
const STORAGE_CAT_KEY = 'erp_reports_category_order';
const STORAGE_PINNED_KEY = 'erp_reports_pinned_ids';
const STORAGE_RECENT_KEY = 'erp_reports_recent_ids';
const STORAGE_LAYOUT_KEY = 'erp_reports_view_mode';

const DEFAULT_PINNED_IDS = [
  'as-of-date-stock-status',
  'commercial-sale-ledger',
  'daily-cash-daybook',
  'category-wise-stock'
];

const getInitialPinnedIds = (): string[] => {
  try {
    const saved = localStorage.getItem(STORAGE_PINNED_KEY);
    if (!saved) return DEFAULT_PINNED_IDS;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : DEFAULT_PINNED_IDS;
  } catch {
    return DEFAULT_PINNED_IDS;
  }
};

const getInitialRecentIds = (): string[] => {
  try {
    const saved = localStorage.getItem(STORAGE_RECENT_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const COMBINED_ALL_REPORTS: ReportItem[] = [...BASIC_REPORTS, ...ALL_REPORTS];

const getInitialReports = (): ReportItem[] => {
  try {
    const savedOrderJson = localStorage.getItem(STORAGE_KEY);
    if (!savedOrderJson) return COMBINED_ALL_REPORTS;
    const savedIds: string[] = JSON.parse(savedOrderJson);
    if (!Array.isArray(savedIds)) return COMBINED_ALL_REPORTS;

    const reportMap = new Map(COMBINED_ALL_REPORTS.map((r) => [r.id, r]));
    const ordered: ReportItem[] = [];
    savedIds.forEach((id) => {
      const item = reportMap.get(id);
      if (item) {
        ordered.push(item);
        reportMap.delete(id);
      }
    });
    reportMap.forEach((item) => ordered.push(item));
    return ordered;
  } catch (e) {
    return COMBINED_ALL_REPORTS;
  }
};

const getInitialCategories = () => {
  try {
    const saved = localStorage.getItem(STORAGE_CAT_KEY);
    if (!saved) return CATEGORY_META;
    const savedKeys: string[] = JSON.parse(saved);
    if (!Array.isArray(savedKeys)) return CATEGORY_META;

    const catMap = new Map(CATEGORY_META.map((c) => [c.key, c]));
    const ordered: typeof CATEGORY_META = [];
    savedKeys.forEach((key) => {
      const item = catMap.get(key);
      if (item) {
        ordered.push(item);
        catMap.delete(key);
      }
    });
    catMap.forEach((item) => ordered.push(item));
    return ordered;
  } catch (e) {
    return CATEGORY_META;
  }
};

const ReportDashboard: React.FC = () => {
  const [reportLayout, setReportLayout] = useState<string>(() => {
    return getReportLayoutMode();
  });

  useEffect(() => {
    const handleLayoutChange = () => {
      setReportLayout(getReportLayoutMode());
    };
    window.addEventListener('jakwani_report_layout_mode_changed', handleLayoutChange);
    window.addEventListener('storage', handleLayoutChange);
    return () => {
      window.removeEventListener('jakwani_report_layout_mode_changed', handleLayoutChange);
      window.removeEventListener('storage', handleLayoutChange);
    };
  }, []);

  if (reportLayout === 'classic') {
    return <MainReports />;
  }

  const navigate = useNavigate();
  const { tenantId, businessName } = useAuth();

  const [reportsList, setReportsList] = useState<ReportItem[]>(getInitialReports);
  const [categoriesList, setCategoriesList] = useState(getInitialCategories);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [exporting, setExporting] = useState(false);
  const [draggedReportId, setDraggedReportId] = useState<string | null>(null);
  const [draggedCatKey, setDraggedCatKey] = useState<string | null>(null);
  const [justDroppedReportId, setJustDroppedReportId] = useState<string | null>(null);
  const [justDroppedCatKey, setJustDroppedCatKey] = useState<string | null>(null);
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});
  const [pinnedIds, setPinnedIds] = useState<string[]>(getInitialPinnedIds);
  const [recentIds, setRecentIds] = useState<string[]>(getInitialRecentIds);
  
  const [accentColor, setAccentColor] = useState<string>(getSavedAccentColor());
  const [sidebarColor, setSidebarColor] = useState<string>(getSavedSidebarColor());

  const [systemConfig, setSystemConfig] = useState<SystemMasterConfig | null>(() => {
    try {
      const cached = localStorage.getItem('erp_system_master_permissions_cache');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  const [configLoaded, setConfigLoaded] = useState<boolean>(() => Boolean(systemConfig));

  useEffect(() => {
    fetchSystemMasterConfig()
      .then((cfg) => {
        setSystemConfig(cfg);
        setConfigLoaded(true);
      })
      .catch(() => {
        setConfigLoaded(true);
      });
    const onSync = (e: any) => {
      if (e.detail) {
        setSystemConfig(e.detail);
        setConfigLoaded(true);
      }
    };
    window.addEventListener('erp_system_permissions_updated', onSync);
    return () => window.removeEventListener('erp_system_permissions_updated', onSync);
  }, []);

  const hiddenIds = useMemo(() => {
    return Array.isArray(systemConfig?.hidden_reports) ? systemConfig.hidden_reports : [];
  }, [systemConfig?.hidden_reports]);

  const activeReportsList = useMemo(() => {
    if (!configLoaded) return [];
    return reportsList.filter((r) => !hiddenIds.includes(r.id));
  }, [reportsList, hiddenIds, configLoaded]);

  useEffect(() => {
    const onThemeChange = () => setAccentColor(getSavedAccentColor());
    const onSidebarChange = () => setSidebarColor(getSavedSidebarColor());
    window.addEventListener('jakwani_theme_color_changed', onThemeChange);
    window.addEventListener('jakwani_sidebar_color_changed', onSidebarChange);
    return () => {
      window.removeEventListener('jakwani_theme_color_changed', onThemeChange);
      window.removeEventListener('jakwani_sidebar_color_changed', onSidebarChange);
    };
  }, []);

  const isDark = isDarkModeActive();
  const safeAccentText = getSafeAccentTextColor(accentColor, isDark);
  const isLightAccent = getContrastTextColor(accentColor) === '#0F172A';

  const [viewLayout, setViewLayout] = useState<'grid' | 'compact'>(() => {
    try {
      return (localStorage.getItem(STORAGE_LAYOUT_KEY) as 'grid' | 'compact') || 'grid';
    } catch {
      return 'grid';
    }
  });

  const togglePin = (reportId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setPinnedIds((prev) => {
      const isPinned = prev.includes(reportId);
      const updated = isPinned ? prev.filter((id) => id !== reportId) : [reportId, ...prev];
      try {
        localStorage.setItem(STORAGE_PINNED_KEY, JSON.stringify(updated));
        toast.success(isPinned ? 'Removed from Quick Access' : 'Pinned to Quick Access ⭐', {
          id: 'pin-toggle',
          duration: 1200
        });
      } catch {}
      return updated;
    });
  };

  const handleLayoutChange = (mode: 'grid' | 'compact') => {
    setViewLayout(mode);
    try {
      localStorage.setItem(STORAGE_LAYOUT_KEY, mode);
    } catch {}
  };

  const pinnedReports = useMemo(() => {
    if (!configLoaded) return [];
    return pinnedIds
      .filter((id) => !hiddenIds.includes(id))
      .map((id) => COMBINED_ALL_REPORTS.find((r) => r.id === id))
      .filter((r): r is ReportItem => Boolean(r));
  }, [pinnedIds, hiddenIds, configLoaded]);

  const recentReports = useMemo(() => {
    if (!configLoaded) return [];
    return recentIds
      .filter((id) => !hiddenIds.includes(id))
      .map((id) => COMBINED_ALL_REPORTS.find((r) => r.id === id))
      .filter((r): r is ReportItem => Boolean(r));
  }, [recentIds, hiddenIds, configLoaded]);

  // Auto-scroll window when dragging near top or bottom screen edges
  useEffect(() => {
    if (!draggedReportId && !draggedCatKey) return;

    let animationFrameId: number;
    let scrollVelocity = 0;

    const handleGlobalDragOver = (e: DragEvent) => {
      const edgeThreshold = 110;
      const viewportHeight = window.innerHeight;
      const clientY = e.clientY;

      if (clientY < edgeThreshold) {
        // Near top edge: scroll up
        const intensity = (edgeThreshold - clientY) / edgeThreshold;
        scrollVelocity = -Math.max(6, Math.round(intensity * 22));
      } else if (clientY > viewportHeight - edgeThreshold) {
        // Near bottom edge: scroll down
        const intensity = (clientY - (viewportHeight - edgeThreshold)) / edgeThreshold;
        scrollVelocity = Math.max(6, Math.round(intensity * 22));
      } else {
        scrollVelocity = 0;
      }
    };

    const scrollLoop = () => {
      if (scrollVelocity !== 0) {
        window.scrollBy(0, scrollVelocity);
      }
      animationFrameId = requestAnimationFrame(scrollLoop);
    };

    window.addEventListener('dragover', handleGlobalDragOver);
    animationFrameId = requestAnimationFrame(scrollLoop);

    return () => {
      window.removeEventListener('dragover', handleGlobalDragOver);
      cancelAnimationFrame(animationFrameId);
    };
  }, [draggedReportId, draggedCatKey]);

  const toggleCatCollapse = (key: string) => {
    setCollapsedCats((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleTabClick = (categoryKey: string) => {
    if (categoryKey === selectedCategory || categoryKey === 'all') {
      setSelectedCategory('all');
      setCollapsedCats({});
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSelectedCategory(categoryKey);
    setCollapsedCats((prev) => ({
      ...prev,
      [categoryKey]: false,
    }));
  };

  // Filtered reports using reportsList order (filtered by search query across all categories, omitting hidden reports)
  const filteredReports = useMemo(() => {
    return activeReportsList.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesDesc = item.description.toLowerCase().includes(q);
        const matchesCategory = item.category.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesCategory) return false;
      }
      return true;
    });
  }, [activeReportsList, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: activeReportsList.length };
    activeReportsList.forEach((r) => {
      counts[r.category] = (counts[r.category] || 0) + 1;
    });
    return counts;
  }, [activeReportsList]);

  // Reference to always read latest list order on drag end
  const reportsListRef = React.useRef(reportsList);
  reportsListRef.current = reportsList;

  const categoriesListRef = React.useRef(categoriesList);
  categoriesListRef.current = categoriesList;

  // Real-time report card drag and drop handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.stopPropagation();
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedReportId(id);
  };

  const handleDragEnter = (targetId: string) => {
    if (!draggedReportId || draggedReportId === targetId) return;

    setReportsList((prevList) => {
      const sourceIndex = prevList.findIndex((r) => r.id === draggedReportId);
      const targetIndex = prevList.findIndex((r) => r.id === targetId);
      if (sourceIndex === -1 || targetIndex === -1 || sourceIndex === targetIndex) return prevList;

      const updated = [...prevList];
      const [movedItem] = updated.splice(sourceIndex, 1);
      updated.splice(targetIndex, 0, movedItem);
      return updated;
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDragEnd = () => {
    if (draggedReportId) {
      const droppedId = draggedReportId;
      setJustDroppedReportId(droppedId);
      setTimeout(() => setJustDroppedReportId(null), 650);

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(reportsListRef.current.map((r) => r.id)));
        toast.success('Card arrangement saved!', { id: 'report-order-save', duration: 1200 });
      } catch (err) {
        console.error('Failed to save report order to localStorage', err);
      }
    }
    setDraggedReportId(null);
  };

  // Real-time category container drag and drop handlers
  const handleCatDragStart = (e: React.DragEvent, key: string) => {
    e.dataTransfer.setData('text/plain', key);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedCatKey(key);
  };

  const handleCatDragEnter = (targetKey: string) => {
    if (!draggedCatKey || draggedCatKey === targetKey) return;

    setCategoriesList((prevList) => {
      const sourceIndex = prevList.findIndex((c) => c.key === draggedCatKey);
      const targetIndex = prevList.findIndex((c) => c.key === targetKey);
      if (sourceIndex === -1 || targetIndex === -1 || sourceIndex === targetIndex) return prevList;

      const updated = [...prevList];
      const [movedItem] = updated.splice(sourceIndex, 1);
      updated.splice(targetIndex, 0, movedItem);
      return updated;
    });
  };

  const handleCatDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleCatDragEnd = () => {
    if (draggedCatKey) {
      const droppedKey = draggedCatKey;
      setJustDroppedCatKey(droppedKey);
      setTimeout(() => setJustDroppedCatKey(null), 650);

      try {
        localStorage.setItem(STORAGE_CAT_KEY, JSON.stringify(categoriesListRef.current.map((c) => c.key)));
        toast.success('Category container order saved!', { id: 'category-order-save', duration: 1200 });
      } catch (err) {
        console.error('Failed to save category order to localStorage', err);
      }
    }
    setDraggedCatKey(null);
  };

  const handleResetOrder = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(STORAGE_CAT_KEY);
      setReportsList(COMBINED_ALL_REPORTS);
      setCategoriesList(CATEGORY_META);
      setCollapsedCats({});
      setSearchQuery('');
      setSelectedCategory('all');
      toast.success('Reports layout reset to default order.');
    } catch (err) {
      console.error(err);
    }
  };

  const handleNavigate = (report: ReportItem) => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_RECENT_KEY) || '[]');
      const updated = [report.id, ...saved.filter((id: string) => id !== report.id)].slice(0, 5);
      localStorage.setItem(STORAGE_RECENT_KEY, JSON.stringify(updated));
      setRecentIds(updated);
    } catch {}

    if (report.path) {
      const dest = `${tenantId ? `/${tenantId}` : ''}${report.path}`;
      navigate(dest, { state: { ...(report.state || {}), fromModernHub: true } });
      return;
    }

    const dest = `${tenantId ? `/${tenantId}` : ''}/Reports/view/${report.id}`;
    navigate(dest, { state: report.state || {} });
  };

  const handleBatchExport = async () => {
    try {
      setExporting(true);
      const directoryCols: ExcelColumn[] = [
        { header: 'Report ID', key: 'id', width: 22 },
        { header: 'Report Name', key: 'title', width: 35 },
        { header: 'Category', key: 'category', width: 20 },
        { header: 'Description', key: 'description', width: 55 },
        { header: 'Audit Status', key: 'badge', width: 16 }
      ];

      const exportData = reportsList.map((r) => ({
        id: r.id.toUpperCase(),
        title: r.title,
        category: r.category.toUpperCase(),
        description: r.description,
        badge: r.badge || 'STANDARD'
      }));

      await exportMultiSheetExcel({
        fileName: `Master_Reports_Directory_${new Date().toISOString().split('T')[0]}.xlsx`,
        companyName: businessName || getBrandConfig().fullName,
        sheets: [
          {
            sheetName: 'Reports Catalog',
            reportTitle: 'Master ERP Reports Directory & Audit Statements Catalog',
            columns: directoryCols,
            data: exportData,
            summaryRow: false,
            theme: 'emerald'
          }
        ]
      });

      toast.success('Master Reports Directory catalog exported successfully!');
    } catch (err: any) {
      toast.error('Export failed: ' + err.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl flex flex-col gap-6 text-slate-800 dark:text-slate-100 text-xs antialiased font-sans pb-16 pt-2">
      {/* ── BREADCRUMB & METADATA BAR ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] font-mono text-slate-500 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2 uppercase tracking-wider">
          <span className="font-extrabold text-slate-900 dark:text-white">Jawaid Jakwani & Sons</span>
          <span>&gt;</span>
          <span>Operational Ledger</span>
          <span>&gt;</span>
          <span style={{ color: safeAccentText }} className="font-bold">Standard Reports Hub</span>
        </div>
        <div className="flex items-center gap-4">
          <div style={{ backgroundColor: `${accentColor}14`, borderColor: `${accentColor}30`, color: safeAccentText }} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-semibold text-[10px]">
            <span style={{ backgroundColor: accentColor }} className="h-1.5 w-1.5 rounded-full animate-pulse" />
            <span className="font-mono font-bold">AM Active</span>
          </div>
          <div className="flex items-center gap-1 text-slate-400">
            <MdAccessTime size={14} />
            <span>Real-time DB</span>
          </div>
        </div>
      </div>

      {/* ── HEADER BANNER ── */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3.5">
          <div style={{ backgroundColor: `${accentColor}12`, borderColor: `${accentColor}28`, color: safeAccentText }} className="p-3 rounded-xl border shadow-inner shrink-0">
            <MdAssessment size={28} />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white font-sans">
                Reports Directory
              </h1>
              <span style={{ backgroundColor: `${accentColor}15`, borderColor: `${accentColor}35`, color: safeAccentText }} className="font-bold px-2 py-0.5 rounded-md text-[11px] border">
                {!configLoaded ? 'Loading...' : `${activeReportsList.length} Available`}
              </span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
              Drag report cards or whole category boxes to rearrange. Saved automatically in your browser.
            </p>
          </div>
        </div>

        {/* Global Search, View Switcher & Reset Order Controls */}
        <div className="flex items-center gap-2.5 w-full md:w-auto flex-wrap sm:flex-nowrap">
          {/* View Mode Switcher: Grid vs Compact Table */}
          <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
            <button
              type="button"
              onClick={() => handleLayoutChange('grid')}
              title="Card Grid View"
              style={viewLayout === 'grid' ? { color: safeAccentText } : undefined}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewLayout === 'grid'
                  ? 'bg-white dark:bg-slate-900 shadow-xs font-black'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <MdGridView size={16} />
              <span className="hidden sm:inline">Grid</span>
            </button>
            <button
              type="button"
              onClick={() => handleLayoutChange('compact')}
              title="Compact Directory Table View"
              style={viewLayout === 'compact' ? { color: safeAccentText } : undefined}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewLayout === 'compact'
                  ? 'bg-white dark:bg-slate-900 shadow-xs font-black'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <MdViewHeadline size={16} />
              <span className="hidden sm:inline">Compact</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetOrder}
            title="Reset layout and category positions to default"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-xs transition cursor-pointer shrink-0 border border-slate-200 dark:border-slate-700"
          >
            <MdRestartAlt size={16} />
            <span className="hidden sm:inline">Reset Layout</span>
          </button>

          <div className="w-full md:w-80 relative">
            <MdSearch size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reports by name or keyword..."
              className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 cursor-pointer"
              >
                <MdClear size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── QUICK ACCESS & PINNED REPORTS RIBBON ── */}
      {(pinnedReports.length > 0 || recentReports.length > 0) && !searchQuery.trim() && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
          {pinnedReports.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-black text-xs uppercase tracking-wider shrink-0 min-w-[130px]">
                <MdStar size={16} className="text-amber-500" />
                <span>Quick Access:</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {pinnedReports.map((report) => {
                  const Icon = report.icon || MdAssessment;
                  return (
                    <button
                      key={report.id}
                      type="button"
                      onClick={() => handleNavigate(report)}
                      className="group flex items-center gap-2 px-3 py-1.5 bg-slate-50 hover:bg-emerald-50 dark:bg-slate-800/80 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700/60 rounded-xl transition cursor-pointer shadow-xs"
                    >
                      <div className="p-1 rounded bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 group-hover:text-emerald-600 transition">
                        <Icon size={14} />
                      </div>
                      <span className="font-extrabold text-xs text-slate-800 dark:text-slate-200 group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
                        {report.title}
                      </span>
                      <span
                        onClick={(e) => togglePin(report.id, e)}
                        title="Unpin"
                        className="text-amber-400 hover:text-rose-500 p-0.5 rounded opacity-60 group-hover:opacity-100 transition"
                      >
                        <MdStar size={13} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {recentReports.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-slate-400 font-bold text-xs uppercase tracking-wider shrink-0 min-w-[130px]">
                <MdHistory size={16} />
                <span>Recently Run:</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {recentReports.map((report) => {
                  const Icon = report.icon || MdAssessment;
                  return (
                    <button
                      key={report.id}
                      type="button"
                      onClick={() => handleNavigate(report)}
                      className="group flex items-center gap-2 px-2.5 py-1 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 transition cursor-pointer"
                    >
                      <Icon size={13} className="text-slate-400 group-hover:text-emerald-600" />
                      <span className="truncate max-w-[200px]">{report.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {!configLoaded ? (
        <div className="space-y-4 animate-pulse">
          {/* Skeleton Category Tabs */}
          <div className="flex items-center gap-2 overflow-hidden pb-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-9 w-32 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
            ))}
          </div>
          {/* Skeleton 3-Column Report Category Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((col) => (
              <div
                key={col}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-28 rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="h-2.5 w-40 rounded bg-slate-100 dark:bg-slate-800/70" />
                    </div>
                  </div>
                  <div className="h-5 w-7 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
                {[1, 2, 3].map((row) => (
                  <div key={row} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="h-3.5 w-44 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-2.5 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
                    <div className="h-2.5 w-2/3 rounded bg-slate-100 dark:bg-slate-800/70" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
      {/* ── CATEGORY FILTER TABS ── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => handleTabClick('all')}
          style={selectedCategory === 'all' ? { backgroundColor: accentColor, color: getContrastTextColor(accentColor) } : undefined}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs whitespace-nowrap cursor-pointer transition ${
            selectedCategory === 'all'
              ? 'shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <MdCategory size={15} />
          <span>All Reports</span>
          <span
            className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
              selectedCategory === 'all' ? 'bg-black/15 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
            }`}
          >
            {categoryCounts.all}
          </span>
        </button>

        {categoriesList.map((cat) => {
          const CatIcon = cat.icon || MdAssessment;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => handleTabClick(cat.key)}
              style={selectedCategory === cat.key ? { backgroundColor: accentColor, color: getContrastTextColor(accentColor), boxShadow: `0 0 0 2px ${accentColor}40` } : undefined}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs whitespace-nowrap cursor-pointer transition ${
                selectedCategory === cat.key
                  ? 'shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <CatIcon size={15} />
              <span>{cat.title}</span>
              <span
                className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                  selectedCategory === cat.key ? 'bg-black/15 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {categoryCounts[cat.key] || 0}
              </span>
            </button>
          );
        })}

        {/* Main Accounting Reports Shortcut Button (Placed next to Business Overview tab) */}
        <button
          type="button"
          onClick={() => navigate(`${tenantId ? `/${tenantId}` : ''}/Reports/Main-Reports`)}
          title="Open Main Accounting & Financial Reports"
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs whitespace-nowrap cursor-pointer transition border border-indigo-200/80 dark:border-indigo-800/80 bg-indigo-50/80 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 shadow-xs shrink-0"
        >
          <MdReceiptLong size={15} />
          <span>Main Reports</span>
        </button>
      </div>

      {/* ── EXPAND & DRAG ANIMATION STYLES ── */}
      <style>{`
        @keyframes expandDirectoryContainer {
          0% {
            opacity: 0;
            transform: scale(0.92) translateY(20px);
            filter: blur(4px);
          }
          50% {
            filter: blur(0px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
            filter: blur(0px);
          }
        }
        @keyframes reportCardFadeUp {
          0% {
            opacity: 0;
            transform: translateY(16px) scale(0.96);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes dropSettle {
          0% {
            transform: scale(0.96) translateY(-2px);
            box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.45);
          }
          50% {
            transform: scale(1.02) translateY(0);
            box-shadow: 0 12px 28px -4px rgba(16, 185, 129, 0.25);
          }
          100% {
            transform: scale(1) translateY(0);
            box-shadow: none;
          }
        }
        .animate-expand-container {
          animation: expandDirectoryContainer 0.52s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          will-change: transform, opacity, filter;
        }
        .animate-card-item {
          animation: reportCardFadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) backwards;
          will-change: transform, opacity;
        }
        .animate-drop-settle {
          animation: dropSettle 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
          z-index: 20;
        }
        .drag-item-transition {
          transition: transform 0.45s cubic-bezier(0.2, 0.9, 0.3, 1),
                      opacity 0.45s cubic-bezier(0.2, 0.9, 0.3, 1),
                      box-shadow 0.45s cubic-bezier(0.2, 0.9, 0.3, 1),
                      background-color 0.35s ease,
                      border-color 0.35s ease;
        }
      `}</style>

      {/* ── CATEGORIZED REPORTS DISPLAY (EXPANDABLE DIRECTORY) ── */}
      {selectedCategory !== 'all' ? (
        /* Single Selected Category: Expanded Container */
        (() => {
          const category = categoriesList.find((c) => c.key === selectedCategory);
          if (!category) return null;
          const categoryReports = filteredReports.filter((r) => r.category === category.key);
          const CatBannerIcon = category.icon || MdAssessment;

          return (
            <div
              key={category.key}
              style={{ borderColor: `${accentColor}70`, boxShadow: `0 20px 25px -5px ${accentColor}18` }} className="w-full flex flex-col bg-white dark:bg-slate-900 rounded-2xl border overflow-hidden animate-expand-container"
            >
              {/* Category Full-Width Banner Header */}
              <div style={{ backgroundColor: `${accentColor}10`, borderBottomColor: `${accentColor}25` }} className="p-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div style={{ backgroundColor: accentColor, color: getContrastTextColor(accentColor) }} className="p-3 rounded-xl shadow-sm">
                    <CatBannerIcon size={24} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-black text-lg text-slate-900 dark:text-white">
                        {category.title}
                      </h2>
                      <span style={{ backgroundColor: `${accentColor}18`, borderColor: `${accentColor}35`, color: safeAccentText }} className="font-mono text-xs font-black px-2.5 py-0.5 rounded-full border">
                        {categoryReports.length} {categoryReports.length === 1 ? 'Report' : 'Reports'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {category.subtitle}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-xs border border-slate-200 dark:border-slate-700 transition cursor-pointer self-start sm:self-auto shadow-sm"
                >
                  <span>← Back to All Reports</span>
                </button>
              </div>

              {/* 2 or 3 in a row Draggable Reports Grid */}
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4.5 bg-slate-50/30 dark:bg-slate-950/20">
                {categoryReports.map((report, idx) => {
                  const Icon = report.icon || MdAssessment;
                  const isDragging = draggedReportId === report.id;
                  const isJustDropped = justDroppedReportId === report.id;

                  return (
                    <div
                      key={report.id}
                      draggable={true}
                      onDragStart={(e) => handleDragStart(e, report.id)}
                      onDragEnter={() => handleDragEnter(report.id)}
                      onDragOver={handleDragOver}
                      onDragEnd={handleDragEnd}
                      onClick={() => handleNavigate(report)}
                      style={{ animationDelay: `${idx * 40}ms` }}
                      className={`group relative p-4.5 rounded-xl border bg-white dark:bg-slate-900/90 cursor-pointer flex flex-col justify-between gap-4 select-none animate-card-item drag-item-transition ${
                        isDragging
                          ? 'opacity-30 scale-95 border-dashed border-emerald-500 bg-emerald-50/30 dark:bg-emerald-950/30 shadow-inner'
                          : isJustDropped
                          ? 'animate-drop-settle border-emerald-500 ring-2 ring-emerald-500/30'
                          : 'border-slate-200/90 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500/80 hover:shadow-md hover:-translate-y-0.5'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-950/50 text-slate-600 dark:text-slate-300 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors">
                              <Icon size={18} />
                            </div>
                            <div
                              title="Drag to rearrange"
                              className="text-slate-300 group-hover:text-slate-500 cursor-grab active:cursor-grabbing p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MdDragIndicator size={18} />
                            </div>
                            <button
                              type="button"
                              onClick={(e) => togglePin(report.id, e)}
                              title={pinnedIds.includes(report.id) ? "Unpin report" : "Pin to Quick Access"}
                              className={`p-1 rounded-lg transition-colors cursor-pointer ${
                                pinnedIds.includes(report.id)
                                  ? 'text-amber-500 hover:text-amber-600 bg-amber-50 dark:bg-amber-950/40'
                                  : 'text-slate-300 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              {pinnedIds.includes(report.id) ? <MdStar size={16} /> : <MdStarBorder size={16} />}
                            </button>
                          </div>

                          {shouldShowBadge(report) && (
                            <span
                              className={`text-[9px] font-black uppercase px-2 py-0.5 rounded tracking-wide border ${
                                report.badgeType === 'new'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                  : report.badgeType === 'audited'
                                  ? 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                                  : 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800'
                              }`}
                            >
                              {report.badge}
                            </span>
                          )}
                        </div>

                        <div>
                          <h3 className="font-extrabold text-[13px] text-slate-900 dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                            {report.title}
                          </h3>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed line-clamp-3">
                            {report.description}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-bold text-slate-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                        <span>Open Parameter Filter</span>
                        <div className="group-hover:translate-x-1 transition-transform">
                          <MdArrowForward size={15} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()
      ) : (
        /* Compact Directory View OR Card Grid Overview */
        viewLayout === 'compact' ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden animate-expand-container">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase font-black tracking-wider text-slate-500 dark:text-slate-400 font-mono">
                    <th className="p-3 text-center w-10">⭐</th>
                    <th className="p-3 text-center w-12">S#</th>
                    <th className="p-3">Report Title & Description</th>
                    <th className="p-3 w-48">Category Module</th>
                    <th className="p-3 text-center w-28">Status / Badge</th>
                    <th className="p-3 text-right pr-4 w-32">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredReports.map((report, idx) => {
                    const Icon = report.icon || MdAssessment;
                    const catMeta = CATEGORY_META.find((c) => c.key === report.category);
                    const isPinned = pinnedIds.includes(report.id);

                    return (
                      <tr
                        key={report.id}
                        onClick={() => handleNavigate(report)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition group"
                      >
                        <td className="p-3 text-center align-middle" onClick={(e) => togglePin(report.id, e)}>
                          <button
                            type="button"
                            className={`p-1 rounded cursor-pointer ${
                              isPinned
                                ? 'text-amber-500'
                                : 'text-slate-300 hover:text-amber-500 opacity-60 group-hover:opacity-100 transition'
                            }`}
                          >
                            {isPinned ? <MdStar size={16} /> : <MdStarBorder size={16} />}
                          </button>
                        </td>
                        <td className="p-3 text-center text-slate-400 font-mono font-bold align-middle">
                          {idx + 1}
                        </td>
                        <td className="p-3 align-middle">
                          <div className="flex items-center gap-2.5">
                            <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:text-emerald-600 transition shrink-0">
                              <Icon size={16} />
                            </div>
                            <div>
                              <div className="font-extrabold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                                {report.title}
                              </div>
                              <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                                {report.description}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-3 align-middle">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {catMeta?.title || report.category}
                          </span>
                        </td>
                        <td className="p-3 text-center align-middle">
                          {shouldShowBadge(report) && (
                            <span
                              className={`text-[9px] font-black uppercase px-2 py-0.5 rounded tracking-wide border ${
                                report.badgeType === 'new'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                  : report.badgeType === 'audited'
                                  ? 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                                  : 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800'
                              }`}
                            >
                              {report.badge}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-right pr-4 align-middle">
                          <span style={{ color: safeAccentText }} className="inline-flex items-center gap-1 text-xs font-bold group-hover:translate-x-1 transition-transform">
                            <span>Open</span>
                            <MdArrowForward size={14} />
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
        /* All Categories Overview Grid with Responsive CSS Columns (Zero vertical gaps) */
        <div className="columns-1 md:columns-2 lg:columns-3 gap-6 animate-expand-container">
          {categoriesList.map((category, catIdx) => {
            const categoryReports = filteredReports.filter((r) => r.category === category.key);
            if (categoryReports.length === 0 && searchQuery) return null;
            const isCatDragging = draggedCatKey === category.key;
            const isCatJustDropped = justDroppedCatKey === category.key;
            const isCollapsed = Boolean(collapsedCats[category.key]);

            return (
              <div
                id={`category-container-${category.key}`}
                key={category.key}
                draggable={true}
                onDragStart={(e) => handleCatDragStart(e, category.key)}
                onDragEnter={() => handleCatDragEnter(category.key)}
                onDragOver={handleCatDragOver}
                onDragEnd={handleCatDragEnd}
                style={{ animationDelay: `${catIdx * 35}ms` }}
                className={`break-inside-avoid inline-block w-full mb-6 bg-white dark:bg-slate-900 rounded-2xl border shadow-sm overflow-hidden select-none animate-card-item drag-item-transition ${
                  isCatDragging
                    ? 'opacity-30 scale-[0.97] border-dashed border-emerald-500 shadow-inner'
                    : isCatJustDropped
                    ? 'animate-drop-settle border-emerald-500 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:shadow-md'
                }`}
              >
                {/* Card Header with Category Drag Grip & Collapse Control */}
                <div
                  className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between cursor-pointer"
                  onClick={() => toggleCatCollapse(category.key)}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      title="Drag entire category column to rearrange"
                      className="text-slate-300 hover:text-slate-600 dark:hover:text-slate-300 cursor-grab active:cursor-grabbing p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MdDragIndicator size={18} />
                    </div>
                    {(() => {
                      const pal = CATEGORY_PALETTES[category.key] || CATEGORY_PALETTES.sales;
                      return (
                        <div className={`p-2 rounded-lg ${pal.bg} ${pal.text} ${pal.border} ${pal.darkBg} ${pal.darkText} ${pal.darkBorder} border shrink-0`}>
                          {category.icon ? <category.icon size={18} /> : <MdAssessment size={18} />}
                        </div>
                      );
                    })()}
                    <div>
                      <h2 className="font-extrabold text-sm text-slate-900 dark:text-white">
                        {category.title}
                      </h2>
                      <p className="text-[10px] text-slate-400 dark:text-slate-400 truncate max-w-[160px]">
                        {category.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <span className="font-mono text-[11px] font-black text-slate-500 bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                      {categoryReports.length}
                    </span>
                    <button
                      type="button"
                      title={isCollapsed ? "Expand category" : "Collapse category"}
                      onClick={() => toggleCatCollapse(category.key)}
                      className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition cursor-pointer"
                    >
                      {isCollapsed ? <MdKeyboardArrowDown size={18} /> : <MdKeyboardArrowUp size={18} />}
                    </button>
                  </div>
                </div>

                {/* Draggable Reports List with Smooth Collapsible Height */}
                <div
                  className={`divide-y divide-slate-100 dark:divide-slate-800/60 transition-all duration-300 ease-in-out overflow-hidden ${
                    isCollapsed || draggedCatKey ? 'max-h-0 opacity-0 pointer-events-none' : 'max-h-[1400px] opacity-100'
                  }`}
                >
                  {categoryReports.map((report) => {
                    const Icon = report.icon || MdAssessment;
                    const isDragging = draggedReportId === report.id;
                    const isJustDropped = justDroppedReportId === report.id;

                    return (
                      <div
                        key={report.id}
                        draggable={true}
                        onDragStart={(e) => handleDragStart(e, report.id)}
                        onDragEnter={(e) => {
                          e.stopPropagation();
                          handleDragEnter(report.id);
                        }}
                        onDragOver={handleDragOver}
                        onDragEnd={handleDragEnd}
                        onClick={() => handleNavigate(report)}
                        className={`group p-3.5 cursor-pointer drag-item-transition flex items-start justify-between gap-3 select-none ${
                          isDragging
                            ? 'opacity-30 scale-[0.98] bg-emerald-100/60 dark:bg-emerald-950/40 border-y border-dashed border-emerald-500'
                            : isJustDropped
                            ? 'animate-drop-settle bg-emerald-50/70 dark:bg-emerald-950/30'
                            : 'hover:bg-emerald-50/50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 flex-1">
                          <div
                            title="Drag to rearrange"
                            className="text-slate-300 group-hover:text-slate-500 cursor-grab active:cursor-grabbing p-0.5 mt-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MdDragIndicator size={16} />
                          </div>
                          <div className="mt-0.5 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors shrink-0">
                            <Icon size={16} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-slate-800 dark:text-slate-200 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors text-xs leading-tight">
                                {report.title}
                              </h3>
                              {shouldShowBadge(report) && (
                                <span
                                  className={`text-[9px] font-black uppercase px-1.5 py-0.2 rounded tracking-wide border ${
                                    report.badgeType === 'new'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                      : report.badgeType === 'audited'
                                      ? 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                                      : 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800'
                                  }`}
                                >
                                  {report.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-1 leading-normal line-clamp-2">
                              {report.description}
                            </p>
                          </div>
                        </div>

                        <div className="mt-1 text-slate-300 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-hover:translate-x-0.5 transition shrink-0">
                          <MdArrowForward size={16} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )
    )}

      {/* Empty State */}
      {filteredReports.length === 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
          <MdSearch size={36} className="mx-auto text-slate-300 mb-2" />
          <h3 className="font-bold text-sm text-slate-700 dark:text-slate-200">No reports found</h3>
          <p className="text-xs text-slate-400 mt-1">
            No report matching "{searchQuery}" found in the directory.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}
            style={{ backgroundColor: accentColor, color: getContrastTextColor(accentColor) }} className="mt-4 px-4 py-1.5 rounded-lg font-bold text-xs cursor-pointer transition hover:opacity-90"
          >
            Clear Search
          </button>
        </div>
      )}
        </>
      )}

      {/* ── RECENT BATCH EXPORTS FOOTER ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl">
            <MdFileDownload size={22} />
          </div>
          <div>
            <h4 className="font-black text-xs text-slate-900 dark:text-white">
              Master Operational Batch Export
            </h4>
            <p className="text-[11px] text-slate-500">
              Download the comprehensive catalog and operational audit directory for Excel & external verification.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={exporting}
          onClick={handleBatchExport}
          style={{ backgroundColor: accentColor, color: getContrastTextColor(accentColor) }} className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold cursor-pointer transition shadow-sm hover:opacity-90 disabled:opacity-50 whitespace-nowrap text-xs"
        >
          <MdFileDownload size={16} />
          <span>{exporting ? 'Exporting...' : 'Export Directory (.xlsx)'}</span>
        </button>
      </div>
    </div>
  );
};

export default ReportDashboard;
