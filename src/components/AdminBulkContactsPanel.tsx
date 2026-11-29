'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { UploadCloud, Send, Users, Search, MessageCircle, Smartphone, Trash2, CheckSquare } from 'lucide-react';

interface BulkContact {
  id: string;
  name: string;
  phoneIntl: string;
  phoneLocal: string;
  label: string;
  enabled?: boolean;
  addedAt: string;
  lastMessagedAt?: string;
}

interface BulkSendResult {
  id: string;
  name: string;
  phoneLocal: string;
  whatsappSent: boolean;
  inboxSent: boolean;
  whatsappUrl: string;
  smsUrl: string;
  note: string;
}

const DEFAULT_BULK_AD =
  'Hello {name}, *CBCKENYA.SHOP* invites you to participate in our National & Weekly Friday Night CBC Contests (Primary 1–6, Junior 6–9 & Senior 10–12)! 🏆 Gifts: Brand New Laptop, KSh 20,000 School Fee, School Uniforms, KSh 1,500 Shopping Vouchers & KSh 2,000 + Brand New Shoes for top referrers. 📚 We also offer 2026 CBC Schemes, Lesson Notes, KJSEA/KPSEA Exams, Holiday Tuition & Tutor Peter Videos. Register here: https://www.cbcmaterials.shop/contest';

export default function AdminBulkContactsPanel({
  password,
  defaultOpen = false,
}: {
  password: string;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [copiedPhoneLink, setCopiedPhoneLink] = useState(false);
  const [contacts, setContacts] = useState<BulkContact[]>([]);
  const [hasWhatsAppApi, setHasWhatsAppApi] = useState(false);
  const [hasSmsApi, setHasSmsApi] = useState(false);
  const [rawInput, setRawInput] = useState('');
  const [labelInput, setLabelInput] = useState('National Contest Lead');
  const [searchTerm, setSearchTerm] = useState('');
  const [showUnsentOnly, setShowUnsentOnly] = useState(false);
  const [batchSize, setBatchSize] = useState<number>(50);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [channel, setChannel] = useState<'both' | 'whatsapp' | 'inbox'>('both');
  const [messageText, setMessageText] = useState(DEFAULT_BULK_AD);
  const [statusMsg, setStatusMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [sendResults, setSendResults] = useState<BulkSendResult[]>([]);
  const [showApiSetup, setShowApiSetup] = useState(false);
  const [apiForm, setApiForm] = useState({
    whapiToken: '',
    metaAccessToken: '',
    metaPhoneNumberId: '',
    whatsappWebhookUrl: '',
    atUsername: '',
    atApiKey: '',
    atSenderId: 'CBCKENYA',
    twilioSid: '',
    twilioToken: '',
    twilioFrom: '',
    smsWebhookUrl: '',
  });

  const loadContacts = async () => {
    try {
      const res = await fetch('/api/admin/bulk-contacts', {
        headers: { 'x-admin-password': password },
      });
      const data = await res.json();
      if (data.ok) {
        const loadedContacts: BulkContact[] = data.contacts || [];
        setContacts(loadedContacts);
        setSelectedIds(
          loadedContacts
            .filter((c) => c.enabled !== false && !c.lastMessagedAt)
            .slice(0, 50)
            .map((c) => c.id)
        );
        setHasWhatsAppApi(Boolean(data.hasWhatsAppApi));
        setHasSmsApi(Boolean(data.hasSmsApi));
      }
    } catch {}
  };

  useEffect(() => {
    const handler = () => setIsOpen(true);
    window.addEventListener('open-bulk-contacts', handler);
    return () => window.removeEventListener('open-bulk-contacts', handler);
  }, []);

  useEffect(() => {
    if (!isOpen || !password) return;
    let active = true;
    fetch('/api/admin/bulk-contacts', {
      headers: { 'x-admin-password': password },
    })
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data.ok) return;
        const loadedContacts: BulkContact[] = data.contacts || [];
        setContacts(loadedContacts);
        setSelectedIds(
          loadedContacts
            .filter((c) => c.enabled !== false && !c.lastMessagedAt)
            .slice(0, 50)
            .map((c) => c.id)
        );
        setHasWhatsAppApi(Boolean(data.hasWhatsAppApi));
        setHasSmsApi(Boolean(data.hasSmsApi));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, password]);

  const filteredContacts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return contacts.filter((c) => {
      if (showUnsentOnly && c.lastMessagedAt) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phoneLocal.includes(q) ||
        c.phoneIntl.includes(q) ||
        c.label.toLowerCase().includes(q)
      );
    });
  }, [contacts, searchTerm, showUnsentOnly]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawInput(text);
    setStatusMsg(`Loaded ${file.name}. Click "Save & Import Contacts" below.`);
  };

  const handleImport = async () => {
    if (!rawInput.trim()) {
      setStatusMsg('❌ Please upload a contact file (.vcf / .csv / .txt) or paste phone numbers first.');
      return;
    }
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/bulk-contacts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({
          action: 'import',
          rawText: rawInput,
          label: labelInput,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setContacts(data.contacts || []);
        setRawInput('');
        setStatusMsg(`✅ Imported ${data.addedCount} new contacts (Total saved: ${data.totalCount}).`);
      } else {
        setStatusMsg(`❌ ${data.error || 'Import failed'}`);
      }
    } catch {
      setStatusMsg('❌ Network error importing contacts.');
    } finally {
      setBusy(false);
    }
  };

  const unsentFiltered = useMemo(
    () => filteredContacts.filter((c) => c.enabled !== false && !c.lastMessagedAt),
    [filteredContacts]
  );

  const selectNextUnsent = (count: number) => {
    const batch = unsentFiltered.slice(0, count).map((c) => c.id);
    setSelectedIds(batch);
    setStatusMsg(
      batch.length > 0
        ? `⏭️ Selected next ${batch.length} unsent contacts in systematic order (${unsentFiltered.length - batch.length} unsent remaining).`
        : '✅ All enabled contacts in this list have already been messaged!'
    );
  };

  const selectFirst100 = () => {
    setSelectedIds(
      filteredContacts.filter((c) => c.enabled !== false).slice(0, 100).map((c) => c.id)
    );
  };

  const selectAllFiltered = () => {
    setSelectedIds(filteredContacts.filter((c) => c.enabled !== false).map((c) => c.id));
  };

  const toggleContactEnabled = async (id: string, nextEnabled: boolean) => {
    setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, enabled: nextEnabled } : c)));
    if (!nextEnabled) {
      setSelectedIds((prev) => prev.filter((x) => x !== id));
    }
    try {
      await fetch('/api/admin/bulk-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-password': password },
        body: JSON.stringify({ action: 'toggle_active', id, enabled: nextEnabled }),
      });
    } catch {}
  };

  const toggleAllFilteredEnabled = async (nextEnabled: boolean) => {
    const ids = filteredContacts.map((c) => c.id);
    if (ids.length === 0) return;
    setContacts((prev) =>
      prev.map((c) => (ids.includes(c.id) ? { ...c, enabled: nextEnabled } : c))
    );
    if (!nextEnabled) {
      setSelectedIds((prev) => prev.filter((x) => !ids.includes(x)));
    }
    try {
      await fetch('/api/admin/bulk-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-password': password },
        body: JSON.stringify({ action: 'toggle_active', ids, enabled: nextEnabled }),
      });
    } catch {}
  };

  const pickFromPhoneContacts = async () => {
    const nav = navigator as Navigator & {
      contacts?: {
        select: (
          props: string[],
          opts?: { multiple?: boolean }
        ) => Promise<Array<{ name?: string[]; tel?: string[] }>>;
      };
    };
    if (!nav.contacts?.select) {
      setStatusMsg(
        '📱 Direct Contact Picker is supported on Android Chrome. On iPhone/PC, export your contacts as .vcf and click "Choose Contact File (.vcf, .csv, .txt)" below!'
      );
      return;
    }
    try {
      const picked = await nav.contacts.select(['name', 'tel'], { multiple: true });
      if (!picked || picked.length === 0) return;
      const lines: string[] = [];
      for (const entry of picked) {
        const cname = (entry.name?.[0] || 'Customer').replace(/,/g, ' ').trim();
        for (const t of entry.tel || []) {
          lines.push(`${cname}, ${t}, ${labelInput || 'Phone Contact'}`);
        }
      }
      if (lines.length === 0) return;
      setBusy(true);
      const res = await fetch('/api/admin/bulk-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-password': password },
        body: JSON.stringify({
          action: 'import',
          rawText: lines.join('\n'),
          label: labelInput || 'Phone Contact',
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setContacts(data.contacts || []);
        setStatusMsg(`✅ Uploaded ${data.addedCount} contacts from your phone (Total: ${data.totalCount}).`);
      } else {
        setStatusMsg(`❌ ${data.error || 'Import failed'}`);
      }
    } catch {
      setStatusMsg('Cancelled or unable to read phone contacts.');
    } finally {
      setBusy(false);
    }
  };

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkSend = async () => {
    const idsToSend =
      selectedIds.length > 0
        ? selectedIds
        : unsentFiltered.slice(0, batchSize).map((c) => c.id);
    if (idsToSend.length === 0) {
      setStatusMsg('✅ All enabled contacts have already been messaged!');
      return;
    }
    setBusy(true);
    setStatusMsg('');
    setSendResults([]);
    try {
      const res = await fetch('/api/admin/bulk-contacts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({
          action: 'send_bulk',
          contactIds: idsToSend,
          channel,
          message: messageText,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setSendResults(data.results || []);
        setStatusMsg(
          `✅ Processed ${data.processed} contacts — WhatsApp API Sent: ${data.whatsappSentCount}, SMS Inbox API Sent: ${data.inboxSentCount}. Auto-selected next unsent batch!`
        );
        const reloadRes = await fetch('/api/admin/bulk-contacts', {
          headers: { 'x-admin-password': password },
        });
        const reloadData = await reloadRes.json().catch(() => null);
        if (reloadData?.ok) {
          const fresh: BulkContact[] = reloadData.contacts || [];
          setContacts(fresh);
          setSelectedIds(
            fresh
              .filter((c) => c.enabled !== false && !c.lastMessagedAt)
              .slice(0, batchSize)
              .map((c) => c.id)
          );
        } else {
          await loadContacts();
        }
      } else {
        setStatusMsg(`❌ ${data.error || 'Bulk send failed'}`);
      }
    } catch {
      setStatusMsg('❌ Network error sending bulk messages.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendAllUnsent = async () => {
    const allUnsentIds = contacts
      .filter((c) => c.enabled !== false && !c.lastMessagedAt)
      .map((c) => c.id);
    if (allUnsentIds.length === 0) {
      setStatusMsg('✅ All active contacts have already been sent (excluding deleted).');
      return;
    }
    setBusy(true);
    setSendResults([]);
    const chunkSize = 50;
    const totalChunks = Math.ceil(allUnsentIds.length / chunkSize);
    let totalWa = 0;
    let totalSms = 0;
    const aggregatedResults: BulkSendResult[] = [];
    try {
      for (let i = 0; i < totalChunks; i++) {
        const chunkIds = allUnsentIds.slice(i * chunkSize, (i + 1) * chunkSize);
        setStatusMsg(
          `⏳ Sending to ALL Unsent: batch ${i + 1}/${totalChunks} (${Math.min((i + 1) * chunkSize, allUnsentIds.length)}/${allUnsentIds.length})...`
        );
        const res = await fetch('/api/admin/bulk-contacts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-password': password,
          },
          body: JSON.stringify({
            action: 'send_bulk',
            contactIds: chunkIds,
            channel,
            message: messageText,
          }),
        });
        const data = await res.json();
        if (!data?.ok) {
          setStatusMsg(`❌ Stopped at batch ${i + 1}: ${data?.error || 'Send failed'}`);
          break;
        }
        totalWa += Number(data.whatsappSentCount || 0);
        totalSms += Number(data.inboxSentCount || 0);
        if (Array.isArray(data.results)) {
          aggregatedResults.push(...data.results);
          setSendResults([...aggregatedResults]);
        }
      }
      setStatusMsg(
        `✅ Finished ALL Unsent (${allUnsentIds.length} contacts, excl. sent & deleted) — WhatsApp Sent: ${totalWa}, SMS Sent: ${totalSms}.`
      );
      await loadContacts();
    } catch {
      setStatusMsg('❌ Network error while sending to all unsent.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveApiConfig = async () => {
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/bulk-contacts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({
          action: 'save_config',
          ...apiForm,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setHasWhatsAppApi(Boolean(data.hasWhatsAppApi));
        setHasSmsApi(Boolean(data.hasSmsApi));
        setShowApiSetup(false);
        setStatusMsg(`✅ ${data.message}`);
      } else {
        setStatusMsg(`❌ ${data.error || 'Failed to save API settings'}`);
      }
    } catch {
      setStatusMsg('❌ Network error saving API settings.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch('/api/admin/bulk-contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-password': password },
      body: JSON.stringify({ action: 'delete', id }),
    });
    const data = await res.json();
    if (data.ok) {
      setContacts(data.contacts || []);
      setSelectedIds((prev) => prev.filter((x) => x !== id));
    }
  };

  return (
    <section id="bulk-contacts-panel" className="bg-white border-2 border-emerald-500 rounded-2xl p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Bulk Contacts Upload &amp; Messaging (100+ Numbers: WhatsApp &amp; Inbox)
            </h2>
            <p className="text-xs text-slate-600">
              Upload phone numbers from your contact list (.vcf, .csv, .txt or paste), identify customers by Name &amp; Tag, and send bulk WhatsApp + SMS Inbox messages.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2.5 rounded-xl text-sm inline-flex items-center gap-2 cursor-pointer"
        >
          <UploadCloud className="w-4 h-4" />
          <span>{isOpen ? 'Hide Bulk Contacts Panel' : 'Upload Contacts & Send Bulk (100+)'}</span>
        </button>
      </div>

      {isOpen && (
        <div className="pt-4 border-t border-slate-200 space-y-6">
          {/* API Readiness Badges + Setup Toggle */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`px-3 py-1 rounded-full font-bold ${hasWhatsAppApi ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
              {hasWhatsAppApi ? '✅ WhatsApp API Connected' : '⚠️ WhatsApp API Not Connected'}
            </span>
            <span className={`px-3 py-1 rounded-full font-bold ${hasSmsApi ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
              {hasSmsApi ? '✅ SMS Inbox API Connected' : '⚠️ SMS Inbox API Not Connected'}
            </span>
            <button
              type="button"
              onClick={() => setShowApiSetup((v) => !v)}
              className="bg-slate-800 hover:bg-slate-900 text-white px-3 py-1 rounded-full font-bold cursor-pointer"
            >
              {showApiSetup ? 'Close API Setup' : '⚙️ Connect WhatsApp & SMS APIs'}
            </button>
            <button
              type="button"
              onClick={() => {
                const url = 'https://www.cbcmaterials.shop/phone-contacts';
                navigator.clipboard?.writeText(url);
                setCopiedPhoneLink(true);
                setTimeout(() => setCopiedPhoneLink(false), 3000);
              }}
              className="bg-blue-700 hover:bg-blue-800 text-white px-3 py-1 rounded-full font-bold cursor-pointer"
            >
              {copiedPhoneLink ? '✅ Phone Upload Link Copied!' : '📱 Copy Phone Upload Link'}
            </button>
            <a
              href="/phone-contacts"
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1 rounded-full font-bold"
            >
              Open Phone Page →
            </a>
          </div>

          {showApiSetup && (
            <div className="bg-slate-900 text-white rounded-xl p-4 space-y-3 text-xs">
              <div className="font-bold text-sm text-emerald-300">
                ⚙️ Connect Automated Bulk WhatsApp &amp; SMS Inbox APIs (Saved Securely in Cloud Vault)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-2 bg-slate-800 p-3 rounded-lg">
                  <div className="font-bold text-emerald-300">WhatsApp API (Whapi.cloud, Meta Cloud, or Webhook)</div>
                  <input
                    type="password"
                    placeholder="Whapi.cloud API Token (recommended)"
                    value={apiForm.whapiToken}
                    onChange={(e) => setApiForm({ ...apiForm, whapiToken: e.target.value })}
                    className="w-full rounded px-2.5 py-1.5 bg-slate-950 border border-slate-700 text-white"
                  />
                  <input
                    type="password"
                    placeholder="Meta WhatsApp Access Token (optional)"
                    value={apiForm.metaAccessToken}
                    onChange={(e) => setApiForm({ ...apiForm, metaAccessToken: e.target.value })}
                    className="w-full rounded px-2.5 py-1.5 bg-slate-950 border border-slate-700 text-white"
                  />
                  <input
                    type="text"
                    placeholder="Meta Phone Number ID (optional)"
                    value={apiForm.metaPhoneNumberId}
                    onChange={(e) => setApiForm({ ...apiForm, metaPhoneNumberId: e.target.value })}
                    className="w-full rounded px-2.5 py-1.5 bg-slate-950 border border-slate-700 text-white"
                  />
                  <input
                    type="text"
                    placeholder="Custom WhatsApp Webhook URL (optional)"
                    value={apiForm.whatsappWebhookUrl}
                    onChange={(e) => setApiForm({ ...apiForm, whatsappWebhookUrl: e.target.value })}
                    className="w-full rounded px-2.5 py-1.5 bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div className="space-y-2 bg-slate-800 p-3 rounded-lg">
                  <div className="font-bold text-sky-300">SMS Inbox API (Africa&apos;s Talking, Twilio, or Webhook)</div>
                  <input
                    type="text"
                    placeholder="Africa's Talking Username (e.g. cbcmaterials)"
                    value={apiForm.atUsername}
                    onChange={(e) => setApiForm({ ...apiForm, atUsername: e.target.value })}
                    className="w-full rounded px-2.5 py-1.5 bg-slate-950 border border-slate-700 text-white"
                  />
                  <input
                    type="password"
                    placeholder="Africa's Talking API Key"
                    value={apiForm.atApiKey}
                    onChange={(e) => setApiForm({ ...apiForm, atApiKey: e.target.value })}
                    className="w-full rounded px-2.5 py-1.5 bg-slate-950 border border-slate-700 text-white"
                  />
                  <input
                    type="text"
                    placeholder="SMS Sender ID (e.g. CBCKENYA)"
                    value={apiForm.atSenderId}
                    onChange={(e) => setApiForm({ ...apiForm, atSenderId: e.target.value })}
                    className="w-full rounded px-2.5 py-1.5 bg-slate-950 border border-slate-700 text-white"
                  />
                  <input
                    type="text"
                    placeholder="Twilio Account SID (optional)"
                    value={apiForm.twilioSid}
                    onChange={(e) => setApiForm({ ...apiForm, twilioSid: e.target.value })}
                    className="w-full rounded px-2.5 py-1.5 bg-slate-950 border border-slate-700 text-white"
                  />
                  <input
                    type="text"
                    placeholder="Custom SMS Webhook URL (optional)"
                    value={apiForm.smsWebhookUrl}
                    onChange={(e) => setApiForm({ ...apiForm, smsWebhookUrl: e.target.value })}
                    className="w-full rounded px-2.5 py-1.5 bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleSaveApiConfig}
                disabled={busy}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-4 py-2 rounded-lg cursor-pointer"
              >
                {busy ? 'Saving…' : '💾 Save & Activate WhatsApp + SMS APIs'}
              </button>
            </div>
          )}

          {/* Step 1: Upload / Paste Contacts */}
          <div className="bg-slate-50 border rounded-xl p-4 space-y-3">
            <h3 className="font-bold text-sm text-slate-900">1. Upload Contact List (.vcf, .csv, .txt), Pick From Phone, or Paste 100+ Numbers</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void pickFromPhoneContacts()}
                disabled={busy}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-black px-4 py-2 rounded-xl text-xs cursor-pointer"
              >
                📱 Pick All Contacts From Phone (Android)
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  'Open this link on your phone to upload all contacts at once: https://www.cbcmaterials.shop/phone-contacts'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-green-700 hover:bg-green-800 text-white font-bold px-3 py-2 rounded-xl text-xs"
              >
                📲 Send Link to My Phone WhatsApp
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block border-2 border-dashed border-emerald-400 rounded-xl p-3 bg-white cursor-pointer text-xs font-semibold text-emerald-800 hover:bg-emerald-50">
                <span>📁 Choose Contact File (.vcf, .csv, .txt)</span>
                <input type="file" accept=".vcf,.csv,.txt" onChange={handleFileUpload} className="hidden" />
              </label>
              <input
                type="text"
                value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                placeholder="Customer Tag / Group (e.g. Grade 7 Parents)"
                className="border rounded-xl px-3 py-2 text-sm bg-white"
              />
            </div>
            <textarea
              rows={4}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder={"Paste 100+ numbers or Name, Phone, Tag (one per line):\nJohn Kamau, 0705759072, Grade 7 Parent\nMary Wanjiku, 0712345678, Teacher"}
              className="w-full border rounded-xl p-3 text-xs font-mono bg-white"
            />
            <button
              type="button"
              onClick={handleImport}
              disabled={busy}
              className="bg-blue-700 hover:bg-blue-800 text-white font-bold px-4 py-2 rounded-xl text-sm cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Saving…' : '💾 Save & Import Contacts'}
            </button>
          </div>

          {/* Step 2: Identify Customers & Select 100+ */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Identify customer by Name, Phone (07...), or Tag..."
                  className="w-full border rounded-xl pl-9 pr-3 py-2 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowUnsentOnly((v) => !v)}
                className={`text-xs font-black px-3 py-2 rounded-xl border cursor-pointer ${
                  showUnsentOnly
                    ? 'bg-amber-500 text-slate-950 border-amber-600'
                    : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                }`}
              >
                ⏳ Unsent ({contacts.filter((c) => c.enabled !== false && !c.lastMessagedAt).length})
              </button>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => selectNextUnsent(50)}
                  className="bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-black px-3 py-2 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5" /> ⏭️ Next 50 Unsent ({Math.min(50, unsentFiltered.length)})
                </button>
                <button
                  type="button"
                  onClick={() => selectNextUnsent(100)}
                  className="bg-purple-700 hover:bg-purple-800 text-white text-xs font-black px-3 py-2 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5" /> ⏭️ Next 100 Unsent ({Math.min(100, unsentFiltered.length)})
                </button>
                <button
                  type="button"
                  onClick={selectFirst100}
                  className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-3 py-2 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5" /> First 100 ({Math.min(100, filteredContacts.length)})
                </button>
                <button
                  type="button"
                  onClick={selectAllFiltered}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-900 text-xs font-bold px-3 py-2 rounded-lg cursor-pointer"
                >
                  Select All ({filteredContacts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-2 rounded-lg cursor-pointer"
                >
                  Clear ({selectedIds.length})
                </button>
                <button
                  type="button"
                  onClick={() => void toggleAllFilteredEnabled(true)}
                  className="bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-bold px-3 py-2 rounded-lg cursor-pointer"
                >
                  🟢 Switch All ON
                </button>
                <button
                  type="button"
                  onClick={() => void toggleAllFilteredEnabled(false)}
                  className="bg-rose-100 hover:bg-rose-200 text-rose-900 text-xs font-bold px-3 py-2 rounded-lg cursor-pointer"
                >
                  ⚫ Switch All OFF
                </button>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto border rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-100 sticky top-0">
                  <tr>
                    <th className="p-2 text-left">#</th>
                    <th className="p-2 text-left">Pick</th>
                    <th className="p-2 text-left">Receive Messages</th>
                    <th className="p-2 text-left">Queue Status</th>
                    <th className="p-2 text-left">Customer Name</th>
                    <th className="p-2 text-left">Phone</th>
                    <th className="p-2 text-left">Tag / Label</th>
                    <th className="p-2 text-left">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredContacts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-4 text-center text-slate-500">
                        No contacts uploaded yet. Upload your contact list above!
                      </td>
                    </tr>
                  ) : (
                    filteredContacts.map((c, idx) => {
                      const isOn = c.enabled !== false;
                      return (
                      <tr key={c.id} className={`border-t ${isOn ? 'hover:bg-slate-50' : 'bg-slate-100 opacity-60'}`}>
                        <td className="p-2 font-mono text-slate-500">{idx + 1}</td>
                        <td className="p-2">
                          <input
                            type="checkbox"
                            disabled={!isOn}
                            checked={isOn && selectedIds.includes(c.id)}
                            onChange={() => toggleId(c.id)}
                          />
                        </td>
                        <td className="p-2">
                          <button
                            type="button"
                            onClick={() => void toggleContactEnabled(c.id, !isOn)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-black cursor-pointer transition ${
                              isOn
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'bg-slate-400 text-white hover:bg-slate-500'
                            }`}
                          >
                            {isOn ? '🟢 ON' : '⚫ OFF'}
                          </button>
                        </td>
                        <td className="p-2">
                          {c.lastMessagedAt ? (
                            <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold text-[10px]">
                              ✅ Sent
                            </span>
                          ) : (
                            <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold text-[10px]">
                              ⏳ Next
                            </span>
                          )}
                        </td>
                        <td className="p-2 font-bold text-slate-900">{c.name}</td>
                        <td className="p-2 font-mono">{c.phoneLocal}</td>
                        <td className="p-2">
                          <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-semibold">
                            {c.label}
                          </span>
                        </td>
                        <td className="p-2">
                          <button
                            type="button"
                            onClick={() => handleDelete(c.id)}
                            className="text-red-600 hover:text-red-800 cursor-pointer"
                            title="Remove contact"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Step 3: Compose & Send Bulk WhatsApp + Inbox */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-3">
            <h3 className="font-bold text-sm text-emerald-950">
              3. Send Bulk Message ({selectedIds.length} Selected) — Use {'{name}'} to personalize
            </h3>
            <div className="flex flex-wrap gap-2">
              {(['both', 'whatsapp', 'inbox'] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannel(ch)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    channel === ch ? 'bg-emerald-700 text-white' : 'bg-white border text-slate-800'
                  }`}
                >
                  {ch === 'both' ? '📲 Both WhatsApp & Inbox (SMS)' : ch === 'whatsapp' ? '💬 WhatsApp Only' : '📩 Inbox (SMS) Only'}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full border rounded-xl p-3 text-xs bg-white"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1 bg-white border rounded-xl px-2.5 py-1.5 text-xs">
                <span className="font-bold text-slate-600">Batch:</span>
                {[25, 50, 100].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      setBatchSize(sz);
                      selectNextUnsent(sz);
                    }}
                    className={`px-2 py-0.5 rounded-lg font-black cursor-pointer ${
                      batchSize === sz ? 'bg-indigo-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowUnsentOnly(true);
                  selectNextUnsent(batchSize);
                }}
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black px-4 py-2.5 rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckSquare className="w-4 h-4" />
                <span>⏳ Unsent (Next {Math.min(batchSize, unsentFiltered.length)})</span>
              </button>
              <button
                type="button"
                onClick={handleBulkSend}
                disabled={busy || (selectedIds.length === 0 && unsentFiltered.length === 0)}
                className="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold px-5 py-2.5 rounded-xl text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  {busy
                    ? 'Sending…'
                    : `🚀 Send Bulk Message to ${selectedIds.length || Math.min(batchSize, unsentFiltered.length)} Customers`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void handleSendAllUnsent()}
                disabled={busy || contacts.filter((c) => c.enabled !== false && !c.lastMessagedAt).length === 0}
                className="bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white font-black px-5 py-2.5 rounded-xl text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  🚀 Send to ALL Unsent ({contacts.filter((c) => c.enabled !== false && !c.lastMessagedAt).length} — Excl. Sent &amp; Deleted)
                </span>
              </button>
            </div>
          </div>

          {statusMsg && (
            <p className="text-sm font-semibold p-3 rounded-xl bg-slate-100 text-slate-900">{statusMsg}</p>
          )}

          {sendResults.length > 0 && (
            <div className="max-h-56 overflow-y-auto border rounded-xl p-3 space-y-2 bg-white">
              <div className="text-xs font-bold text-slate-700">Bulk Dispatch Results ({sendResults.length}):</div>
              {sendResults.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-xs border-t pt-2">
                  <div>
                    <span className="font-bold">{r.name}</span> ({r.phoneLocal}) — <span className="text-slate-600">{r.note}</span>
                  </div>
                  <div className="flex gap-2">
                    <a
                      href={r.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-green-600 text-white px-2.5 py-1 rounded font-bold inline-flex items-center gap-1"
                    >
                      <MessageCircle className="w-3 h-3" /> WA
                    </a>
                    <a
                      href={r.smsUrl}
                      className="bg-blue-600 text-white px-2.5 py-1 rounded font-bold inline-flex items-center gap-1"
                    >
                      <Smartphone className="w-3 h-3" /> Inbox
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
