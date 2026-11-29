'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminBulkContactsPanel from '@/components/AdminBulkContactsPanel';

export default function PhoneContactsClient() {
  const [password, setPassword] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const saved = window.sessionStorage.getItem('cbc_admin_pw') || '';
    if (saved) {
      queueMicrotask(() => {
        setPassword(saved);
        setUnlocked(true);
      });
    }
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/admin/bulk-contacts', {
        headers: { 'x-admin-password': password.trim() },
      });
      if (!res.ok) {
        setError('Invalid admin password');
        return;
      }
      window.sessionStorage.setItem('cbc_admin_pw', password.trim());
      setUnlocked(true);
    } catch {
      setError('Network error');
    }
  };

  return (
    <main className="max-w-4xl mx-auto p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          📱 Phone Contacts Bulk Upload &amp; ON/OFF Manager
        </h1>
        <Link href="/admin" className="text-xs font-bold text-blue-700 underline">
          ← Full CBC Admin
        </Link>
      </div>

      {!unlocked ? (
        <form onSubmit={handleUnlock} className="bg-white border rounded-2xl p-5 space-y-3 max-w-md">
          <p className="text-sm text-slate-700 font-semibold">
            Enter your CBC Admin Password to upload contacts from your phone and toggle numbers ON/OFF:
          </p>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Admin password"
            className="w-full border rounded-xl px-3 py-2.5 text-sm"
            required
          />
          {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}
          <button
            type="submit"
            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5 rounded-xl text-sm cursor-pointer"
          >
            Unlock Contacts Manager
          </button>
        </form>
      ) : (
        <AdminBulkContactsPanel password={password} defaultOpen={true} />
      )}
    </main>
  );
}
