'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, RefreshCw, TrendingUp, DollarSign, Users, CheckCircle2, AlertCircle } from 'lucide-react';

interface DailyBucket {
  date: string;
  views: number;
  impressions: number;
  interactions: number;
  clicks: number;
}

interface MonitorStats {
  totalViews: number;
  totalImpressions: number;
  totalInteractions: number;
  totalClicks: number;
  daily: Record<string, DailyBucket>;
  updatedAt: string;
}

interface EarningsSummary {
  viewEarningsKes: number;
  impressionEarningsKes: number;
  interactionEarningsKes: number;
  clickEarningsKes: number;
  totalEstimatedKes: number;
  totalEstimatedUsd: number;
}

interface ContestProgress {
  nationalConfirmed: number;
  primaryConfirmed: number;
  seniorConfirmed: number;
  weeklyConfirmed: number;
  totalConfirmed: number;
}

export default function AdminLiveTrafficMonetizationPanel({ password }: { password: string }) {
  const [isOpen, setIsOpen] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [stats, setStats] = useState<MonitorStats | null>(null);
  const [earnings, setEarnings] = useState<EarningsSummary | null>(null);
  const [contestProgress, setContestProgress] = useState<ContestProgress | null>(null);
  const [adsenseEnabled, setAdsenseEnabled] = useState(false);
  const [adsenseClientId, setAdsenseClientId] = useState('');
  const [adsenseAutoAds, setAdsenseAutoAds] = useState(true);
  const [savingAdsense, setSavingAdsense] = useState(false);
  const [adsenseMsg, setAdsenseMsg] = useState('');
  const [lastFetched, setLastFetched] = useState('');

  const fetchLive = useCallback(async () => {
    if (!password) return;
    try {
      const [trackRes, cfgRes] = await Promise.all([
        fetch('/api/monetization/track', { headers: { 'x-admin-password': password } }),
        fetch('/api/monetization/config', { headers: { 'x-admin-password': password } }),
      ]);
      const trackJson = await trackRes.json();
      if (trackJson?.stats) {
        setStats(trackJson.stats);
        setEarnings(trackJson.earnings || null);
        setContestProgress(trackJson.contestProgress || null);
      }
      const cfgJson = await cfgRes.json();
      if (cfgJson?.config) {
        setAdsenseEnabled(Boolean(cfgJson.config.adsenseEnabled));
        setAdsenseClientId(String(cfgJson.config.adsenseClientId || ''));
        setAdsenseAutoAds(cfgJson.config.adsenseAutoAds !== false);
      }
      setLastFetched(new Date().toLocaleTimeString());
    } catch {}
  }, [password]);

  useEffect(() => {
    const handler = () => setIsOpen(true);
    window.addEventListener('open-live-traffic-monitor', handler);
    return () => window.removeEventListener('open-live-traffic-monitor', handler);
  }, []);

  useEffect(() => {
    if (!isOpen || !password) return;
    const t = window.setTimeout(() => {
      void fetchLive();
    }, 60);
    if (!autoRefresh) return () => window.clearTimeout(t);
    const interval = window.setInterval(() => {
      void fetchLive();
    }, 15000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(interval);
    };
  }, [isOpen, password, autoRefresh, fetchLive]);

  const dailySeries = useMemo(() => {
    const map = stats?.daily || {};
    const keys = Object.keys(map).sort().slice(-14);
    return keys.map((k) => map[k]);
  }, [stats]);

  const maxViews = useMemo(() => {
    return Math.max(10, ...dailySeries.map((d) => d.views));
  }, [dailySeries]);

  const todayViews = dailySeries.length > 0 ? dailySeries[dailySeries.length - 1].views : 0;

  const saveGoogleAdsense = async () => {
    setSavingAdsense(true);
    setAdsenseMsg('');
    try {
      const res = await fetch('/api/monetization/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({
          adsenseEnabled,
          adsenseClientId: adsenseClientId.trim(),
          adsenseAutoAds,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok !== false) {
        setAdsenseMsg('✅ Google AdSense configuration saved & live across cbcmaterials.shop!');
        void fetchLive();
      } else {
        setAdsenseMsg(`❌ ${data.error || 'Failed to save AdSense settings'}`);
      }
    } catch {
      setAdsenseMsg('❌ Network error saving Google AdSense settings.');
    } finally {
      setSavingAdsense(false);
    }
  };

  return (
    <section
      id="live-traffic-monitor"
      className="bg-white border-2 border-indigo-500 rounded-2xl p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Live Daily Visitors, Monetization Graph &amp; Google AdSense Monitor
            </h2>
            <p className="text-xs text-slate-600">
              Real-time daily traffic chart, monetization earnings progress, contest threshold progress, and Google AdSense control.
              {lastFetched ? ` • Updated ${lastFetched}` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              autoRefresh ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {autoRefresh ? '🟢 Live (15s)' : '⏸️ Paused'}
          </button>
          <button
            type="button"
            onClick={() => void fetchLive()}
            className="bg-slate-800 hover:bg-slate-900 text-white px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            {isOpen ? 'Hide Monitor' : 'Open Live Monitor'}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="pt-4 border-t border-slate-200 space-y-6">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
              <div className="text-xs font-bold text-indigo-700 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> Today&apos;s Visits
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1">{todayViews.toLocaleString()}</div>
              <div className="text-[11px] text-slate-600">
                Total All-Time: {(stats?.totalViews || 0).toLocaleString()}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5" /> Est. Monetization
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                KSh {(earnings?.totalEstimatedKes || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
              <div className="text-[11px] text-slate-600">
                ≈ ${(earnings?.totalEstimatedUsd || 0).toFixed(2)} USD
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-xs font-bold text-amber-800 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> Ad Clicks &amp; Views
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {(stats?.totalClicks || 0).toLocaleString()} clicks
              </div>
              <div className="text-[11px] text-slate-600">
                {(stats?.totalImpressions || 0).toLocaleString()} impressions • {(stats?.totalInteractions || 0).toLocaleString()} interactions
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200">
              <div className="text-xs font-bold text-purple-800">Contest Confirmed Paid</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {contestProgress?.totalConfirmed ?? 0}
              </div>
              <div className="text-[11px] text-slate-600">
                Jr: {contestProgress?.nationalConfirmed ?? 0}/1000 • Wk: {contestProgress?.weeklyConfirmed ?? 0}/500
              </div>
            </div>
          </div>

          {/* Live Daily Visits Bar Graph */}
          <div className="bg-slate-50 border rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                📈 Daily Website Visitors Graph (Last {dailySeries.length || 0} Days)
              </h3>
              <span className="text-[11px] text-slate-500">
                Bars show Daily Visits + Clicks
              </span>
            </div>
            {dailySeries.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No daily traffic recorded yet. Visits to cbcmaterials.shop will appear here live!
              </p>
            ) : (
              <div className="flex items-end gap-2 h-44 pt-4 pb-1 overflow-x-auto">
                {dailySeries.map((day) => {
                  const pct = Math.max(6, Math.round((day.views / maxViews) * 100));
                  return (
                    <div key={day.date} className="flex-1 min-w-[40px] flex flex-col items-center gap-1">
                      <span className="text-[10px] font-bold text-slate-700">{day.views}</span>
                      <div className="w-full flex items-end justify-center h-28 bg-slate-200/70 rounded-t-lg overflow-hidden">
                        <div
                          className="w-full bg-gradient-to-t from-indigo-600 to-emerald-400 rounded-t-lg transition-all duration-500"
                          style={{ height: `${pct}%` }}
                          title={`${day.date}: ${day.views} visits, ${day.impressions} impressions, ${day.clicks} clicks`}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-slate-600">
                        {day.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* "How Far We Are" Goal Progress Bars */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border rounded-xl space-y-3">
              <h3 className="text-sm font-bold text-slate-900">🎯 How Far We Are — Contest Thresholds</h3>
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Junior / Primary / Senior National Contest</span>
                  <span>{contestProgress?.nationalConfirmed ?? 0} / 1,000</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2.5">
                  <div
                    className="bg-amber-500 h-2.5 rounded-full"
                    style={{ width: `${Math.min(100, ((contestProgress?.nationalConfirmed ?? 0) / 1000) * 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Weekly Friday Night Challenge</span>
                  <span>{contestProgress?.weeklyConfirmed ?? 0} / 500</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2.5">
                  <div
                    className="bg-purple-600 h-2.5 rounded-full"
                    style={{ width: `${Math.min(100, ((contestProgress?.weeklyConfirmed ?? 0) / 500) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Google AdSense Quick Integration */}
            <div className="p-4 border rounded-xl bg-slate-900 text-white space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-emerald-300">🌐 Google AdSense Integration</h3>
                {adsenseEnabled && adsenseClientId ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" /> Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-amber-500/20 text-amber-300 px-2.5 py-0.5 rounded-full">
                    <AlertCircle className="w-3 h-3" /> Add Publisher ID
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  placeholder="ca-pub-XXXXXXXXXXXXXXXX"
                  value={adsenseClientId}
                  onChange={(e) => setAdsenseClientId(e.target.value)}
                  className="rounded-lg px-3 py-2 bg-slate-950 border border-slate-700 text-white"
                />
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adsenseEnabled}
                      onChange={(e) => setAdsenseEnabled(e.target.checked)}
                    />
                    <span>Enable AdSense</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adsenseAutoAds}
                      onChange={(e) => setAdsenseAutoAds(e.target.checked)}
                    />
                    <span>Auto Ads</span>
                  </label>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void saveGoogleAdsense()}
                disabled={savingAdsense}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-4 py-2 rounded-lg text-xs cursor-pointer"
              >
                {savingAdsense ? 'Saving…' : '💾 Save & Activate Google AdSense'}
              </button>
              {adsenseMsg && <p className="text-xs text-emerald-200">{adsenseMsg}</p>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
