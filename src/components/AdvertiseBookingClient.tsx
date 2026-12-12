'use client';

import React, { useState } from 'react';
import { CheckCircle2, Loader2, Megaphone, MessageCircle, Smartphone } from 'lucide-react';

interface AdPackage {
  serviceType: 'AD_PACKAGE_INFEED' | 'AD_PACKAGE_LEADERBOARD' | 'AD_PACKAGE_PREVIEW';
  name: string;
  priceKes: number;
  priceUsd: string;
  badge: string;
  perks: string[];
}

const AD_PACKAGES: AdPackage[] = [
  {
    serviceType: 'AD_PACKAGE_INFEED',
    name: 'In-Feed Sponsored Card (1 Week)',
    priceKes: 1500,
    priceUsd: '~$12/wk',
    badge: 'BEST FOR TUTORS & BOOKSHOPS',
    perks: [
      'Featured card inside CBC Schemes, Exams & Notes browse feed',
      'Direct click-to-WhatsApp or Website link for 7 full days',
      'Targets Kenyan teachers, parents & students actively searching',
    ],
  },
  {
    serviceType: 'AD_PACKAGE_LEADERBOARD',
    name: 'Top Homepage Spotlight Banner (1 Week)',
    priceKes: 3500,
    priceUsd: '~$27/wk',
    badge: 'MOST POPULAR — SCHOOLS & COLLEGES',
    perks: [
      'Prime top-of-homepage visibility seen by every single visitor',
      'Custom headline, logo/banner & direct WhatsApp/Admissions CTA',
      'Featured across homepage + topic pages for 7 full days',
    ],
  },
  {
    serviceType: 'AD_PACKAGE_PREVIEW',
    name: 'VIP Full-Site Sponsor + Download Preview Slot (1 Week)',
    priceKes: 5000,
    priceUsd: '~$39/wk',
    badge: 'MAXIMUM REACH — BRANDS & PUBLISHERS',
    perks: [
      'Homepage Spotlight + Document Preview modal high-attention placement',
      'Included shoutout on CBCMaterials.shop Kenya Facebook Page & WhatsApp Status',
      'Priority setup within 30 minutes of M-Pesa confirmation',
    ],
  },
];

export default function AdvertiseBookingClient() {
  const [selected, setSelected] = useState<AdPackage>(AD_PACKAGES[1]);
  const [orgName, setOrgName] = useState('');
  const [phone, setPhone] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleBookSponsorSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    if (!orgName.trim() || !phone.trim()) {
      setErrorMsg('Please enter your Business/School Name and Safaricom M-Pesa number.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/mpesa/stkpush', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: phone.trim(),
          serviceType: selected.serviceType,
          buyerName: orgName.trim(),
          bookTitle: `${selected.name} — ${orgName.trim()} (${targetUrl.trim() || 'WhatsApp'})`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.checkoutRequestId) {
        setErrorMsg(data?.error || 'Could not send M-Pesa STK Push. Check your Safaricom number.');
        return;
      }
      setStatusMsg(
        `✅ M-Pesa STK Push for KSh ${selected.priceKes.toLocaleString()} sent to ${phone.trim()}! Enter your PIN, then click "Send Ad Artwork on WhatsApp" below so we publish your banner immediately.`
      );
    } catch {
      setErrorMsg('Network error initiating M-Pesa STK Push.');
    } finally {
      setBusy(false);
    }
  };

  const waArtworkHref = `https://wa.me/254728595160?text=${encodeURIComponent(
    `Hello CBCMaterials! I just booked the "${selected.name}" (KSh ${selected.priceKes.toLocaleString()}) for "${orgName || 'My Business/School'}". Target link: ${targetUrl || 'N/A'}. Sending my banner/logo now!`
  )}`;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {AD_PACKAGES.map((pkg) => {
          const isActive = selected.serviceType === pkg.serviceType;
          return (
            <button
              key={pkg.serviceType}
              type="button"
              onClick={() => setSelected(pkg)}
              className={`text-left rounded-2xl border-2 p-5 transition cursor-pointer flex flex-col justify-between gap-4 ${
                isActive
                  ? 'border-emerald-500 bg-emerald-50/70 shadow-lg'
                  : 'border-slate-200 bg-white hover:border-slate-400'
              }`}
            >
              <div className="space-y-2">
                <span className="inline-block text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#0b2c54] text-amber-300">
                  {pkg.badge}
                </span>
                <h2 className="text-base font-black text-slate-900">{pkg.name}</h2>
                <p className="text-2xl font-black text-emerald-700">
                  KSh {pkg.priceKes.toLocaleString()}{' '}
                  <span className="text-xs font-bold text-slate-500">({pkg.priceUsd})</span>
                </p>
                <ul className="space-y-1.5 pt-2 text-xs text-slate-700">
                  {pkg.perks.map((perk, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <span
                className={`block text-center text-xs font-black py-2 rounded-xl ${
                  isActive ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-800'
                }`}
              >
                {isActive ? '✓ Selected Package' : 'Select This Package'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Instant M-Pesa STK Booking Form */}
      <form
        onSubmit={handleBookSponsorSlot}
        className="bg-white border-2 border-[#0b2c54]/25 rounded-2xl p-5 sm:p-6 shadow-md space-y-4 max-w-2xl mx-auto"
      >
        <div className="flex items-center gap-2 text-[#0b2c54]">
          <Megaphone className="w-5 h-5" />
          <h3 className="text-base font-black">
            Book {selected.name} — KSh {selected.priceKes.toLocaleString()} via M-Pesa STK Push
          </h3>
        </div>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl px-3.5 py-2.5">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold rounded-xl px-3.5 py-3 space-y-2">
            <p>{statusMsg}</p>
            <a
              href={waArtworkHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-4 py-2 rounded-xl"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send Ad Artwork / Banner on WhatsApp (0728595160)</span>
            </a>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="School / Bookshop / Business Name *"
            className="px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl"
          />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Safaricom M-Pesa Number (e.g. 0712345678) *"
            className="px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl font-semibold"
          />
          <input
            type="text"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="Your Website, Facebook Page or WhatsApp link (optional)"
            className="sm:col-span-2 px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#0b2c54] to-emerald-600 hover:brightness-110 text-white font-black text-sm py-3.5 px-5 rounded-xl shadow cursor-pointer disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Smartphone className="w-4 h-4" />}
          <span>
            {busy
              ? 'Sending M-Pesa STK Push...'
              : `Pay KSh ${selected.priceKes.toLocaleString()} via M-Pesa STK Push to Reserve Slot`}
          </span>
        </button>
      </form>
    </div>
  );
}
