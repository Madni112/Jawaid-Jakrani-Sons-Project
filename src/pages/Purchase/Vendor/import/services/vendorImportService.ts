import { supabase, fetchAllPages } from '../../../../../Context/supabaseClient';
import { ParsedVendor, VendorImportResultRow, VendorImportSummary } from '../types/vendorImportTypes';
import { normalizeVendorText } from '../utils/vendorTemplateGenerator';

const normalizePhoneCell = (raw: any): string => {
  const s = String(raw ?? '').trim();
  return s || '';
};

export const parseVendorMatrixData = async (
  matrix: any[][],
  injectedDbVendors?: any[],
  injectedCoaCodes?: Set<string>
): Promise<ParsedVendor[]> => {
  if (!matrix || matrix.length < 2) {
    throw new Error('Spreadsheet is empty or missing headers');
  }

  let existingDbVendors: any[] = injectedDbVendors || [];
  let existingCoaCodes = injectedCoaCodes || new Set<string>();
  if (!injectedDbVendors) {
    try {
      const [vendRes, coaRes] = await Promise.all([
        fetchAllPages(supabase.from('vendors').select('id, vendor_name, name, vendor_code, vendorCode, opening_balance, balance, currentBalance, city')),
        fetchAllPages(supabase.from('chart_of_accounts').select('account_code')),
      ]);
      if (!vendRes.error && vendRes.data) existingDbVendors = vendRes.data;
      if (!coaRes.error && coaRes.data) {
        coaRes.data.forEach((c: any) => {
          if (c.account_code) existingCoaCodes.add(String(c.account_code).trim().toLowerCase());
        });
      }
    } catch (e) {
      console.warn('Could not query existing vendors/COA for duplicate detection:', e);
    }
  }

  const headerRow = matrix[0].map((h) => String(h || '').trim().toLowerCase());
  let nameIdx = -1;
  let codeIdx = -1;
  let pageIdx = -1;
  let balIdx = -1;
  let natureIdx = -1;
  let contactIdx = -1;
  let mobileIdx = -1;
  let emailIdx = -1;
  let officePhoneIdx = -1;
  let cityIdx = -1;
  let areaIdx = -1;
  let addressIdx = -1;
  let ntnIdx = -1;
  let creditTermsIdx = -1;

  headerRow.forEach((col, idx) => {
    if (col.includes('account code') || col.includes('vendor / account') || col === 'vendor code' || col === 'code') {
      if (codeIdx === -1) codeIdx = idx;
    } else if (col.includes('vendor') || col.includes('corporate') || col.includes('trade name') || col.includes('supplier') || col === 'name') {
      if (nameIdx === -1) nameIdx = idx;
    } else if (col.includes('page') || col.includes('صفحہ')) {
      if (pageIdx === -1) pageIdx = idx;
    } else if (col.includes('balance') || col.includes('opening') || col.includes('pkr') || col === 'bal') {
      if (balIdx === -1) balIdx = idx;
    } else if (col.includes('nature') || col.includes('cr/dr') || col.includes('dr/cr')) {
      if (natureIdx === -1) natureIdx = idx;
    } else if (col.includes('contact person') || col.includes('representative')) {
      if (contactIdx === -1) contactIdx = idx;
    } else if (col.includes('mobile') || col.includes('whatsapp') || col.includes('cell')) {
      if (mobileIdx === -1) mobileIdx = idx;
    } else if (col.includes('email')) {
      if (emailIdx === -1) emailIdx = idx;
    } else if (col.includes('office') || col.includes('landline') || col.includes('phone')) {
      if (officePhoneIdx === -1) officePhoneIdx = idx;
    } else if (col.includes('city') || col.includes('شہر')) {
      if (cityIdx === -1) cityIdx = idx;
    } else if (col.includes('area') || col.includes('علاقہ')) {
      if (areaIdx === -1) areaIdx = idx;
    } else if (col.includes('address') || col.includes('physical') || col.includes('factory')) {
      if (addressIdx === -1) addressIdx = idx;
    } else if (col.includes('ntn') || col.includes('strn')) {
      if (ntnIdx === -1) ntnIdx = idx;
    } else if (col.includes('credit terms') || col.includes('terms')) {
      if (creditTermsIdx === -1) creditTermsIdx = idx;
    }
  });

  // Positional fallback for the 14-column template
  if (nameIdx === -1 && headerRow.length >= 1) nameIdx = 0;
  if (codeIdx === -1 && headerRow.length >= 2) codeIdx = 1;
  if (pageIdx === -1 && headerRow.length >= 3) pageIdx = 2;
  if (balIdx === -1 && headerRow.length >= 4) balIdx = 3;
  if (natureIdx === -1 && headerRow.length >= 5) natureIdx = 4;
  if (contactIdx === -1 && headerRow.length >= 6) contactIdx = 5;
  if (mobileIdx === -1 && headerRow.length >= 7) mobileIdx = 6;
  if (emailIdx === -1 && headerRow.length >= 8) emailIdx = 7;
  if (officePhoneIdx === -1 && headerRow.length >= 9) officePhoneIdx = 8;
  if (cityIdx === -1 && headerRow.length >= 10) cityIdx = 9;
  if (areaIdx === -1 && headerRow.length >= 11) areaIdx = 10;
  if (addressIdx === -1 && headerRow.length >= 12) addressIdx = 11;
  if (ntnIdx === -1 && headerRow.length >= 13) ntnIdx = 12;
  if (creditTermsIdx === -1 && headerRow.length >= 14) creditTermsIdx = 13;

  const seenNamesInFile = new Set<string>();
  const seenCodesInFile = new Set<string>();
  const list: ParsedVendor[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const row = matrix[r];
    if (!row || row.every((c) => String(c ?? '').trim() === '')) continue;

    const getCell = (i: number) => (i !== -1 && row[i] !== undefined && row[i] !== null ? String(row[i]).trim() : '');

    const name = getCell(nameIdx);
    const accountCode = getCell(codeIdx);
    const pageNo = getCell(pageIdx);
    const rawBal = getCell(balIdx);
    const rawNature = getCell(natureIdx).toLowerCase();
    const contactPerson = getCell(contactIdx);
    const phone = normalizePhoneCell(getCell(mobileIdx));
    const email = getCell(emailIdx);
    const officePhone = normalizePhoneCell(getCell(officePhoneIdx));
    const city = getCell(cityIdx);
    const area = getCell(areaIdx);
    const address = getCell(addressIdx);
    const ntnStrn = getCell(ntnIdx);
    const creditTerms = getCell(creditTermsIdx);

    const parsedBalNum = rawBal ? parseFloat(rawBal.replace(/[^0-9.-]/g, '')) || 0 : 0;
    const balance = Math.abs(parsedBalNum);

    let balanceNature: 'Credit' | 'Debit' = 'Credit';
    let natureValid = true;
    if (rawNature) {
      if (['credit', 'cr', 'payable'].includes(rawNature)) {
        balanceNature = 'Credit';
      } else if (['debit', 'dr', 'receivable'].includes(rawNature)) {
        balanceNature = 'Debit';
      } else {
        natureValid = false;
      }
    } else if (parsedBalNum < 0) {
      balanceNature = 'Debit';
    }

    let isValid = true;
    let validationError = '';

    if (!name) {
      isValid = false;
      validationError = 'Vendor Corporate / Trade Name is required';
    } else if (!city) {
      isValid = false;
      validationError = 'City is required';
    } else if (rawBal && isNaN(parseFloat(rawBal.replace(/[^0-9.-]/g, '')))) {
      isValid = false;
      validationError = 'Invalid Opening Balance';
    } else if (!natureValid && balance > 0) {
      isValid = false;
      validationError = 'Balance Nature must be Credit/Cr/Payable or Debit/Dr/Receivable';
    }

    const cleanName = normalizeVendorText(name);
    const cleanCode = accountCode.toLowerCase();

    const matchedDbVendor = existingDbVendors.find((v) => {
      const vName = normalizeVendorText(v.vendor_name || v.name || '');
      const vCode = String(v.vendor_code || v.vendorCode || '').trim().toLowerCase();
      return (cleanName && vName === cleanName) || (cleanCode && vCode === cleanCode);
    });

    const isCodeTakenInCoa = Boolean(cleanCode && existingCoaCodes.has(cleanCode));
    const isInFileDuplicate = Boolean(
      (cleanName && seenNamesInFile.has(cleanName)) ||
      (cleanCode && seenCodesInFile.has(cleanCode))
    );

    if (cleanName) seenNamesInFile.add(cleanName);
    if (cleanCode) seenCodesInFile.add(cleanCode);

    const isExisting = Boolean(matchedDbVendor) || isCodeTakenInCoa;
    const existingId = matchedDbVendor?.id;
    const existingBalance = matchedDbVendor?.currentBalance ?? matchedDbVendor?.balance ?? matchedDbVendor?.opening_balance;
    const existingCity = matchedDbVendor?.city;

    list.push({
      id: `row-${r}-${Date.now()}`,
      name,
      accountCode,
      pageNo,
      balance,
      balanceNature,
      contactPerson,
      phone,
      email,
      officePhone,
      city,
      area,
      address,
      ntnStrn,
      creditTerms,
      isValid,
      validationError,
      isExisting,
      isInFileDuplicate,
      existingId,
      existingBalance: existingBalance !== undefined ? Number(existingBalance) : undefined,
      existingCity,
    });
  }

  return list;
};

export const executeVendorBatchImportAction = async (
  rows: ParsedVendor[],
  options: { skipDuplicates?: boolean } = { skipDuplicates: true }
): Promise<VendorImportSummary> => {
  const skipDupes = options.skipDuplicates !== false;
  const results: VendorImportResultRow[] = [];

  let maxCodeNum = 0;
  let maxObvNum = 0;
  const usedCodes = new Set<string>();

  const [coaRes, vendRes, obvRes, citiesRes, areasRes] = await Promise.all([
    fetchAllPages(supabase.from('chart_of_accounts').select('account_code')),
    fetchAllPages(supabase.from('vendors').select('vendor_code, vendorCode')),
    fetchAllPages(supabase.from('financial_vouchers').select('voucher_no').ilike('voucher_no', 'OBV-%')),
    fetchAllPages(supabase.from('cities').select('id, name')),
    fetchAllPages(supabase.from('areas').select('id, name, city_id')),
  ]);

  const scanCode = (code: any) => {
    const s = String(code || '').trim();
    if (!s) return;
    usedCodes.add(s.toLowerCase());
    const m = s.match(/2010-(\d+)/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxCodeNum) maxCodeNum = n;
    }
  };

  (coaRes.data || []).forEach((c: any) => scanCode(c.account_code));
  (vendRes.data || []).forEach((v: any) => {
    scanCode(v.vendor_code);
    scanCode(v.vendorCode);
  });

  (obvRes.data || []).forEach((v: any) => {
    const m = String(v.voucher_no || '').trim().match(/^OBV-(\d+)$/i);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxObvNum) maxObvNum = n;
    }
  });

  const cityMap = new Map<string, { id: any; name: string }>();
  (citiesRes.data || []).forEach((c: any) => {
    if (c.name) cityMap.set(String(c.name).trim().toLowerCase(), { id: c.id, name: String(c.name).trim() });
  });

  const areaMap = new Map<string, string>();
  (areasRes.data || []).forEach((a: any) => {
    if (a.name) areaMap.set(`${a.city_id}::${String(a.name).trim().toLowerCase()}`, String(a.name).trim());
  });

  let insertedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  for (const r of rows) {
    if (!r.isValid) {
      skippedCount += 1;
      results.push({
        id: r.id,
        name: r.name || '(Missing Name)',
        accountCode: r.accountCode || '-',
        openingBalance: r.balance,
        voucherNo: '-',
        status: 'skipped',
        message: r.validationError || 'Missing required fields',
      });
      continue;
    }

    if (skipDupes && (r.isExisting || r.isInFileDuplicate)) {
      skippedCount += 1;
      results.push({
        id: r.id,
        name: r.name,
        accountCode: r.accountCode || '-',
        openingBalance: r.balance,
        voucherNo: '-',
        status: 'skipped',
        message: r.isExisting ? 'Already exists in database' : 'Duplicate row in uploaded file',
      });
      continue;
    }

    try {
      let resolvedCityName = r.city.trim();
      let resolvedCityId: any = null;
      const cKey = resolvedCityName.toLowerCase();
      if (cityMap.has(cKey)) {
        const existingCity = cityMap.get(cKey)!;
        resolvedCityName = existingCity.name;
        resolvedCityId = existingCity.id;
      } else {
        const { data: newCity } = await supabase.from('cities').insert([{ name: resolvedCityName }]).select('id, name').maybeSingle();
        if (newCity) {
          resolvedCityId = newCity.id;
          resolvedCityName = newCity.name;
          cityMap.set(cKey, { id: newCity.id, name: newCity.name });
        }
      }

      let resolvedAreaName = r.area.trim();
      if (resolvedAreaName && resolvedCityId) {
        const aKey = `${resolvedCityId}::${resolvedAreaName.toLowerCase()}`;
        if (areaMap.has(aKey)) {
          resolvedAreaName = areaMap.get(aKey)!;
        } else {
          const { data: newArea } = await supabase
            .from('areas')
            .insert([{ name: resolvedAreaName, city_id: resolvedCityId }])
            .select('name')
            .maybeSingle();
          if (newArea?.name) {
            resolvedAreaName = newArea.name;
            areaMap.set(aKey, newArea.name);
          }
        }
      }

      let assignedCode = r.accountCode.trim();
      if (!assignedCode || usedCodes.has(assignedCode.toLowerCase())) {
        do {
          maxCodeNum += 1;
          assignedCode = `2010-${String(maxCodeNum).padStart(3, '0')}`;
        } while (usedCodes.has(assignedCode.toLowerCase()));
      }
      usedCodes.add(assignedCode.toLowerCase());

      const parsedOpeningBal = Math.abs(Number(r.balance) || 0);
      const isDebit = r.balanceNature === 'Debit';
      const nature = isDebit ? 'Debit' : 'Credit';
      const signedBal = isDebit ? -parsedOpeningBal : parsedOpeningBal;
      const locSegments = [r.address, resolvedAreaName, resolvedCityName].filter(Boolean);
      const fullAddress = locSegments.join(', ');

      const vendorPayload: any = {
        vendor_name: r.name,
        name: r.name,
        vendor_code: assignedCode,
        vendorCode: assignedCode,
        page_no: r.pageNo || null,
        pageNo: r.pageNo || null,
        opening_balance: parsedOpeningBal,
        balance: signedBal,
        currentBalance: signedBal,
        balance_nature: nature,
        contact_name: r.contactPerson || null,
        cell_no: r.phone || null,
        phone: r.phone || null,
        phone_no: r.officePhone || null,
        email: r.email || null,
        address: fullAddress || null,
        city: resolvedCityName,
        area: resolvedAreaName || null,
        sub_area: resolvedCityName,
        subArea: resolvedCityName,
        ntn: r.ntnStrn || null,
        ntn_strn: r.ntnStrn || null,
        credit_terms: r.creditTerms || null,
      };

      const { error: vendErr } = await supabase.from('vendors').insert([vendorPayload]);
      if (vendErr) throw vendErr;

      const coaPayload: any = {
        category_code: '2. LIABILITIES',
        sub_category_code: 'Current Liabilities',
        control_code: 'Vendor',
        account_code: assignedCode,
        account_title: r.name,
        opening_balance: parsedOpeningBal,
        balance_nature: nature,
        notes: `Vendor ledger account for ${r.name}${parsedOpeningBal > 0 ? ` (Opening Balance: ${parsedOpeningBal} ${nature})` : ''}`,
      };
      const { data: existCoa } = await supabase.from('chart_of_accounts').select('id').eq('account_code', assignedCode).maybeSingle();
      if (existCoa?.id) {
        await supabase.from('chart_of_accounts').update(coaPayload).eq('id', existCoa.id);
      } else {
        await supabase.from('chart_of_accounts').insert([coaPayload]);
      }

      let voucherNo = '-';
      if (parsedOpeningBal > 0) {
        maxObvNum += 1;
        voucherNo = `OBV-${String(maxObvNum).padStart(3, '0')}`;
        const vPayload: any = {
          voucher_no: voucherNo,
          voucher_type: 'Journal Voucher',
          voucher_date: new Date().toISOString().split('T')[0],
          account_code: assignedCode,
          account_title: r.name,
          customerName: r.name,
          customer_name: r.name,
          total_amount: parsedOpeningBal,
          debit: isDebit ? parsedOpeningBal : 0,
          credit: !isDebit ? parsedOpeningBal : 0,
          narration: `Opening Balance for Vendor ${r.name}`,
          items: [
            {
              accountCode: assignedCode,
              accountTitle: r.name,
              description: `Opening Balance for Vendor ${r.name}`,
              debit: isDebit ? parsedOpeningBal : 0,
              credit: !isDebit ? parsedOpeningBal : 0,
            },
          ],
          metadata: {
            preset: 'PAV',
            auto_generated: true,
            isOpeningBalance: true,
            balanceNature: nature,
          },
        };
        await supabase.from('financial_vouchers').insert([vPayload]);
      }

      insertedCount += 1;
      results.push({
        id: r.id,
        name: r.name,
        accountCode: assignedCode,
        openingBalance: parsedOpeningBal,
        voucherNo,
        status: 'added',
        message: 'Added & synced to COA',
      });
    } catch (rowErr: any) {
      failedCount += 1;
      results.push({
        id: r.id,
        name: r.name,
        accountCode: r.accountCode || '-',
        openingBalance: r.balance,
        voucherNo: '-',
        status: 'failed',
        message: rowErr?.message || 'Database insert error',
      });
    }
  }

  return {
    insertedCount,
    skippedCount,
    failedCount,
    results,
  };
};
