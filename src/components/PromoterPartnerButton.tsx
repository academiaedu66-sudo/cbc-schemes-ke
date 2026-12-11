'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Handshake,
  Loader2,
  Lock,
  MessageCircle,
  Plus,
  RefreshCw,
  Trash2,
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

export default function PromoterPartnerButton({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'GENERATE' | 'ADMIN'>('GENERATE');

  // Add Promoter / Auto-Generate Link State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [busyAdd, setBusyAdd] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdPromoter, setCreatedPromoter] = useState<PromoterRow | null>(null);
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
        headers: { 'Content-Type': 'application/json' },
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
      if (adminUnlocked && adminPwd) {
        void loadAdminData(adminPwd);
      }
    } catch {
      setErrorMsg('Network error generating promoter referral link.');
    } finally {
      setBusyAdd(false);
    }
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
                  onClick={() => setTab('ADMIN')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer ${
                    tab === 'ADMIN' ? 'bg-[#0b2c54] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>Admin: Track Referrals &amp; M-Pesa Payouts</span>
                </button>
              </div>

              {errorMsg && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl px-3.5 py-2.5">
                  {errorMsg}
                </div>
              )}

              {tab === 'GENERATE' && (
                <div className="space-y-4">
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

                  {createdPromoter && (
                    <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 space-y-3">
                      <div className="flex items-center gap-2 text-emerald-900">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <div>
                          <p className="text-sm font-black">
                            Promoter Link Ready for {createdPromoter.name} ({createdPromoter.localPhone})
                          </p>
                          <p className="text-[11px] text-emerald-800">
                            Commission Rate: <strong>30% direct to M-Pesa ({createdPromoter.localPhone})</strong> on every customer who buys through this link!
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

                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                          <Users className="w-4 h-4 text-emerald-700" />
                          <span>Active Promoters ({promoters.length})</span>
                        </h4>
                        <button
                          type="button"
                          onClick={() => void loadAdminData(adminPwd)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0b2c54] hover:underline cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Refresh</span>
                        </button>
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
            </div>
          </div>
        </div>
      )}
    </>
  );
}
