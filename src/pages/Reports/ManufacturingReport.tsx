import React, { useEffect, useMemo, useState } from 'react';
import {
  MdPrecisionManufacturing,
  MdSearch,
  MdPrint,
  MdDownload,
  MdWarningAmber,
  MdCheckCircle,
  MdRefresh,
} from 'react-icons/md';
import { productionOrderService, ProductionOrder } from '../../service/productionOrderService';
import Spinner from '../../ui/Spinner';

const ManufacturingReport: React.FC = () => {
  const [orders, setOrders] = useState<ProductionOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [expiryFilter, setExpiryFilter] = useState<'ALL' | 'EXPIRING_SOON' | 'EXPIRED'>('ALL');

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await productionOrderService.getAll();
      setOrders(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getExpiryState = (expDate?: string) => {
    if (!expDate) return 'NONE';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(expDate);
    if (isNaN(exp.getTime())) return 'NONE';
    const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'EXPIRED';
    if (diffDays <= 60) return 'EXPIRING_SOON';
    return 'VALID';
  };

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter(o => {
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      const expState = getExpiryState(o.exp_date);
      if (expiryFilter === 'EXPIRED' && expState !== 'EXPIRED') return false;
      if (expiryFilter === 'EXPIRING_SOON' && expState !== 'EXPIRING_SOON') return false;
      if (!q) return true;
      return (
        String(o.order_number || '').toLowerCase().includes(q) ||
        String(o.batch_number || '').toLowerCase().includes(q) ||
        String(o.finished_product_name || '').toLowerCase().includes(q) ||
        String(o.destination_warehouse || '').toLowerCase().includes(q)
      );
    });
  }, [orders, searchTerm, statusFilter, expiryFilter]);

  const summary = useMemo(() => {
    let totalBatches = 0;
    let totalOutput = 0;
    let totalWastage = 0;
    let totalCost = 0;

    filteredOrders.forEach(o => {
      totalBatches += 1;
      totalOutput += Number(o.completed_quantity || (o.status === 'Completed' ? o.target_quantity : 0) || 0);
      totalWastage += Number(o.wastage_quantity || 0);
      totalCost += Number(o.actual_total_cost || o.estimated_total_cost || 0);
    });

    return { totalBatches, totalOutput, totalWastage, totalCost };
  }, [filteredOrders]);

  const handleExportCsv = () => {
    const headers = [
      'Work Order #',
      'Batch #',
      'Finished Product',
      'Status',
      'Destination Warehouse',
      'MFG Date',
      'EXP Date',
      'Target Qty',
      'Completed Qty',
      'Wastage Qty',
      'UOM',
      'QC Status',
      'Total Cost',
      'Unit Cost',
    ];
    const rows = filteredOrders.map(o => [
      o.order_number,
      o.batch_number || '',
      o.finished_product_name,
      o.status,
      o.destination_warehouse,
      o.mfg_date || '',
      o.exp_date || '',
      o.target_quantity,
      o.completed_quantity || 0,
      o.wastage_quantity || 0,
      o.uom || 'PCS',
      o.qc_checklist?.qc_status || 'Pending',
      Number(o.actual_total_cost || o.estimated_total_cost || 0).toFixed(2),
      Number(o.actual_unit_cost || o.estimated_unit_cost || 0).toFixed(2),
    ]);
    const csv = [headers, ...rows]
      .map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `manufacturing-batch-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-white dark:bg-boxdark rounded-2xl border border-stroke dark:border-strokedark p-5 shadow-default flex flex-col md:flex-row md:items-center justify-between gap-4 print:border-none print:shadow-none">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-600/10 text-emerald-600 flex items-center justify-center text-2xl">
            <MdPrecisionManufacturing />
          </div>
          <div>
            <h1 className="text-lg font-black text-black dark:text-white">
              Manufacturing & Batch Expiry Report
            </h1>
            <p className="text-xs text-gray-500">
              Track production yields, batch traceability, expiry dates, wastage & actual batch cost
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-meta-4 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 cursor-pointer transition"
          >
            <MdRefresh /> Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition"
          >
            <MdDownload /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer transition"
          >
            <MdPrint /> Print
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-boxdark rounded-2xl border border-stroke dark:border-strokedark p-4 shadow-default">
          <span className="text-[11px] font-bold uppercase text-gray-400 block">Total Batches</span>
          <span className="text-2xl font-black text-black dark:text-white mt-1 block">
            {summary.totalBatches.toLocaleString()}
          </span>
        </div>
        <div className="bg-white dark:bg-boxdark rounded-2xl border border-stroke dark:border-strokedark p-4 shadow-default">
          <span className="text-[11px] font-bold uppercase text-gray-400 block">Manufactured Output</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">
            {summary.totalOutput.toLocaleString()}
          </span>
        </div>
        <div className="bg-white dark:bg-boxdark rounded-2xl border border-stroke dark:border-strokedark p-4 shadow-default">
          <span className="text-[11px] font-bold uppercase text-gray-400 block">Wastage / Breakage</span>
          <span className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1 block">
            {summary.totalWastage.toLocaleString()}
          </span>
        </div>
        <div className="bg-white dark:bg-boxdark rounded-2xl border border-stroke dark:border-strokedark p-4 shadow-default">
          <span className="text-[11px] font-bold uppercase text-gray-400 block">Total Batch Valuation</span>
          <span className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1 block">
            Rs. {Math.round(summary.totalCost).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-boxdark rounded-2xl border border-stroke dark:border-strokedark p-4 shadow-default flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="relative flex-1 min-w-[220px]">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search Work Order #, Batch #, Product, Warehouse..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-stroke dark:border-strokedark bg-slate-50 dark:bg-meta-4 text-black dark:text-white focus:border-primary outline-none"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="text-xs font-bold px-3 py-2 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-meta-4 text-black dark:text-white cursor-pointer outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="Completed">Completed</option>
            <option value="In Progress">In Progress</option>
            <option value="Planned">Planned</option>
            <option value="Draft">Draft</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <select
            value={expiryFilter}
            onChange={e => setExpiryFilter(e.target.value as any)}
            className="text-xs font-bold px-3 py-2 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-meta-4 text-black dark:text-white cursor-pointer outline-none"
          >
            <option value="ALL">All Expiry Dates</option>
            <option value="EXPIRING_SOON">Expiring Within 60 Days</option>
            <option value="EXPIRED">Expired Batches</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-boxdark rounded-2xl border border-stroke dark:border-strokedark shadow-default overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3">
            <Spinner size="w-8 h-8" color="border-emerald-600" />
            <span className="text-xs text-gray-500 font-semibold">Loading manufacturing batches...</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500">
            No production batches match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-stroke dark:border-strokedark bg-slate-50 dark:bg-meta-4/30 text-[10px] font-black uppercase text-gray-500">
                  <th className="py-3 px-4">Order / Batch</th>
                  <th className="py-3 px-4">Finished Product</th>
                  <th className="py-3 px-4">Warehouse</th>
                  <th className="py-3 px-4">MFG / EXP Date</th>
                  <th className="py-3 px-4 text-right">Target / Yield</th>
                  <th className="py-3 px-4 text-right">Wastage</th>
                  <th className="py-3 px-4 text-center">QC</th>
                  <th className="py-3 px-4 text-right">Batch Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-strokedark">
                {filteredOrders.map(o => {
                  const expState = getExpiryState(o.exp_date);
                  const totalCost = Number(o.actual_total_cost || o.estimated_total_cost || 0);
                  const unitCost = Number(o.actual_unit_cost || o.estimated_unit_cost || 0);
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/70 dark:hover:bg-meta-4/20">
                      <td className="py-3 px-4">
                        <span className="font-mono font-black text-black dark:text-white block">
                          {o.order_number}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold">
                          {o.batch_number || '—'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-black dark:text-white">
                        {o.finished_product_name}
                        <span className="block text-[10px] text-gray-400 font-normal">
                          Status: {o.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-300 font-medium">
                        {o.destination_warehouse}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        <span className="block text-gray-600 dark:text-gray-300">
                          MFG: {o.mfg_date || '—'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            expState === 'EXPIRED'
                              ? 'text-rose-600 dark:text-rose-400'
                              : expState === 'EXPIRING_SOON'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          EXP: {o.exp_date || '—'}
                          {expState === 'EXPIRED' && <MdWarningAmber title="Expired" />}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        <span className="font-black text-black dark:text-white block">
                          {(o.completed_quantity || 0).toLocaleString()} / {o.target_quantity.toLocaleString()} {o.uom}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400">
                        {(o.wastage_quantity || 0).toLocaleString()} {o.uom}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            o.qc_checklist?.qc_status === 'Passed'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : o.qc_checklist?.qc_status === 'Failed'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                          }`}
                        >
                          {o.qc_checklist?.qc_status === 'Passed' && <MdCheckCircle />}
                          {o.qc_checklist?.qc_status || 'Pending'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        <span className="font-black text-black dark:text-white block">
                          Rs. {Math.round(totalCost).toLocaleString()}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          Rs. {Number(unitCost.toFixed(2)).toLocaleString()}/{o.uom}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManufacturingReport;
