'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Handshake,
  Loader2,
  Lock,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react';

interface PromoterRow {
  id: string;
  code: string;
  name: string;
  phone: string;
  localPhone: string;
  commissionRate: number;
  referralLink: string;
  createdAt: string;
  totalReferrals: number;
  totalSalesKes: number;
  totalCommissionKes: number;
  paidCommissionKes: number;
}

interface SaleRow {
  id: string;
  promoterCode: string;
  promoterName: string;
  promoterLocalPhone: string;
  buyerPhone: string;
  buyerName: string;
  itemTitle: string;
  amountKes: number;
  commissionKes: number;
  status: 'INITIATED' | 'PENDING_PAYOUT' | 'PAID';
  mpesaReceipt?: string;
  createdAt: string;
  confirmedAt?: string;
}

interface SelectableContact {
  id: string;
  name: string;
  phoneIntl: string;
  phoneLocal: string;
  alreadyPromoter?: boolean;
}

export default function PromoterPartnerButton({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'GENERATE' | 'PICKER' | 'ADMIN'>('GENERATE');

  // Contact Picker State (Upload ALL contacts or load all 2,590+ saved website contacts, then select up to 100)
  const [allContacts, setAllContacts] = useState<SelectableContact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [contactSearch, setContactSearch] = useState('');
  const [selectedContactIds, setSelectedContactIds] = useState<Record<string, boolean>>({});
  const [pickerAdminPwd, setPickerAdminPwd] = useState('');
  const [pickerVisibleLimit, setPickerVisibleLimit] = useState(60);

  // Add Promoter / Auto-Generate Link State (Single + Bulk up to 100)
  const [addMode, setAddMode] = useState<'SINGLE' | 'BULK'>('SINGLE');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [uploadNote, setUploadNote] = useState('');
  const [busyAdd, setBusyAdd] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdPromoter, setCreatedPromoter] = useState<PromoterRow | null>(null);
  const [createdSentViaApi, setCreatedSentViaApi] = useState(false);
  const [autoShareWa, setAutoShareWa] = useState(true);
  const [sharedIds, setSharedIds] = useState<Record<string, boolean>>({});
  const [bulkResults, setBulkResults] = useState<{
    promoters: PromoterRow[];
    waLinks: Record<string, string>;
    addedCount: number;
    existingCount: number;
    invalidCount: number;
    skippedOverLimit: number;
    totalPromoters: number;
    maxPromoters: number;
    apiSentCount: number;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState('');

  // Admin Dashboard State
  const [adminPwd, setAdminPwd] = useState('');
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [promoters, setPromoters] = useState<PromoterRow[]>([]);
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [summary, setSummary] = useState({
    promoterCount: 0,
    confirmedReferralSales: 0,
    totalPendingCommissionKes: 0,
    totalPaidCommissionKes: 0,
  });

  const handleAddPromoter = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!phone.trim()) {
      setErrorMsg('Please enter the promoter M-Pesa phone number (e.g. 0712345678).');
      return;
    }
    setBusyAdd(true);
    try {
      const res = await fetch('/api/promoters', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': adminPwd.trim(),
        },
        body: JSON.stringify({
          action: 'add_promoter',
          name: name.trim(),
          phone: phone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok || !data?.promoter) {
        setErrorMsg(data?.error || 'Could not add promoter phone number.');
        return;
      }
      setCreatedPromoter(data.promoter);
      setCreatedSentViaApi(Boolean(data.sentViaApi));
      if (autoShareWa && !data.sentViaApi && data.waLink) {
        window.open(String(data.waLink), '_blank', 'noopener,noreferrer');
      }
      if (adminUnlocked && adminPwd) {
        void loadAdminData(adminPwd);
      }
    } catch {
      setErrorMsg('Network error generating promoter referral link.');
    } finally {
      setBusyAdd(false);
    }
  };

  const handleBulkAddPromoters = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setErrorMsg('Paste up to 100 promoter phone numbers (one per line, e.g. "0712345678" or "Mary Wanjiku, 0712345678").');
      return;
    }

    const entries: Array<{ name: string; phone: string }> = [];
    for (const line of lines.slice(0, 100)) {
      const phoneMatch = line.match(/(?:\+?254|0)[17]\d[\d\s-]{6,10}/);
      if (phoneMatch) {
        const extractedPhone = phoneMatch[0].replace(/[\s-]+/g, '');
        const extractedName = line
          .replace(phoneMatch[0], '')
          .replace(/^[,;\-:| \t]+|[,;\-:| \t]+$/g, '')
          .trim();
        entries.push({ name: extractedName, phone: extractedPhone });
      } else {
        entries.push({ name: '', phone: line });
      }
    }

    setBusyAdd(true);
    try {
      const res = await fetch('/api/promoters', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': adminPwd.trim(),
        },
        body: JSON.stringify({
          action: 'add_bulk_promoters',
          entries,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.error || 'Could not bulk add promoters.');
        return;
      }
      const allReturned: PromoterRow[] = [...(data.added || []), ...(data.existing || [])];
      const waLinks: Record<string, string> = data.waLinks || {};
      const apiSentCount = Number(data.apiSentCount || 0);
      setBulkResults({
        promoters: allReturned,
        waLinks,
        addedCount: (data.added || []).length,
        existingCount: (data.existing || []).length,
        invalidCount: (data.invalid || []).length,
        skippedOverLimit: Number(data.skippedOverLimit || 0),
        totalPromoters: Number(data.totalPromoters || allReturned.length),
        maxPromoters: Number(data.maxPromoters || 100),
        apiSentCount,
      });
      setSharedIds({});
      if (autoShareWa && apiSentCount === 0 && allReturned.length > 0) {
        const first = allReturned[0];
        const firstUrl = waLinks[first.id];
        if (firstUrl) {
          setSharedIds({ [first.id]: true });
          window.open(firstUrl, '_blank', 'noopener,noreferrer');
        }
      }
      if (adminUnlocked && adminPwd) {
        void loadAdminData(adminPwd);
      }
    } catch {
      setErrorMsg('Network error bulk-adding promoters.');
    } finally {
      setBusyAdd(false);
    }
  };

  const handleUploadContactsFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploadNote('');

    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      if (!raw.trim()) {
        setErrorMsg('The uploaded contacts file was empty.');
        return;
      }

      const parsedLines: string[] = [];
      const seenPhones = new Set<string>();

      const pushContact = (contactName: string, rawPhone: string) => {
        const digits = rawPhone.replace(/[^\d+]/g, '');
        const key = digits.slice(-9);
        if (key.length < 9 || seenPhones.has(key)) return;
        seenPhones.add(key);
        const cleanName = contactName.replace(/[\r\n,]+/g, ' ').trim();
        parsedLines.push(cleanName ? `${cleanName}, ${digits}` : digits);
      };

      if (/BEGIN:VCARD/i.test(raw)) {
        const cards = raw.split(/BEGIN:VCARD/i).slice(1);
        for (const card of cards) {
          const fnMatch = card.match(/^FN[^:]*:(.+)$/im);
          const nMatch = card.match(/^N[^:]*:([^;\r\n]*);?([^;\r\n]*)/im);
          const nameVal = (
            fnMatch?.[1] ||
            [nMatch?.[2], nMatch?.[1]].filter(Boolean).join(' ') ||
            ''
          ).trim();
          const telMatches = card.matchAll(/^TEL[^:]*:(.+)$/gim);
          for (const tm of telMatches) {
            const p = (tm[1] || '').trim();
            if (/(?:\+?254|0)[17]\d[\d\s-]{6,10}/.test(p)) {
              pushContact(nameVal, p);
              break;
            }
          }
        }
      } else {
        const rows = raw.split(/\r?\n/);
        for (const row of rows) {
          const trimmed = row.trim();
          if (!trimmed) continue;
          const phoneMatch = trimmed.match(/(?:\+?254|0)[17]\d[\d\s-]{6,10}/);
          if (!phoneMatch) continue;
          const rawPhone = phoneMatch[0];
          const cells = trimmed
            .split(/[,;\t]+/)
            .map((c) => c.replace(/^["']|["']$/g, '').trim())
            .filter(Boolean);
          const candidateName =
            cells.find((c) => !c.includes(rawPhone.trim()) && /[a-zA-Z]{2,}/.test(c)) || '';
          pushContact(candidateName, rawPhone);
        }
      }

      if (parsedLines.length === 0) {
        setErrorMsg(
          'No valid Kenyan M-Pesa phone numbers (07... / 01... / +254...) were found in that file.'
        );
        return;
      }

      // Populate ALL uploaded contacts into the interactive checkbox picker!
      const parsedObjects: SelectableContact[] = parsedLines.map((line, idx) => {
        const commaIdx = line.lastIndexOf(',');
        const cName = commaIdx >= 0 ? line.slice(0, commaIdx).trim() : `Contact ${idx + 1}`;
        const cPhone = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : line.trim();
        return {
          id: `file_${idx}_${cPhone}`,
          name: cName || `Contact ${idx + 1}`,
          phoneIntl: cPhone,
          phoneLocal: cPhone,
        };
      });
      setAllContacts(parsedObjects);
      setSelectedContactIds({});
      setPickerVisibleLimit(60);
      setTab('PICKER');
      setBulkText(parsedLines.slice(0, 100).join('\n'));
      setUploadNote(
        `✅ Loaded ALL ${parsedObjects.length} contacts from "${file.name}"! Tick the ones you want below to make them Promoters.`
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const loadSavedWebsiteContacts = async (pwd: string) => {
    setErrorMsg('');
    setLoadingContacts(true);
    try {
      const res = await fetch('/api/promoters?source=contacts', {
        headers: { 'x-admin-password': pwd.trim() },
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.error || 'Invalid admin password.');
        return;
      }
      setAllContacts(data.contacts || []);
      setSelectedContactIds({});
      setPickerVisibleLimit(60);
      setUploadNote(
        `✅ Loaded ALL ${(data.contacts || []).length.toLocaleString()} saved website contacts! Search & tick the ones you want to add as Promoters (${data.promoterCount}/${data.maxPromoters} slots used).`
      );
      if (pwd.trim() && !adminPwd) setAdminPwd(pwd.trim());
    } catch {
      setErrorMsg('Network error loading saved website contacts.');
    } finally {
      setLoadingContacts(false);
    }
  };

  const handleAddSelectedFromPicker = async () => {
    const chosen = allContacts.filter((c) => selectedContactIds[c.id] && !c.alreadyPromoter);
    if (chosen.length === 0) {
      setErrorMsg('Tick at least one contact first.');
      return;
    }
    if (chosen.length > 100) {
      setErrorMsg('You can select up to 100 promoters at once.');
      return;
    }
    setErrorMsg('');
    setBusyAdd(true);
    try {
      const res = await fetch('/api/promoters', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': adminPwd.trim(),
        },
        body: JSON.stringify({
          action: 'add_bulk_promoters',
          entries: chosen.map((c) => ({ name: c.name, phone: c.phoneLocal || c.phoneIntl })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.error || 'Could not add selected promoters.');
        return;
      }
      const allReturned: PromoterRow[] = [...(data.added || []), ...(data.existing || [])];
      const waLinks: Record<string, string> = data.waLinks || {};
      const apiSentCount = Number(data.apiSentCount || 0);
      setBulkResults({
        promoters: allReturned,
        waLinks,
        addedCount: (data.added || []).length,
        existingCount: (data.existing || []).length,
        invalidCount: (data.invalid || []).length,
        skippedOverLimit: Number(data.skippedOverLimit || 0),
        totalPromoters: Number(data.totalPromoters || allReturned.length),
        maxPromoters: Number(data.maxPromoters || 100),
        apiSentCount,
      });
      // Mark newly added as alreadyPromoter in picker
      const addedPhones = new Set(allReturned.map((p) => p.phone));
      setAllContacts((prev) =>
        prev.map((c) => (addedPhones.has(c.phoneIntl) ? { ...c, alreadyPromoter: true } : c))
      );
      setSelectedContactIds({});
      setAddMode('BULK');
      setTab('GENERATE');
      if (autoShareWa && apiSentCount === 0 && allReturned.length > 0) {
        const first = allReturned[0];
        const firstUrl = waLinks[first.id];
        if (firstUrl) {
          setSharedIds({ [first.id]: true });
          window.open(firstUrl, '_blank', 'noopener,noreferrer');
        }
      }
    } catch {
      setErrorMsg('Network error adding selected promoters.');
    } finally {
      setBusyAdd(false);
    }
  };

  const downloadBulkCsv = (rows: PromoterRow[]) => {
    const header = 'Name,M-Pesa Phone,Code,Referral Link,Commission Rate\n';
    const body = rows
      .map((r) => `"${r.name.replace(/"/g, '""')}","${r.localPhone}","${r.code}","${r.referralLink}","30%"`)
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CBCMaterials_Promoters_Links_${rows.length}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadAdminData = async (pwd: string) => {
    setErrorMsg('');
    setLoadingAdmin(true);
    try {
      const res = await fetch('/api/promoters', {
        headers: { 'x-admin-password': pwd.trim() },
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.error || 'Invalid admin password.');
        setAdminUnlocked(false);
        return;
      }
      setPromoters(data.promoters || []);
      setSales(data.sales || []);
      setSummary(
        data.summary || {
          promoterCount: 0,
          confirmedReferralSales: 0,
          totalPendingCommissionKes: 0,
          totalPaidCommissionKes: 0,
        }
      );
      setAdminUnlocked(true);
    } catch {
      setErrorMsg('Network error loading promoter commissions.');
    } finally {
      setLoadingAdmin(false);
    }
  };

  const handleMarkPaid = async (saleId: string) => {
    try {
      const res = await fetch('/api/promoters', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': adminPwd.trim(),
        },
        body: JSON.stringify({ action: 'mark_paid', saleId }),
      });
      if (res.ok) {
        void loadAdminData(adminPwd);
      }
    } catch {
      // ignore
    }
  };

  const handleDeletePromoter = async (promoterId: string) => {
    try {
      const res = await fetch('/api/promoters', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': adminPwd.trim(),
        },
        body: JSON.stringify({ action: 'delete_promoter', promoterId }),
      });
      if (res.ok) {
        void loadAdminData(adminPwd);
      }
    } catch {
      // ignore
    }
  };

  const copyLink = (link: string, id: string) => {
    navigator.clipboard.writeText(link);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-xs px-3.5 py-2 rounded-xl shadow transition cursor-pointer'
            : 'min-h-[46px] inline-flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 hover:brightness-105 text-slate-950 border-2 border-white font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-lg transition cursor-pointer'
        }
      >
        <Handshake className="w-4 h-4 shrink-0" />
        <span>🤝 PROMOTERS: EARN 30% M-PESA</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto border border-slate-200">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-gradient-to-r from-emerald-900 via-teal-800 to-[#0b2c54] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-black text-base sm:text-lg flex items-center gap-2">
                  <Handshake className="w-5 h-5 text-emerald-300" />
                  <span>Website Promoters — 30% Direct M-Pesa Commission</span>
                </h3>
                <p className="text-[11px] sm:text-xs text-emerald-200 mt-0.5">
                  Add a promoter&apos;s M-Pesa phone number → auto-generate their referral link → instant owner alert on every referred sale.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                aria-label="Close Promoters Panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-left">
              {errorMsg && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl px-3.5 py-2.5">
                  {errorMsg}
                </div>
              )}

              {!adminUnlocked ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void loadAdminData(adminPwd);
                  }}
                  className="bg-slate-50 border border-slate-200 rounded-2xl p-6 max-w-md mx-auto space-y-3.5 text-center"
                >
                  <div className="w-12 h-12 rounded-full bg-[#0b2c54] text-emerald-300 mx-auto flex items-center justify-center shadow">
                    <Lock className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm sm:text-base font-black text-slate-900">
                      Admin Password Required
                    </p>
                    <p className="text-xs text-slate-600">
                      Enter your Admin Password to add promoters, pick from saved contacts, generate 30% referral links, or manage M-Pesa payouts.
                    </p>
                  </div>
                  <input
                    type="password"
                    required
                    autoFocus
                    value={adminPwd}
                    onChange={(e) => setAdminPwd(e.target.value)}
                    placeholder="Enter Admin Password"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border-2 border-slate-300 focus:border-[#0b2c54] rounded-xl text-center outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loadingAdmin}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#0b2c54] hover:bg-slate-900 text-white font-black text-xs sm:text-sm py-3 px-4 rounded-xl shadow cursor-pointer disabled:opacity-60"
                  >
                    {loadingAdmin ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                    <span>{loadingAdmin ? 'Verifying Password...' : 'Unlock Promoter Manager'}</span>
                  </button>
                </form>
              ) : (
                <>
              {/* Tabs */}
              <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                <button
                  type="button"
                  onClick={() => setTab('GENERATE')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer ${
                    tab === 'GENERATE' ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Promoter &amp; Get 30% Link</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('PICKER');
                    if (allContacts.length === 0 && adminPwd.trim()) {
                      void loadSavedWebsiteContacts(adminPwd);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer ${
                    tab === 'PICKER' ? 'bg-sky-700 text-white' : 'bg-sky-50 text-sky-900 border border-sky-200 hover:bg-sky-100'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>📋 Pick From All Contacts</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('ADMIN')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer ${
                    tab === 'ADMIN' ? 'bg-[#0b2c54] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>Admin: Track Referrals &amp; M-Pesa Payouts</span>
                </button>
              </div>

              {tab === 'GENERATE' && (
                <div className="space-y-4">
                  {/* Mode Switcher: Single vs Bulk (Up to 100 Promoters) */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAddMode('SINGLE')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                          addMode === 'SINGLE'
                            ? 'bg-emerald-700 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        Add 1 Promoter
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddMode('BULK')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                          addMode === 'BULK'
                            ? 'bg-emerald-700 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        ⚡ Bulk Add (Up to 100 Promoters)
                      </button>
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoShareWa}
                        onChange={(e) => setAutoShareWa(e.target.checked)}
                        className="rounded"
                      />
                      <span>Auto-share link to WhatsApp</span>
                    </label>
                  </div>

                  {addMode === 'SINGLE' ? (
                  <form onSubmit={handleAddPromoter} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <p className="text-xs font-black text-slate-800 uppercase tracking-wider">
                      Enter Promoter Details (Auto-Generates Unique 30% Commission Link)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Promoter Full Name (e.g. Mary Wanjiku)"
                        className="px-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-xl"
                      />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="M-Pesa Phone Number (e.g. 0712345678)"
                        className="px-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-xl font-semibold"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busyAdd}
                      className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-black text-xs sm:text-sm py-3 px-4 rounded-xl shadow cursor-pointer disabled:opacity-60"
                    >
                      {busyAdd ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                      <span>{busyAdd ? 'Generating Referral Link...' : 'Add Promoter Phone & Auto-Generate 30% Link'}</span>
                    </button>
                  </form>
                  ) : (
                  <form onSubmit={handleBulkAddPromoters} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-black text-slate-800 uppercase tracking-wider">
                        Upload or Paste Up to 100 Promoter Contacts
                      </p>
                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 bg-[#0b2c54] hover:bg-slate-900 text-white font-black text-[11px] px-3 py-1.5 rounded-lg cursor-pointer shadow-xs">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Contacts File (.vcf, .csv, .txt)</span>
                          <input
                            type="file"
                            accept=".vcf,.vcard,.csv,.txt,text/vcard,text/csv,text/plain"
                            onChange={handleUploadContactsFile}
                            className="hidden"
                          />
                        </label>
                        <span className="text-[11px] font-bold text-slate-500">
                          {bulkText.split(/\r?\n/).filter((l) => l.trim()).length} / 100
                        </span>
                      </div>
                    </div>
                    {uploadNote && (
                      <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11.5px] font-bold rounded-xl px-3 py-2">
                        {uploadNote}
                      </div>
                    )}
                    <textarea
                      rows={6}
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      placeholder={'Paste up to 100 promoters (one per line), e.g.:\nMary Wanjiku, 0712345678\nJohn Kamau, 0722111222\n0798765432\n0112334455'}
                      className="w-full px-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-xl font-mono"
                    />
                    <button
                      type="submit"
                      disabled={busyAdd}
                      className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-black text-xs sm:text-sm py-3 px-4 rounded-xl shadow cursor-pointer disabled:opacity-60"
                    >
                      {busyAdd ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />}
                      <span>{busyAdd ? 'Generating All 30% Links...' : 'Add All & Auto-Generate Up to 100 Referral Links'}</span>
                    </button>
                  </form>
                  )}

                  {addMode === 'BULK' && bulkResults && (
                    <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-emerald-950">
                          <p className="font-black text-sm">
                            ✅ {bulkResults.addedCount} New Added • {bulkResults.existingCount} Already Registered ({bulkResults.totalPromoters}/{bulkResults.maxPromoters} Promoters Used)
                          </p>
                          {(bulkResults.invalidCount > 0 || bulkResults.skippedOverLimit > 0) && (
                            <p className="text-[11px] text-amber-800 mt-0.5">
                              {bulkResults.invalidCount > 0 ? `${bulkResults.invalidCount} invalid phone(s) skipped. ` : ''}
                              {bulkResults.skippedOverLimit > 0 ? `${bulkResults.skippedOverLimit} skipped (100-promoter cap reached).` : ''}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(() => {
                            const nextUnshared = bulkResults.promoters.find((p) => !sharedIds[p.id]);
                            const sharedCount = bulkResults.promoters.filter((p) => sharedIds[p.id]).length;
                            if (!nextUnshared) return null;
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  const url =
                                    bulkResults.waLinks[nextUnshared.id] ||
                                    `https://wa.me/${nextUnshared.phone}?text=${encodeURIComponent(
                                      `🎉 Welcome ${nextUnshared.name} as an official CBCMATERIALS.SHOP Promoter!\n\nShare your unique website referral link below and earn 30% direct M-Pesa commission on EVERY sale:\n\n${nextUnshared.referralLink}\n\nYour M-Pesa Payout Number: ${nextUnshared.localPhone}`
                                    )}`;
                                  setSharedIds((prev) => ({ ...prev, [nextUnshared.id]: true }));
                                  window.open(url, '_blank', 'noopener,noreferrer');
                                }}
                                className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black px-3 py-1.5 rounded-lg cursor-pointer shadow"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>
                                  Auto-Share Next WhatsApp ({sharedCount + 1}/{bulkResults.promoters.length})
                                </span>
                              </button>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => {
                              const allTxt = bulkResults.promoters
                                .map((p) => `${p.name} (${p.localPhone}) -> ${p.referralLink}`)
                                .join('\n');
                              copyLink(allTxt, 'ALL_BULK');
                            }}
                            className="inline-flex items-center gap-1 bg-[#0b2c54] hover:bg-slate-900 text-white text-[11px] font-black px-3 py-1.5 rounded-lg cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>{copiedCode === 'ALL_BULK' ? 'Copied All!' : 'Copy All Links'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadBulkCsv(bulkResults.promoters)}
                            className="inline-flex items-center gap-1 bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black px-3 py-1.5 rounded-lg cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download CSV</span>
                          </button>
                        </div>
                      </div>

                      <div className="max-h-64 overflow-y-auto space-y-1.5">
                        {bulkResults.promoters.map((p) => (
                          <div
                            key={p.id}
                            className="bg-white border border-emerald-200 rounded-xl px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-black text-slate-900">{p.name}</span>{' '}
                              <span className="text-emerald-700 font-bold">({p.localPhone})</span>
                              <div className="text-[11px] text-[#0b2c54] font-mono break-all">{p.referralLink}</div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => copyLink(p.referralLink, p.id)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] cursor-pointer"
                              >
                                {copiedCode === p.id ? 'Copied!' : 'Copy'}
                              </button>
                              <a
                                href={`https://wa.me/${p.phone}?text=${encodeURIComponent(
                                  `🎉 Welcome ${p.name} as an official CBCMATERIALS.SHOP Promoter!\n\nShare your unique website referral link below and earn 30% direct M-Pesa commission on EVERY sale:\n\n${p.referralLink}\n\nYour M-Pesa Payout Number: ${p.localPhone}`
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] px-2.5 py-1 rounded-lg"
                              >
                                <MessageCircle className="w-3 h-3" />
                                <span>WhatsApp</span>
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {createdPromoter && (
                    <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 space-y-3">
                      <div className="flex items-center gap-2 text-emerald-900">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <div>
                          <p className="text-sm font-black">
                            Promoter Link Ready for {createdPromoter.name} ({createdPromoter.localPhone})
                          </p>
                            <p className="text-[11px] text-emerald-800">
                              Commission Rate: <strong>30% direct to M-Pesa ({createdPromoter.localPhone})</strong>
                              {createdSentViaApi
                                ? ' • ✅ Auto-sent to their WhatsApp!'
                                : autoShareWa
                                  ? ' • ✅ WhatsApp chat opened with their unique link!'
                                  : ''}
                            </p>
                        </div>
                      </div>

                      <div className="bg-white border border-emerald-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <code className="text-xs font-black text-[#0b2c54] break-all">
                          {createdPromoter.referralLink}
                        </code>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => copyLink(createdPromoter.referralLink, createdPromoter.code)}
                            className="inline-flex items-center gap-1 bg-[#0b2c54] hover:bg-slate-900 text-white text-xs font-black px-3 py-1.5 rounded-lg cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>{copiedCode === createdPromoter.code ? 'Copied!' : 'Copy Link'}</span>
                          </button>
                          <a
                            href={`https://wa.me/${createdPromoter.phone}?text=${encodeURIComponent(
                              `🎉 Welcome ${createdPromoter.name} as an official CBCMATERIALS.SHOP Promoter!\n\nShare your unique website referral link below and earn 30% direct M-Pesa commission on EVERY sale (CBC Schemes, Notes, Exams, Contests, Tutors & CV Maker):\n\n${createdPromoter.referralLink}\n\nYour M-Pesa Payout Number: ${createdPromoter.localPhone}`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-3 py-1.5 rounded-lg"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Send via WhatsApp</span>
                          </a>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="bg-white rounded-xl p-2.5 border border-emerald-100">
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Customers Referred</p>
                          <p className="text-base font-black text-slate-900">{createdPromoter.totalReferrals}</p>
                        </div>
                        <div className="bg-white rounded-xl p-2.5 border border-emerald-100">
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Total 30% Earned</p>
                          <p className="text-base font-black text-emerald-700">
                            KSh {createdPromoter.totalCommissionKes.toLocaleString()}
                          </p>
                        </div>
                        <div className="bg-white rounded-xl p-2.5 border border-emerald-100">
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Paid to M-Pesa</p>
                          <p className="text-base font-black text-[#0b2c54]">
                            KSh {createdPromoter.paidCommissionKes.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tab === 'PICKER' && (
                <div className="space-y-3.5">
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-black text-slate-800 uppercase tracking-wider">
                        Upload ALL Contacts or Load Saved Website Contacts (2,590+), Then Tick Who You Want
                      </p>
                      <label className="inline-flex items-center gap-1.5 bg-[#0b2c54] hover:bg-slate-900 text-white font-black text-[11px] px-3 py-1.5 rounded-lg cursor-pointer shadow-xs">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Contacts File (.vcf, .csv, .txt)</span>
                        <input
                          type="file"
                          accept=".vcf,.vcard,.csv,.txt,text/vcard,text/csv,text/plain"
                          onChange={handleUploadContactsFile}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void loadSavedWebsiteContacts(pickerAdminPwd || adminPwd);
                      }}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input
                        type="password"
                        value={pickerAdminPwd || adminPwd}
                        onChange={(e) => setPickerAdminPwd(e.target.value)}
                        placeholder="Admin Password (to load your 2,590+ saved website contacts)"
                        className="flex-1 min-w-[200px] px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl"
                      />
                      <button
                        type="submit"
                        disabled={loadingContacts}
                        className="inline-flex items-center gap-1.5 bg-sky-700 hover:bg-sky-800 text-white font-black text-xs px-4 py-2 rounded-xl cursor-pointer disabled:opacity-60"
                      >
                        {loadingContacts ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Users className="w-3.5 h-3.5" />}
                        <span>{loadingContacts ? 'Loading Contacts...' : 'Load Saved Website Contacts'}</span>
                      </button>
                    </form>

                    {uploadNote && (
                      <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11.5px] font-bold rounded-xl px-3 py-2">
                        {uploadNote}
                      </div>
                    )}
                  </div>

                  {allContacts.length > 0 && (() => {
                    const q = contactSearch.trim().toLowerCase();
                    const filtered = q
                      ? allContacts.filter(
                          (c) =>
                            c.name.toLowerCase().includes(q) ||
                            c.phoneLocal.toLowerCase().includes(q) ||
                            c.phoneIntl.toLowerCase().includes(q)
                        )
                      : allContacts;
                    const visibleRows = filtered.slice(0, pickerVisibleLimit);
                    const selectedCount = Object.values(selectedContactIds).filter(Boolean).length;

                    return (
                      <div className="space-y-2.5">
                        {/* Search + Bulk Selection Controls */}
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="relative flex-1 min-w-[200px]">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={contactSearch}
                              onChange={(e) => {
                                setContactSearch(e.target.value);
                                setPickerVisibleLimit(60);
                              }}
                              placeholder={`Search ${allContacts.length.toLocaleString()} contacts by name or phone...`}
                              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-xl"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = { ...selectedContactIds };
                              let added = 0;
                              for (const c of visibleRows) {
                                if (c.alreadyPromoter || next[c.id]) continue;
                                if (Object.values(next).filter(Boolean).length >= 100) break;
                                next[c.id] = true;
                                added++;
                                if (added >= 20) break;
                              }
                              setSelectedContactIds(next);
                            }}
                            className="text-[11px] font-black px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
                          >
                            + Select 20 Visible
                          </button>
                          {selectedCount > 0 && (
                            <button
                              type="button"
                              onClick={() => setSelectedContactIds({})}
                              className="text-[11px] font-bold px-2.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                            >
                              Clear ({selectedCount})
                            </button>
                          )}
                        </div>

                        {/* Sticky Confirm Selection Bar */}
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                          <span className="text-xs font-black text-emerald-950">
                            Showing {visibleRows.length} of {filtered.length.toLocaleString()} contacts •{' '}
                            <span className="text-emerald-700">{selectedCount} selected</span>
                          </span>
                          <button
                            type="button"
                            disabled={busyAdd || selectedCount === 0}
                            onClick={() => void handleAddSelectedFromPicker()}
                            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-4 py-2 rounded-xl shadow cursor-pointer disabled:opacity-50"
                          >
                            {busyAdd ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            <span>Add Selected ({selectedCount}) as Promoters →</span>
                          </button>
                        </div>

                        {/* Scrollable Checkbox List */}
                        <div className="max-h-72 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white">
                          {visibleRows.map((c) => {
                            const checked = Boolean(selectedContactIds[c.id]);
                            return (
                              <label
                                key={c.id}
                                className={`flex items-center justify-between gap-3 px-3.5 py-2 text-xs cursor-pointer transition ${
                                  c.alreadyPromoter
                                    ? 'bg-slate-50 opacity-65 cursor-default'
                                    : checked
                                      ? 'bg-emerald-50/70'
                                      : 'hover:bg-slate-50'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <input
                                    type="checkbox"
                                    disabled={Boolean(c.alreadyPromoter)}
                                    checked={checked || Boolean(c.alreadyPromoter)}
                                    onChange={(e) => {
                                      setSelectedContactIds((prev) => ({
                                        ...prev,
                                        [c.id]: e.target.checked,
                                      }));
                                    }}
                                    className="rounded w-4 h-4 shrink-0"
                                  />
                                  <div className="truncate">
                                    <span className="font-black text-slate-900">{c.name}</span>{' '}
                                    <span className="text-slate-500 font-mono">{c.phoneLocal}</span>
                                  </div>
                                </div>
                                {c.alreadyPromoter && (
                                  <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full shrink-0">
                                    ✓ Already Promoter
                                  </span>
                                )}
                              </label>
                            );
                          })}
                        </div>

                        {filtered.length > pickerVisibleLimit && (
                          <button
                            type="button"
                            onClick={() => setPickerVisibleLimit((n) => n + 100)}
                            className="w-full py-2 text-xs font-black text-[#0b2c54] bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                          >
                            Load More Contacts ({filtered.length - pickerVisibleLimit} remaining)
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {tab === 'ADMIN' && (
                <div className="space-y-4">
                  {!adminUnlocked ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void loadAdminData(adminPwd);
                      }}
                      className="bg-slate-50 border border-slate-200 rounded-2xl p-5 max-w-md mx-auto space-y-3 text-center"
                    >
                      <Lock className="w-7 h-7 text-[#0b2c54] mx-auto" />
                      <p className="text-sm font-black text-slate-900">Owner / Admin Promoter Dashboard</p>
                      <input
                        type="password"
                        required
                        value={adminPwd}
                        onChange={(e) => setAdminPwd(e.target.value)}
                        placeholder="Enter Admin Password"
                        className="w-full px-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-xl text-center"
                      />
                      <button
                        type="submit"
                        disabled={loadingAdmin}
                        className="w-full bg-[#0b2c54] hover:bg-slate-900 text-white font-black text-xs py-2.5 px-4 rounded-xl cursor-pointer"
                      >
                        {loadingAdmin ? 'Loading...' : 'Unlock Promoters & Payouts'}
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-4">
                      {/* Summary Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Promoters</p>
                          <p className="text-lg font-black text-slate-900">{summary.promoterCount}</p>
                        </div>
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Referred Sales</p>
                          <p className="text-lg font-black text-sky-700">{summary.confirmedReferralSales}</p>
                        </div>
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                          <p className="text-[10px] font-bold text-amber-800 uppercase">Pending 30% Payout</p>
                          <p className="text-lg font-black text-amber-900">
                            KSh {summary.totalPendingCommissionKes.toLocaleString()}
                          </p>
                        </div>
                        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                          <p className="text-[10px] font-bold text-emerald-800 uppercase">Total Paid Out</p>
                          <p className="text-lg font-black text-emerald-900">
                            KSh {summary.totalPaidCommissionKes.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                          <Users className="w-4 h-4 text-emerald-700" />
                          <span>Active Promoters ({promoters.length} / 100)</span>
                        </h4>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(() => {
                            const nextAdminUnshared = promoters.find((p) => !sharedIds[p.id]);
                            const sharedCnt = promoters.filter((p) => sharedIds[p.id]).length;
                            if (!nextAdminUnshared) return null;
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  const url = `https://wa.me/${nextAdminUnshared.phone}?text=${encodeURIComponent(
                                    `🎉 Welcome ${nextAdminUnshared.name} as an official CBCMATERIALS.SHOP Promoter!\n\nShare your unique website referral link below and earn *30% direct M-Pesa commission* on EVERY customer who buys:\n\n${nextAdminUnshared.referralLink}\n\n💰 Your M-Pesa Commission Number: ${nextAdminUnshared.localPhone}\n🔑 Your Unique Code: ${nextAdminUnshared.code}`
                                  )}`;
                                  setSharedIds((prev) => ({ ...prev, [nextAdminUnshared.id]: true }));
                                  window.open(url, '_blank', 'noopener,noreferrer');
                                }}
                                className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black px-2.5 py-1.5 rounded-lg cursor-pointer shadow-xs"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Auto-Share Next WhatsApp ({sharedCnt + 1}/{promoters.length})</span>
                              </button>
                            );
                          })()}
                          {promoters.length > 0 && (
                            <button
                              type="button"
                              onClick={() => downloadBulkCsv(promoters)}
                              className="inline-flex items-center gap-1 bg-[#0b2c54] hover:bg-slate-900 text-white text-[11px] font-black px-2.5 py-1.5 rounded-lg cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span>CSV</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void loadAdminData(adminPwd)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0b2c54] hover:underline cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Refresh</span>
                          </button>
                        </div>
                      </div>

                      {/* Promoters List */}
                      <div className="space-y-2 max-h-56 overflow-y-auto">
                        {promoters.length === 0 ? (
                          <p className="text-xs text-slate-500 italic">No promoters added yet. Switch to &ldquo;Add Promoter&rdquo; to add phone numbers.</p>
                        ) : (
                          promoters.map((p) => (
                            <div
                              key={p.id}
                              className="border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-white"
                            >
                              <div>
                                <p className="font-black text-slate-900">
                                  {p.name} • <span className="text-emerald-700">{p.localPhone}</span>{' '}
                                  <span className="text-[10px] font-bold bg-slate-100 px-1.5 py-0.5 rounded">{p.code}</span>
                                </p>
                                <p className="text-[11px] text-slate-600 break-all">{p.referralLink}</p>
                                <p className="text-[10.5px] text-slate-500 mt-0.5">
                                  Referrals: <strong>{p.totalReferrals}</strong> • Earned:{' '}
                                  <strong>KSh {p.totalCommissionKes.toLocaleString()}</strong> • Unpaid:{' '}
                                  <strong className="text-amber-700">
                                    KSh {Math.max(0, p.totalCommissionKes - p.paidCommissionKes).toLocaleString()}
                                  </strong>
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <a
                                  href={`https://wa.me/${p.phone}?text=${encodeURIComponent(
                                    `🎉 Welcome ${p.name} as an official CBCMATERIALS.SHOP Promoter!\n\nShare your unique website referral link below and earn *30% direct M-Pesa commission* on EVERY customer who buys:\n\n${p.referralLink}\n\n💰 Your M-Pesa Commission Number: ${p.localPhone}\n🔑 Your Unique Code: ${p.code}`
                                  )}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={() => setSharedIds((prev) => ({ ...prev, [p.id]: true }))}
                                  className={`inline-flex items-center gap-1 font-black text-[11px] px-2.5 py-1.5 rounded-lg ${
                                    sharedIds[p.id]
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  }`}
                                >
                                  <MessageCircle className="w-3 h-3" />
                                  <span>{sharedIds[p.id] ? 'Sent ✓' : 'WhatsApp'}</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() => copyLink(p.referralLink, p.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] cursor-pointer"
                                >
                                  {copiedCode === p.id ? 'Copied!' : 'Copy Link'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeletePromoter(p.id)}
                                  className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                                  title="Remove promoter"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Referred Sales / Payout Queue */}
                      <div className="space-y-2">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
                          Referred Customer Sales &amp; 30% M-Pesa Commission Queue
                        </h4>
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                          {sales.filter((s) => s.status !== 'INITIATED').length === 0 ? (
                            <p className="text-xs text-slate-500 italic">
                              No confirmed promoter-referred sales yet. When a customer buys using a promoter&apos;s link, you get an instant WhatsApp alert AND it appears here!
                            </p>
                          ) : (
                            sales
                              .filter((s) => s.status !== 'INITIATED')
                              .map((s) => (
                                <div
                                  key={s.id}
                                  className="border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-slate-50"
                                >
                                  <div className="space-y-0.5">
                                    <p className="font-black text-slate-900">
                                      Promoter: {s.promoterName} ({s.promoterLocalPhone}) →{' '}
                                      <span className="text-emerald-700">
                                        30% Due: KSh {s.commissionKes.toLocaleString()}
                                      </span>
                                    </p>
                                    <p className="text-[11px] text-slate-700">
                                      Customer: {s.buyerName} ({s.buyerPhone}) • Bought: {s.itemTitle} (KSh {s.amountKes.toLocaleString()})
                                    </p>
                                    <p className="text-[10px] text-slate-500">
                                      Receipt: {s.mpesaReceipt || 'Confirmed'} • Status: <strong>{s.status}</strong>
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {s.status === 'PENDING_PAYOUT' ? (
                                      <button
                                        type="button"
                                        onClick={() => void handleMarkPaid(s.id)}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] px-3 py-1.5 rounded-lg cursor-pointer"
                                      >
                                        Mark M-Pesa Paid
                                      </button>
                                    ) : (
                                      <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-black text-[11px]">
                                        ✓ PAID
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
