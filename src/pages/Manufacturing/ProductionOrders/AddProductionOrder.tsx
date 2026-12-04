import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  MdArrowBack,
  MdSave,
  MdPlayArrow,
  MdPrecisionManufacturing,
  MdLayers,
  MdLocationOn,
  MdDateRange,
  MdScience,
  MdOutlineQrCode,
  MdWarningAmber,
  MdClose,
  MdAddShoppingCart
} from 'react-icons/md';
import { supabase } from '../../../Context/supabaseClient';
import { bomService, BomHeader } from '../../../service/bomService';
import { decomposeStockIntoChain, getProductUomConversionFactor } from '../../../utils/looseUomHelpers';
import ChainedUomInputGrid from '../../../components/ChainedUomInputGrid';
import { SearchableDropdown } from '../../../components/SearchableDropdown';
import {
  fetchStockDataset,
  getWarehouseAvailableStock,
  getTotalAvailableStockSync
} from '../../../utils/stockCalculator';
import { fetchWorkflowSettings } from '../../../service/workflowSettingsService';
import {
  productionOrderService,
  ProductionOrder,
  ProductionOrderMaterial
} from '../../../service/productionOrderService';
import Spinner from '../../../ui/Spinner';

const AddProductionOrder: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [boms, setBoms] = useState<BomHeader[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<any[]>([]);
  const [targetTierQuantities, setTargetTierQuantities] = useState<Record<string, number>>({});
  const [targetGridKey, setTargetGridKey] = useState<number>(0);
  const [locations, setLocations] = useState<string[]>([]);
  const [stockDataset, setStockDataset] = useState<any>(null);
  const [allowNegativeStock, setAllowNegativeStock] = useState<boolean>(true);
  const [shortagePopupItems, setShortagePopupItems] = useState<Array<{
    itemName: string;
    requiredText: string;
    availableText: string;
  }> | null>(null);
  const [pendingSubmitStatus, setPendingSubmitStatus] = useState<'Draft' | 'Planned' | 'In Progress'>('Planned');

  // Form State
  const [selectedBomId, setSelectedBomId] = useState<string>('');
  const [orderNumber, setOrderNumber] = useState<string>('');
  const [batchNumber, setBatchNumber] = useState<string>('');
  const [mfgDate, setMfgDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [expDate, setExpDate] = useState<string>(
    new Date(Date.now() + 86400000 * 365 * 2).toISOString().split('T')[0]
  );
  const [targetQuantity, setTargetQuantity] = useState<number>(1000);
  const [sourceWarehouse, setSourceWarehouse] = useState<string>('');
  const [materialWarehouses, setMaterialWarehouses] = useState<Record<string, string>>({});
  const [destinationWarehouse, setDestinationWarehouse] = useState<string>('');
  const [plannedStartDate, setPlannedStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [plannedCompletionDate, setPlannedCompletionDate] = useState<string>(
    new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );
  const [priority, setPriority] = useState<'Low' | 'Normal' | 'High' | 'Urgent'>('Normal');
  const [supervisor, setSupervisor] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [status, setStatus] = useState<'Draft' | 'Planned' | 'In Progress'>('Planned');

  // Load initial data
  useEffect(() => {
    const initData = async () => {
      try {
        setLoading(true);

        // Fetch BOMs, Warehouses, Stock Balances, and Workflow Settings in parallel
        const [loadedBoms, locRes, dataset, wfSettings, prodRes] = await Promise.all([
          bomService.getAll(),
          supabase.from('inventory_locations').select('name').order('name', { ascending: true }),
          fetchStockDataset().catch(() => null),
          fetchWorkflowSettings().catch(() => null),
          supabase.from('products').select('product_name, uom, loose_uom, loose_conversion_ratio, multi_loose_units')
        ]);

        setBoms(loadedBoms);
        if (prodRes?.data) setCatalogProducts(prodRes.data);
        setStockDataset(dataset);
        if (wfSettings) {
          setAllowNegativeStock(wfSettings.allow_negative_stock !== false);
        }

        const extractedLocations = Array.from(
          new Set(
            (locRes.data || [])
              .map((l: any) => l.name || l.location_name)
              .filter(Boolean)
          )
        );
        setLocations(extractedLocations);
        if (!isEditMode && extractedLocations.length > 0) {
          setSourceWarehouse(prev => prev || extractedLocations[0]);
          setDestinationWarehouse(prev => prev || extractedLocations[0]);
        }

        if (isEditMode && id) {
          const existing = await productionOrderService.getById(id);
          if (existing) {
            setSelectedBomId(existing.bom_id);
            setOrderNumber(existing.order_number);
            setBatchNumber(existing.batch_number || '');
            setMfgDate(existing.mfg_date || new Date().toISOString().split('T')[0]);
            setExpDate(existing.exp_date || new Date(Date.now() + 86400000 * 730).toISOString().split('T')[0]);
            setTargetQuantity(existing.target_quantity);
            setSourceWarehouse(existing.source_warehouse);
            setDestinationWarehouse(existing.destination_warehouse);
            const loadedWhMap: Record<string, string> = {};
            (existing.materials || []).forEach((m: any, idx: number) => {
              const key = String(m.item_code || m.item_name || idx);
              if (m.source_warehouse) loadedWhMap[key] = m.source_warehouse;
            });
            setMaterialWarehouses(loadedWhMap);
            setPlannedStartDate(existing.planned_start_date);
            setPlannedCompletionDate(existing.planned_completion_date);
            setPriority(existing.priority);
            setSupervisor(existing.supervisor || '');
            setNotes(existing.notes || '');
            setStatus(existing.status === 'Completed' ? 'Completed' : (existing.status as any));
          } else {
            toast.error('Work order not found');
            navigate('/Manufacturing/production-orders');
          }
        } else {
          const [nextNo, nextBatch] = await Promise.all([
            productionOrderService.generateNextOrderNumber(),
            productionOrderService.generateNextBatchNumber()
          ]);
          setOrderNumber(nextNo);
          setBatchNumber(nextBatch);
        }
      } catch (err: any) {
        toast.error('Failed to initialize: ' + err.message);
      } finally {
        setLoading(false);
      }
    };

    initData();
  }, [id, isEditMode, navigate]);

  // Selected BOM reference
  const selectedBom = useMemo(() => {
    return boms.find(b => String(b.id) === String(selectedBomId)) || null;
  }, [boms, selectedBomId]);

  const selectedFinishedProduct = useMemo(() => {
    if (!selectedBom?.finished_product_name) return null;
    const n = selectedBom.finished_product_name.trim().toLowerCase();
    return catalogProducts.find(p => String(p.product_name || '').trim().toLowerCase() === n) || null;
  }, [selectedBom, catalogProducts]);

  const finishedProductTiers = useMemo(() => {
    if (!selectedFinishedProduct) return [];
    const tiers: Array<{ uom: string; ratio: number }> = [];
    const baseU = String(selectedFinishedProduct.uom || '').trim().toUpperCase();
    if (selectedFinishedProduct.loose_uom && Number(selectedFinishedProduct.loose_conversion_ratio || 0) > 1) {
      const lu = String(selectedFinishedProduct.loose_uom).trim().toUpperCase();
      if (lu && lu !== baseU) {
        tiers.push({ uom: lu, ratio: Number(selectedFinishedProduct.loose_conversion_ratio) });
      }
    }
    const multi = Array.isArray(selectedFinishedProduct.multi_loose_units)
      ? selectedFinishedProduct.multi_loose_units
      : [];
    multi.forEach((t: any) => {
      const tu = String(t.uom || '').trim().toUpperCase();
      const tr = Number(t.ratio) || 0;
      if (tu && tr > 0 && tu !== baseU && !tiers.some(x => x.uom === tu)) {
        tiers.push({ uom: tu, ratio: tr });
      }
    });
    return tiers;
  }, [selectedFinishedProduct]);

  useEffect(() => {
    if (!selectedBom) return;
    const defQty = Number(selectedBom.batch_quantity) || 1;
    const defUom = String(selectedBom.uom || 'PCS').trim().toUpperCase();
    if (!isEditMode) {
      setTargetQuantity(defQty);
      setTargetTierQuantities({ [defUom]: defQty });
    } else {
      setTargetTierQuantities({ [defUom]: targetQuantity });
    }
  }, [selectedBomId, selectedBom?.uom, selectedBom?.batch_quantity]);

  // Overhead/Labor scaling vs BOM batch size, while BOM items are per-1-unit and scale by targetQuantity
  const scalingFactor = useMemo(() => {
    if (!selectedBom || !selectedBom.batch_quantity || selectedBom.batch_quantity <= 0) return 1;
    return targetQuantity / selectedBom.batch_quantity;
  }, [selectedBom, targetQuantity]);

  // Dynamically scaled materials (BOM items define consumption per 1 unit, so multiply by targetQuantity)
  const scaledMaterials: ProductionOrderMaterial[] = useMemo(() => {
    if (!selectedBom) return [];
    const qtyScale = Number(targetQuantity) > 0 ? Number(targetQuantity) : 1;
    return (selectedBom.items || []).map((item, idx) => {
      const scaledReq = Number((Number(item.quantity || 0) * qtyScale).toFixed(10));
      const unitCost = Number(item.unit_cost || 0);
      const perUnitCost = Number(item.total_cost || 0) > 0 ? Number(item.total_cost) : Number(item.quantity || 0) * unitCost;
      const totalCost = Number((perUnitCost * qtyScale).toFixed(2));
      const matKey = String(item.item_code || item.item_name || idx);

      return {
        id: `mat-${idx}-${item.id || item.item_code}`,
        item_id: item.item_id,
        item_name: item.item_name,
        item_code: item.item_code,
        required_qty: scaledReq,
        consumed_qty: scaledReq,
        uom: item.uom,
        unit_cost: unitCost,
        total_cost: totalCost,
        item_type: item.item_type || 'Chemical',
        allow_loose: item.allow_loose,
        loose_uom: item.loose_uom,
        loose_ratio: item.loose_ratio,
        multi_loose_units: item.multi_loose_units,
        loose_quantity: item.allow_loose && item.loose_ratio ? Math.round(scaledReq * item.loose_ratio) : undefined,
        wastage_percentage: item.wastage_percentage,
        source_warehouse: materialWarehouses[matKey] || undefined,
        notes: item.notes
      };
    });
  }, [selectedBom, targetQuantity, materialWarehouses]);

  // Financial Cost Breakdown
  const financialTotals = useMemo(() => {
    const rawMaterialCost = scaledMaterials.reduce((sum, m) => sum + m.total_cost, 0);
    const laborCost = Number(((selectedBom?.labor_cost || 0) * scalingFactor).toFixed(2));
    const overheadCost = Number(((selectedBom?.overhead_cost || 0) * scalingFactor).toFixed(2));
    const totalCost = rawMaterialCost + laborCost + overheadCost;
    const unitCost = targetQuantity > 0 ? Number((totalCost / targetQuantity).toFixed(2)) : 0;

    return {
      rawMaterialCost,
      laborCost,
      overheadCost,
      totalCost,
      unitCost
    };
  }, [scaledMaterials, selectedBom, scalingFactor, targetQuantity]);

  // Check per-material availability in the row's selected warehouse (or across all locations if unselected)
  const materialAvailability = useMemo(() => {
    return scaledMaterials.map((mat, idx) => {
      const matKey = String(mat.item_code || mat.item_name || idx);
      const selectedWh = materialWarehouses[matKey] || '';
      const availQty = stockDataset
        ? (selectedWh
            ? getWarehouseAvailableStock(mat.item_name, selectedWh, stockDataset, mat.item_code)
            : getTotalAvailableStockSync(mat.item_name, stockDataset, mat.item_code))
        : 0;
      const hasLooseInfo = Boolean(
        mat.allow_loose ||
        (mat.loose_uom && Number(mat.loose_ratio || 0) > 1) ||
        (Array.isArray((mat as any).multi_loose_units) && (mat as any).multi_loose_units.length > 0)
      );
      const prodMeta = {
        uom: mat.uom,
        loose_uom: mat.loose_uom,
        loose_conversion_ratio: mat.loose_ratio,
        multi_loose_units: (mat as any).multi_loose_units,
      };
      const decompReq = hasLooseInfo
        ? decomposeStockIntoChain(mat.required_qty, mat.uom, prodMeta)
        : null;
      const requiredText = decompReq
        ? decompReq.formattedText
        : `${Number(mat.required_qty.toFixed(4)).toLocaleString()} ${mat.uom}`;
      const isBelowMinUnit = decompReq
        ? decompReq.parts.every(p => Number(p.qty) === 0)
        : mat.required_qty <= 0;

      let totalSmallestPerBase = 1;
      let smallestUom = String(mat.uom || 'PCS').toUpperCase();
      if (hasLooseInfo) {
        const multi = Array.isArray((mat as any).multi_loose_units) ? (mat as any).multi_loose_units : [];
        if (multi.length > 0) {
          multi.forEach((t: any) => {
            const r = Number(t.ratio) || 0;
            if (t.uom && r > 0) {
              totalSmallestPerBase *= r;
              smallestUom = String(t.uom).trim().toUpperCase();
            }
          });
        } else if (mat.loose_uom && Number(mat.loose_ratio || 0) > 0) {
          totalSmallestPerBase = Number(mat.loose_ratio);
          smallestUom = String(mat.loose_uom).trim().toUpperCase();
        }
      }
      const exactSmallest = mat.required_qty * totalSmallestPerBase;
      const hasFractionalSmallest =
        !isBelowMinUnit && Math.abs(exactSmallest - Math.round(exactSmallest)) > 1e-4;

      const availableText = hasLooseInfo
        ? decomposeStockIntoChain(availQty, mat.uom, prodMeta).formattedText
        : `${Number(availQty.toFixed(4)).toLocaleString()} ${mat.uom}`;
      const isShort = availQty + 1e-10 < mat.required_qty;
      return {
        availQty,
        requiredText,
        availableText,
        isShort,
        isBelowMinUnit,
        hasFractionalSmallest,
        exactSmallest,
        smallestUom,
        selectedWh
      };
    });
  }, [scaledMaterials, materialWarehouses, stockDataset]);

  const validBatchSuggestions = useMemo(() => {
    const hasInvalid = materialAvailability.some(m => m.isBelowMinUnit || m.hasFractionalSmallest);
    if (!hasInvalid || !selectedBom) return [];

    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const lcm = (a: number, b: number): number => (a === 0 || b === 0 ? 0 : Math.abs((a * b) / gcd(a, b)));

    // Output product's smallest unit per 1 BOM unit
    let outputSmallestPerBomUom = 1;
    if (selectedFinishedProduct && finishedProductTiers.length > 0) {
      const bomFactor = getProductUomConversionFactor(selectedFinishedProduct, selectedBom.uom) || 1;
      const totalOutSmallest = finishedProductTiers.reduce((acc, t) => acc * t.ratio, 1);
      outputSmallestPerBomUom = totalOutSmallest / bomFactor;
    }

    let stepInSmallestOut = 1;
    for (const bomItem of selectedBom.items || []) {
      let matSmallest = 1;
      const multi = Array.isArray((bomItem as any).multi_loose_units) ? (bomItem as any).multi_loose_units : [];
      if (multi.length > 0) {
        multi.forEach((t: any) => {
          const r = Number(t.ratio) || 0;
          if (t.uom && r > 0) matSmallest *= r;
        });
      } else if (bomItem.loose_uom && Number(bomItem.loose_ratio || 0) > 0) {
        matSmallest = Number(bomItem.loose_ratio);
      }

      const perSmallestOut = (Number(bomItem.quantity || 0) * matSmallest) / outputSmallestPerBomUom;
      if (perSmallestOut <= 0) continue;

      // Approximate denominator up to 10000
      const scale = 10000;
      const num = Math.round(perSmallestOut * scale);
      const g = gcd(num, scale);
      const den = scale / g;
      if (den > 1 && den <= 10000) {
        stepInSmallestOut = lcm(stepInSmallestOut, den);
        if (stepInSmallestOut > 100000) {
          stepInSmallestOut = 1;
          break;
        }
      }
    }

    const stepInBomUom = stepInSmallestOut / outputSmallestPerBomUom;
    if (!stepInBomUom || stepInBomUom <= 0) return [];

    const k = targetQuantity / stepInBomUom;
    const prevQty = Number((Math.floor(k - 1e-9) * stepInBomUom).toFixed(10));
    const nextQty = Number((Math.ceil(k + 1e-9) * stepInBomUom).toFixed(10));

    const results: Array<{ qty: number; label: string; tierMap: Record<string, number> }> = [];
    const buildSuggestion = (q: number) => {
      if (finishedProductTiers.length > 0 && selectedFinishedProduct) {
        const bomFactor = getProductUomConversionFactor(selectedFinishedProduct, selectedBom.uom) || 1;
        const decomp = decomposeStockIntoChain(q / bomFactor, selectedFinishedProduct.uom, selectedFinishedProduct);
        const nonZero = decomp.parts.filter(p => Number(p.qty) > 0);
        const tierMap: Record<string, number> = {};
        nonZero.forEach(p => {
          tierMap[String(p.uom).toUpperCase()] = Number(p.qty);
        });
        const label =
          nonZero.length > 0
            ? nonZero.map(p => `${Number(p.qty).toLocaleString()} ${p.uom}`).join(' + ')
            : decomp.formattedText;
        return { qty: q, label, tierMap };
      }
      return {
        qty: q,
        label: `${Number(q.toFixed(4)).toLocaleString()} ${selectedBom.uom}`,
        tierMap: { [String(selectedBom.uom).toUpperCase()]: q },
      };
    };

    if (prevQty > 0) results.push(buildSuggestion(prevQty));
    if (nextQty > 0 && nextQty !== prevQty) results.push(buildSuggestion(nextQty));
    return results;
  }, [materialAvailability, selectedBom, selectedFinishedProduct, finishedProductTiers, targetQuantity]);

  const handleOrderShortMaterials = () => {
    const shortItems = scaledMaterials
      .map((mat, idx) => {
        const info = materialAvailability[idx];
        if (!info?.isShort) return null;
        const shortQty = Math.max(0, Number((mat.required_qty - Math.max(0, info.availQty)).toFixed(4)));
        return {
          itemName: mat.item_name,
          itemCode: mat.item_code || '',
          shortQty: shortQty > 0 ? shortQty : mat.required_qty,
          uom: mat.uom,
          unitCost: mat.unit_cost,
          warehouse: info.selectedWh || sourceWarehouse || '',
        };
      })
      .filter(Boolean);

    if (shortItems.length === 0) {
      toast.success('No material shortages to order');
      return;
    }

    navigate('/Purchase/Purchases/Add', {
      state: {
        importMrpItems: shortItems,
        mrpNote: `MRP Purchase for ${orderNumber || 'Work Order'} (${selectedBom?.finished_product_name || ''})`,
      },
    });
  };

  // Handle Saving / Starting
  const handleSubmit = async (targetStatus?: 'Draft' | 'Planned' | 'In Progress', bypassStockCheck = false) => {
    if (!selectedBom) {
      toast.error('Please select an active BOM formulation');
      return;
    }
    if (targetQuantity <= 0) {
      toast.error('Target quantity must be greater than zero');
      return;
    }
    if (!batchNumber.trim()) {
      toast.error('Please specify a traceable Batch Number');
      return;
    }
    if (!sourceWarehouse || !destinationWarehouse) {
      toast.error('Please choose source and destination warehouses');
      return;
    }

    const belowMinList = scaledMaterials.filter((_, idx) => materialAvailability[idx]?.isBelowMinUnit);
    if (belowMinList.length > 0) {
      toast.error(
        `Batch output is too small: "${belowMinList[0].item_name}" requires less than 1 unit of its smallest UOM. Please increase Target Batch Output.`
      );
      return;
    }

    const fracList = scaledMaterials
      .map((mat, idx) => ({ mat, info: materialAvailability[idx] }))
      .filter(x => x.info?.hasFractionalSmallest);
    if (fracList.length > 0) {
      const f = fracList[0];
      toast.error(
        `Fractional quantity not allowed: "${f.mat.item_name}" requires ${Number(f.info.exactSmallest.toFixed(2))} ${f.info.smallestUom}. Adjust Target Batch Output to a whole-unit multiple.`
      );
      return;
    }

    const chosenStatus = targetStatus || status;
    if (!bypassStockCheck) {
      const shortList = scaledMaterials
        .map((mat, idx) => ({ mat, info: materialAvailability[idx] }))
        .filter(x => x.info?.isShort)
        .map(x => ({
          itemName: x.mat.item_name,
          requiredText: x.info.requiredText,
          availableText: x.info.availableText,
        }));

      if (shortList.length > 0) {
        setPendingSubmitStatus(chosenStatus);
        setShortagePopupItems(shortList);
        return;
      }
    }

    try {
      setSaving(true);
      const belowMinList = scaledMaterials.filter((_, idx) => materialAvailability[idx]?.isBelowMinUnit);
    if (belowMinList.length > 0) {
      toast.error(
        `Batch output is too small: "${belowMinList[0].item_name}" requires less than 1 unit of its smallest UOM. Please increase Target Batch Output.`
      );
      return;
    }

    const fracList = scaledMaterials
      .map((mat, idx) => ({ mat, info: materialAvailability[idx] }))
      .filter(x => x.info?.hasFractionalSmallest);
    if (fracList.length > 0) {
      const f = fracList[0];
      toast.error(
        `Fractional quantity not allowed: "${f.mat.item_name}" requires ${Number(f.info.exactSmallest.toFixed(2))} ${f.info.smallestUom}. Adjust Target Batch Output to a whole-unit multiple.`
      );
      return;
    }

    const chosenStatus = targetStatus || status;

      const orderPayload: ProductionOrder = {
        id: id || `wo-${Date.now()}`,
        order_number: orderNumber,
        batch_number: batchNumber.trim().toUpperCase(),
        mfg_date: mfgDate,
        exp_date: expDate,
        bom_id: selectedBom.id,
        bom_number: selectedBom.bom_number,
        finished_product_id: selectedBom.finished_product_id,
        finished_product_name: selectedBom.finished_product_name,
        finished_product_code: selectedBom.finished_product_code,
        category: selectedBom.category,
        target_quantity: targetQuantity,
        completed_quantity: 0,
        wastage_quantity: 0,
        uom: selectedBom.uom || 'Bottles',
        source_warehouse: sourceWarehouse,
        destination_warehouse: destinationWarehouse,
        planned_start_date: plannedStartDate,
        planned_completion_date: plannedCompletionDate,
        actual_start_date: chosenStatus === 'In Progress' ? new Date().toISOString().split('T')[0] : undefined,
        status: chosenStatus,
        priority: priority,
        supervisor: supervisor.trim() || undefined,
        estimated_unit_cost: financialTotals.unitCost,
        estimated_total_cost: financialTotals.totalCost,
        labor_cost: financialTotals.laborCost,
        overhead_cost: financialTotals.overheadCost,
        notes: notes.trim() || undefined,
        materials: scaledMaterials,
        qc_checklist: {
          ph_target: selectedBom.finished_product_name.toLowerCase().includes('phenyl') ? '9.0 - 10.5' : '5.5 - 6.5',
          qc_status: 'Pending'
        }
      };

      await productionOrderService.save(orderPayload);
      toast.success(
        chosenStatus === 'In Progress'
          ? `Work Order ${orderNumber} launched! Batch ${batchNumber} is now In Progress.`
          : `Work Order ${orderNumber} saved successfully!`
      );
      navigate('/Manufacturing/production-orders');
    } catch (err: any) {
      toast.error('Failed to save work order: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Spinner size="w-8 h-8" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Breadcrumb & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-boxdark p-5 rounded-2xl border border-stroke dark:border-strokedark shadow-default">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/Manufacturing/production-orders')}
            className="p-2.5 rounded-xl border border-stroke dark:border-strokedark hover:bg-gray-100 dark:hover:bg-meta-4 text-gray-600 dark:text-gray-300 transition cursor-pointer"
          >
            <MdArrowBack className="text-lg" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-400 font-bold border border-emerald-300 dark:border-emerald-800">
                {orderNumber}
              </span>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-400 font-bold border border-blue-300 dark:border-blue-800">
                {batchNumber}
              </span>
              <span className="text-xs font-bold text-gray-500 uppercase">
                {isEditMode ? 'Modify Work Order' : 'Production Batch Run'}
              </span>
            </div>
            <h1 className="text-xl font-black text-black dark:text-white tracking-tight mt-0.5">
              {isEditMode ? 'Edit Manufacturing Work Order' : 'Create & Schedule Production Order'}
            </h1>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: BOM Recipe Selection & Batch Traceability */}
        <div className="space-y-6">
          {/* Section 1: Recipe Selection */}
          <div className="bg-white dark:bg-boxdark rounded-2xl border border-stroke dark:border-strokedark p-6 shadow-default space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-stroke dark:border-strokedark">
              <MdPrecisionManufacturing className="text-emerald-600 text-xl" />
              <h2 className="text-sm font-black text-black dark:text-white uppercase tracking-wider">
                Select Master BOM Formulation
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                  Production Recipe (BOM) <span className="text-red-500">*</span>
                </label>
                <SearchableDropdown
                  value={
                    selectedBom
                      ? `${selectedBom.bom_number} — ${selectedBom.finished_product_name} (${selectedBom.batch_quantity} ${selectedBom.uom}/batch)`
                      : ''
                  }
                  placeholder="Search or select a BOM recipe..."
                  options={boms.map(
                    bom => `${bom.bom_number} — ${bom.finished_product_name} (${bom.batch_quantity} ${bom.uom}/batch)`
                  )}
                  onChange={val => {
                    const b = boms.find(
                      x => `${x.bom_number} — ${x.finished_product_name} (${x.batch_quantity} ${x.uom}/batch)` === val
                    );
                    if (b) {
                      setSelectedBomId(String(b.id));
                      const defQty = Number(b.batch_quantity) || 1;
                      const defUom = String(b.uom || 'PCS').trim().toUpperCase();
                      setTargetQuantity(defQty);
                      setTargetTierQuantities({ [defUom]: defQty });
                    } else {
                      setSelectedBomId('');
                    }
                  }}
                />
              </div>

              {selectedBom && (
                <div className="bg-gray-50 dark:bg-meta-4/20 p-4 rounded-xl border border-stroke dark:border-strokedark space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Output Product:</span>
                    <span className="font-bold text-black dark:text-white">{selectedBom.finished_product_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Standard Formula Batch:</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {selectedBom.batch_quantity} {selectedBom.uom}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Category:</span>
                    <span className="font-medium text-gray-700 dark:text-gray-300">{selectedBom.category}</span>
                  </div>
                </div>
              )}

              {/* Target Batch Quantity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Target Batch Output ({selectedBom?.uom || 'PCS'}) <span className="text-red-500">*</span>
                  </label>
                  {finishedProductTiers.length > 0 && selectedFinishedProduct ? (
                    <ChainedUomInputGrid
                      key={`${selectedBomId}-${selectedBom?.uom || ''}-${targetGridKey}`}
                      hideRates
                      primaryUom={String(selectedFinishedProduct.uom || selectedBom?.uom || 'PCS').toUpperCase()}
                      primaryQuantity={
                        targetQuantity /
                        (getProductUomConversionFactor(selectedFinishedProduct, selectedBom?.uom) || 1)
                      }
                      primaryRate={0}
                      tiers={finishedProductTiers}
                      tierQuantities={targetTierQuantities}
                      onChange={data => {
                        setTargetTierQuantities(data.tierQuantities);
                        const factor = getProductUomConversionFactor(selectedFinishedProduct, selectedBom?.uom) || 1;
                        setTargetQuantity(Number((data.totalConvertedPrimaryQty * factor).toFixed(10)));
                      }}
                    />
                  ) : (
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={targetQuantity === 0 ? '' : targetQuantity}
                      onChange={e =>
                        setTargetQuantity(e.target.value === '' ? 0 : Math.max(0, parseFloat(e.target.value) || 0))
                      }
                      className="w-full text-sm font-black px-3 py-2.5 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-boxdark text-black dark:text-white focus:border-emerald-500 focus:outline-hidden"
                    />
                  )}
                  <p className="text-[10px] text-gray-500 mt-1">
                    Scaled: <strong>{scalingFactor.toFixed(2)}x</strong> base formula recipe
                  </p>
                  {validBatchSuggestions.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                      <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                        Valid batch sizes:
                      </span>
                      {validBatchSuggestions.map(s => (
                        <button
                          key={s.qty}
                          type="button"
                          onClick={() => {
                            setTargetQuantity(s.qty);
                            setTargetTierQuantities(s.tierMap);
                            setTargetGridKey(k => k + 1);
                          }}
                          className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono font-bold cursor-pointer transition"
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Job Priority Level
                  </label>
                  <select
                    value={priority}
                    onChange={e => setPriority(e.target.value as any)}
                    className="w-full text-xs font-bold px-3 py-2.5 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-boxdark text-black dark:text-white focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                  >
                    <option value="Low">Low Priority</option>
                    <option value="Normal">Normal Schedule</option>
                    <option value="High">High Priority</option>
                    <option value="Urgent">Urgent / Rush Order</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Batch Number & Expiry Traceability (FMCG Requirement) */}
          <div className="bg-white dark:bg-boxdark rounded-2xl border border-stroke dark:border-strokedark p-6 shadow-default space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-stroke dark:border-strokedark">
              <MdOutlineQrCode className="text-blue-600 text-xl" />
              <h2 className="text-sm font-black text-black dark:text-white uppercase tracking-wider">
                Batch Identification, MFG & Expiry Traceability
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                  Traceable Batch Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={batchNumber}
                    onChange={e => setBatchNumber(e.target.value)}
                    className="w-full text-xs font-mono font-bold px-3 py-2.5 rounded-xl border border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-950/20 text-blue-800 dark:text-blue-300 focus:border-blue-500 focus:outline-hidden"
                    placeholder="BATCH-YYYYMM-XXX"
                  />
                </div>
                <span className="text-[10px] text-gray-400 mt-1 block">Printed on product & carton labels</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                  Manufacturing Date (MFG) <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={mfgDate}
                  onChange={e => setMfgDate(e.target.value)}
                  className="w-full text-xs font-bold px-3 py-2.5 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-boxdark text-black dark:text-white focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                  Expiry Date (EXP) <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={expDate}
                  onChange={e => setExpDate(e.target.value)}
                  className="w-full text-xs font-bold px-3 py-2.5 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-boxdark text-black dark:text-white focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Bill of Materials Consumption Table */}
          <div className="bg-white dark:bg-boxdark rounded-2xl border border-stroke dark:border-strokedark p-6 shadow-default space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stroke dark:border-strokedark flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <MdLayers className="text-emerald-600 text-xl" />
                <h2 className="text-sm font-black text-black dark:text-white uppercase tracking-wider">
                  Calculated Raw Material Requisitions
                </h2>
              </div>
              <div className="flex items-center gap-3">
                {materialAvailability.some(m => m.isShort) && (
                  <button
                    type="button"
                    onClick={handleOrderShortMaterials}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[11px] font-bold cursor-pointer transition"
                  >
                    <MdAddShoppingCart className="text-sm" />
                    <span>Order Short Materials</span>
                  </button>
                )}
                <span className="text-[11px] font-mono text-gray-500">
                  {scaledMaterials.length} Items (Materials & Packaging)
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left font-sans">
                <thead>
                  <tr className="border-b border-stroke dark:border-strokedark font-black text-[10px] uppercase text-gray-500 bg-gray-50 dark:bg-meta-4/20">
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Item Name</th>
                    <th className="py-2.5 px-3">Source Warehouse</th>
                    <th className="py-2.5 px-3 text-right">Required Qty</th>
                    <th className="py-2.5 px-3 text-center">UOM</th>
                    <th className="py-2.5 px-3 text-right">Unit Rate</th>
                    <th className="py-2.5 px-3 text-right">Estimated Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stroke dark:divide-strokedark">
                  {scaledMaterials.map((mat, idx) => {
                    const isPkg = mat.item_type === 'Packaging';
                    const availInfo = materialAvailability[idx];
                    return (
                      <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-meta-4/10">
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                              isPkg
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                : 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
                            }`}
                          >
                            {isPkg ? 'Packaging' : 'Chemical'}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-bold text-black dark:text-white">
                          {mat.item_name}
                          {mat.item_code && <span className="block text-[10px] text-gray-400 font-normal">{mat.item_code}</span>}
                        </td>
                        <td className="py-3 px-3 min-w-[190px]">
                          {(() => {
                            const matKey = String(mat.item_code || mat.item_name || idx);
                            const selectedWh = materialWarehouses[matKey] || '';
                            return (
                              <div className="space-y-1">
                                <select
                                  value={selectedWh}
                                  onChange={e =>
                                    setMaterialWarehouses(prev => ({
                                      ...prev,
                                      [matKey]: e.target.value,
                                    }))
                                  }
                                  className="w-full text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border border-stroke dark:border-strokedark bg-white dark:bg-boxdark text-black dark:text-white focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                                >
                                  <option value="">All Locations</option>
                                  {locations.map(loc => (
                                    <option key={loc} value={loc}>
                                      {loc}
                                    </option>
                                  ))}
                                </select>
                                <div className="flex items-center justify-between gap-2 text-[11px] font-mono px-0.5">
                                  <span className="text-[10px] font-sans text-gray-500 dark:text-gray-400">
                                    {selectedWh ? 'Available:' : 'All Locations:'}
                                  </span>
                                  <span
                                    className={`font-bold ${
                                      availInfo?.isShort
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-emerald-600 dark:text-emerald-400'
                                    }`}
                                  >
                                    {availInfo?.availableText || `0 ${mat.uom}`}
                                  </span>
                                </div>
                                {availInfo?.isShort && (
                                  <span className="block text-[10px] text-rose-500 font-sans font-bold px-0.5">
                                    Shortage
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono">
                          {(() => {
                            const hasLooseInfo = Boolean(
                              mat.allow_loose ||
                              (Array.isArray((mat as any).multi_loose_units) && (mat as any).multi_loose_units.length > 0)
                            );
                            if (hasLooseInfo) {
                              const decomp = decomposeStockIntoChain(mat.required_qty, mat.uom, {
                                uom: mat.uom,
                                loose_uom: mat.loose_uom,
                                loose_conversion_ratio: mat.loose_ratio,
                                multi_loose_units: (mat as any).multi_loose_units,
                              });
                              return (
                                <span className="font-black text-emerald-600 dark:text-emerald-400 block">
                                  {decomp.formattedText}
                                </span>
                              );
                            }
                            return (
                              <span className="font-black text-emerald-600 dark:text-emerald-400 block">
                                {Number(mat.required_qty.toFixed(4)).toLocaleString()} {mat.uom}
                              </span>
                            );
                          })()}
                          {availInfo?.isBelowMinUnit && (
                            <span className="block text-[10px] text-rose-500 font-sans font-bold mt-0.5">
                              &lt; 1 smallest unit (Increase Batch)
                            </span>
                          )}
                          {availInfo?.hasFractionalSmallest && (
                            <span className="block text-[10px] text-rose-500 font-sans font-bold mt-0.5">
                              Fractional ({Number(availInfo.exactSmallest.toFixed(2))} {availInfo.smallestUom}) — adjust batch
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-gray-500">
                          {mat.uom}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-gray-600 dark:text-gray-300">
                          Rs. {mat.unit_cost.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-black dark:text-white">
                          Rs. {mat.total_cost.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Routing & Production Meta */}
        <div className="space-y-6">
          {/* Section 4: Warehouse Logistics */}
          <div className="bg-white dark:bg-boxdark rounded-2xl border border-stroke dark:border-strokedark p-6 shadow-default space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-stroke dark:border-strokedark">
              <MdLocationOn className="text-emerald-600 text-xl" />
              <h2 className="text-sm font-black text-black dark:text-white uppercase tracking-wider">
                Routing & Warehouses
              </h2>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Default Source Warehouse <span className="text-red-500">*</span>
                </label>
                <select
                  value={sourceWarehouse}
                  onChange={e => setSourceWarehouse(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-boxdark text-black dark:text-white focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  {locations.map(loc => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
                <p className="text-[10px] text-gray-400 mt-1">Default location for raw material deduction</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Destination Finished Goods Warehouse <span className="text-red-500">*</span>
                </label>
                <select
                  value={destinationWarehouse}
                  onChange={e => setDestinationWarehouse(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-boxdark text-black dark:text-white focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  {locations.map(loc => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
                <p className="text-[10px] text-gray-400 mt-1">Finished goods added to inventory here upon QC approval</p>
              </div>
            </div>
          </div>

          {/* Section 5: Schedule & Assignment */}
          <div className="bg-white dark:bg-boxdark rounded-2xl border border-stroke dark:border-strokedark p-6 shadow-default space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-stroke dark:border-strokedark">
              <MdDateRange className="text-emerald-600 text-xl" />
              <h2 className="text-sm font-black text-black dark:text-white uppercase tracking-wider">
                Production Schedule
              </h2>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Planned Start Date
                </label>
                <input
                  type="date"
                  value={plannedStartDate}
                  onChange={e => setPlannedStartDate(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-boxdark text-black dark:text-white focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Target Completion Date
                </label>
                <input
                  type="date"
                  value={plannedCompletionDate}
                  onChange={e => setPlannedCompletionDate(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-boxdark text-black dark:text-white focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Assigned Chemist / Plant Supervisor
                </label>
                <input
                  type="text"
                  value={supervisor}
                  onChange={e => setSupervisor(e.target.value)}
                  placeholder="e.g. Dr. Tariq / Muhammad Bilal"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-boxdark text-black dark:text-white focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Job Remarks & Batch Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="e.g. Bulk mixing vessel #2, check perfume temperature before dosing..."
                  className="w-full text-xs px-3 py-2 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-boxdark text-black dark:text-white focus:border-emerald-500 focus:outline-hidden resize-none"
                />
              </div>
            </div>
          </div>

          {/* Section 6: Live Cost Summary Card */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white rounded-2xl p-6 shadow-xl space-y-4 border border-slate-700">
            <div className="flex items-center gap-2 border-b border-slate-700 pb-3">
              <MdScience className="text-emerald-400 text-xl" />
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-300">
                Batch Cost Estimate
              </h3>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Total Materials Cost:</span>
                <span className="font-mono text-white font-bold">Rs. {financialTotals.rawMaterialCost.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Direct Labor Cost:</span>
                <span className="font-mono text-white font-bold">Rs. {financialTotals.laborCost.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Factory Overhead Cost:</span>
                <span className="font-mono text-white font-bold">Rs. {financialTotals.overheadCost.toLocaleString()}</span>
              </div>

              <div className="border-t border-slate-700 pt-3 flex justify-between items-center text-sm font-black">
                <span className="text-emerald-400">Estimated Total:</span>
                <span className="font-mono text-base text-emerald-400">Rs. {financialTotals.totalCost.toLocaleString()}</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-center mt-2">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">Estimated Unit Cost</span>
                <span className="text-xl font-black font-mono text-white">
                  Rs. {financialTotals.unitCost.toLocaleString()}
                  <span className="text-xs font-normal text-slate-400"> / {selectedBom?.uom || 'Bottle'}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-boxdark p-4 rounded-2xl border border-stroke dark:border-strokedark shadow-default">
        <button
          type="button"
          onClick={() => navigate('/Manufacturing/production-orders')}
          className="px-4 py-2.5 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-boxdark hover:bg-gray-50 dark:hover:bg-meta-4 text-gray-600 dark:text-gray-300 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
        >
          <MdArrowBack className="text-base" />
          <span>Back to List</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit('Planned')}
            className="px-4 py-2.5 rounded-xl border border-stroke dark:border-strokedark bg-white dark:bg-boxdark hover:bg-gray-50 dark:hover:bg-meta-4 text-black dark:text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs disabled:opacity-50"
          >
            <MdSave className="text-base text-gray-500" />
            <span>Save Plan</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit('In Progress')}
            style={{ backgroundColor: 'var(--color-primary, #0D1540)' }}
            className="px-5 py-2.5 rounded-xl hover:opacity-90 text-white font-bold text-xs flex items-center gap-2 transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            {saving ? <Spinner color="border-white" size="w-3.5 h-3.5" /> : <MdPlayArrow className="text-lg" />}
            <span>Issue & Launch Run</span>
          </button>
        </div>
      </div>

      {/* Insufficient Raw Material Stock Popup Modal */}
      {shortagePopupItems && shortagePopupItems.length > 0 && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-boxdark border border-rose-200 dark:border-rose-900/60 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200/70 dark:border-rose-900/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-400">
                  <MdWarningAmber className="text-xl" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-rose-900 dark:text-rose-200">
                    Insufficient Raw Material Stock
                  </h3>
                  <p className="text-[11px] text-rose-700/80 dark:text-rose-300/80">
                    Location: <strong>{sourceWarehouse}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShortagePopupItems(null)}
                className="p-1.5 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition cursor-pointer"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                The following recipe items do not have enough stock in <strong>{sourceWarehouse}</strong> for{' '}
                <strong>{targetQuantity} {selectedBom?.uom || 'Units'}</strong>:
              </p>

              <div className="rounded-xl border border-slate-200 dark:border-strokedark overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-meta-4/40 text-[10px] uppercase font-black text-slate-500">
                    <tr>
                      <th className="py-2 px-3">Material</th>
                      <th className="py-2 px-3 text-right">Available</th>
                      <th className="py-2 px-3 text-right">Required</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-strokedark font-mono">
                    {shortagePopupItems.map((s, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-3 font-sans font-bold text-slate-800 dark:text-white">
                          {s.itemName}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-rose-600 dark:text-rose-400">
                          {s.availableText}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-800 dark:text-slate-200">
                          {s.requiredText}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleOrderShortMaterials}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer transition"
                >
                  <MdAddShoppingCart className="text-sm" />
                  <span>Order Short Materials</span>
                </button>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 dark:bg-meta-4/30 border-t border-slate-100 dark:border-strokedark flex items-center justify-end gap-2">
              {(pendingSubmitStatus !== 'In Progress' || allowNegativeStock) && (
                <button
                  type="button"
                  onClick={() => {
                    const st = pendingSubmitStatus;
                    setShortagePopupItems(null);
                    handleSubmit(st, true);
                  }}
                  style={allowNegativeStock && pendingSubmitStatus === 'In Progress' ? { backgroundColor: 'var(--color-primary, #0D1540)' } : undefined}
                  className={
                    allowNegativeStock && pendingSubmitStatus === 'In Progress'
                      ? 'px-4 py-2 rounded-xl text-white text-xs font-bold hover:opacity-90 transition cursor-pointer shadow-xs'
                      : 'px-3.5 py-2 rounded-xl border border-slate-300 dark:border-strokedark bg-white dark:bg-boxdark text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 transition cursor-pointer'
                  }
                >
                  {pendingSubmitStatus === 'In Progress' ? 'Launch Anyway (Negative Stock)' : 'Save Plan Anyway'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShortagePopupItems(null)}
                className={
                  pendingSubmitStatus === 'In Progress' && !allowNegativeStock
                    ? 'px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer shadow-xs'
                    : 'px-4 py-2 rounded-xl border border-slate-300 dark:border-strokedark bg-white dark:bg-boxdark text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 transition cursor-pointer'
                }
              >
                {pendingSubmitStatus === 'In Progress' && !allowNegativeStock ? 'Cannot Launch — Purchase Stock First' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AddProductionOrder;
