import crypto from 'crypto';
import { supabaseAdmin } from '@/lib/supabase';
import {
  normalizeKenyanPhone,
  sendWhatsAppAdminNotification,
  toLocalKenyanFormat,
} from '@/lib/mpesa';

const BUCKET = 'cbc-materials';
const REGISTRY_KEY = '_system/promoters-registry.json';
export const PROMOTER_COMMISSION_RATE = 0.3; // 30% M-Pesa commission
export const MAX_PROMOTERS = 100;
const SITE_BASE = 'https://www.cbcmaterials.shop';

export interface PromoterRecord {
  id: string;
  code: string;
  name: string;
  phone: string; // 2547...
  localPhone: string; // 07...
  commissionRate: number;
  referralLink: string;
  createdAt: string;
  totalReferrals: number;
  totalSalesKes: number;
  totalCommissionKes: number;
  paidCommissionKes: number;
}

export interface PromoterSaleRecord {
  id: string;
  checkoutRequestIds: string[];
  promoterCode: string;
  promoterName: string;
  promoterPhone: string;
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
  paidAt?: string;
}

export interface PromotersStore {
  promoters: PromoterRecord[];
  sales: PromoterSaleRecord[];
  updatedAt: string;
}

const EMPTY_STORE: PromotersStore = {
  promoters: [],
  sales: [],
  updatedAt: new Date(0).toISOString(),
};

export async function loadPromotersStore(): Promise<PromotersStore> {
  try {
    const { data, error } = await supabaseAdmin.storage.from(BUCKET).download(REGISTRY_KEY);
    if (error || !data) return { ...EMPTY_STORE, promoters: [], sales: [] };
    const parsed = JSON.parse(await data.text());
    return {
      promoters: Array.isArray(parsed?.promoters) ? parsed.promoters : [],
      sales: Array.isArray(parsed?.sales) ? parsed.sales : [],
      updatedAt: parsed?.updatedAt || new Date().toISOString(),
    };
  } catch {
    return { ...EMPTY_STORE, promoters: [], sales: [] };
  }
}

async function savePromotersStore(store: PromotersStore): Promise<void> {
  store.updatedAt = new Date().toISOString();
  await supabaseAdmin.storage
    .from(BUCKET)
    .upload(REGISTRY_KEY, Buffer.from(JSON.stringify(store, null, 2)), {
      contentType: 'application/json',
      upsert: true,
    });
}

export function extractPromoCodeFromCookie(cookieHeader: string | null): string {
  if (!cookieHeader) return '';
  const match = cookieHeader.match(/(?:^|;\s*)cbc_promo_code=([^;]+)/i);
  if (!match || !match[1]) return '';
  return decodeURIComponent(match[1]).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateUniquePromoterCode(name: string, existingCodes: Set<string>): string {
  const letters = String(name || '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 3);
  const prefix = letters.length >= 2 ? letters : 'CBC';

  for (let attempt = 0; attempt < 40; attempt++) {
    const bytes = crypto.randomBytes(6);
    let rand = '';
    for (let i = 0; i < 6; i++) {
      rand += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    }
    const candidate = `${prefix}-${rand}`;
    if (!existingCodes.has(candidate)) {
      existingCodes.add(candidate);
      return candidate;
    }
  }
  const fallback = `P-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  existingCodes.add(fallback);
  return fallback;
}

export function buildPromoterWelcomeMessage(promoter: PromoterRecord): string {
  return (
    `🎉 Welcome ${promoter.name} as an official CBCMATERIALS.SHOP Promoter!\n\n` +
    `Share your unique website referral link below and earn *30% direct M-Pesa commission* on EVERY customer who buys (CBC Schemes, Notes, Exams, National Contests, Tutors & CV Maker):\n\n` +
    `${promoter.referralLink}\n\n` +
    `💰 Your M-Pesa Commission Number: ${promoter.localPhone}\n` +
    `🔑 Your Unique Promoter Code: ${promoter.code}`
  );
}

export function buildPromoterWaUrl(promoter: PromoterRecord): string {
  return `https://wa.me/${promoter.phone}?text=${encodeURIComponent(buildPromoterWelcomeMessage(promoter))}`;
}

export async function tryAutoSendPromoterWhatsApp(
  promoter: PromoterRecord
): Promise<{ sentViaApi: boolean; waLink: string }> {
  const waLink = buildPromoterWaUrl(promoter);
  const waToken = (process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_WHATSAPP_TOKEN || '').trim();
  const waPhoneId = (process.env.WHATSAPP_PHONE_NUMBER_ID || process.env.META_WHATSAPP_PHONE_ID || '').trim();
  if (!waToken || !waPhoneId) {
    return { sentViaApi: false, waLink };
  }
  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${waPhoneId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${waToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: promoter.phone,
        type: 'text',
        text: { body: buildPromoterWelcomeMessage(promoter) },
      }),
      signal: AbortSignal.timeout(8000),
    });
    return { sentViaApi: res.ok, waLink };
  } catch {
    return { sentViaApi: false, waLink };
  }
}

export async function addOrGetPromoter(input: {
  name: string;
  phone: string;
}): Promise<{ ok: boolean; error?: string; promoter?: PromoterRecord; isNew?: boolean }> {
  const normalized = normalizeKenyanPhone(input.phone);
  if (!normalized) {
    return {
      ok: false,
      error: 'Enter a valid M-Pesa phone number (e.g. 0712345678 or 0112345678).',
    };
  }
  const localPhone = toLocalKenyanFormat(normalized) || normalized;
  const cleanName = String(input.name || '').trim().slice(0, 60) || `Promoter ${localPhone.slice(-4)}`;

  const store = await loadPromotersStore();
  const existing = store.promoters.find((p) => p.phone === normalized);
  if (existing) {
    if (input.name && input.name.trim() && existing.name.startsWith('Promoter ')) {
      existing.name = cleanName;
      await savePromotersStore(store);
    }
    return { ok: true, promoter: existing, isNew: false };
  }

  if (store.promoters.length >= MAX_PROMOTERS) {
    return {
      ok: false,
      error: `Maximum limit of ${MAX_PROMOTERS} promoters reached. Remove an inactive promoter in Admin to add more.`,
    };
  }

  const existingCodes = new Set(store.promoters.map((p) => p.code.toUpperCase()));
  const code = generateUniquePromoterCode(cleanName, existingCodes);
  const referralLink = `${SITE_BASE}/?promo=${code}`;
  const promoter: PromoterRecord = {
    id: crypto.randomUUID(),
    code,
    name: cleanName,
    phone: normalized,
    localPhone,
    commissionRate: PROMOTER_COMMISSION_RATE,
    referralLink,
    createdAt: new Date().toISOString(),
    totalReferrals: 0,
    totalSalesKes: 0,
    totalCommissionKes: 0,
    paidCommissionKes: 0,
  };

  store.promoters.unshift(promoter);
  await savePromotersStore(store);
  return { ok: true, promoter, isNew: true };
}

export async function addBulkPromoters(
  entries: Array<{ name?: string; phone: string }>
): Promise<{
  ok: boolean;
  added: PromoterRecord[];
  existing: PromoterRecord[];
  invalid: string[];
  skippedOverLimit: number;
  totalPromoters: number;
  maxPromoters: number;
}> {
  const store = await loadPromotersStore();
  const existingCodes = new Set(store.promoters.map((p) => p.code.toUpperCase()));
  const added: PromoterRecord[] = [];
  const existing: PromoterRecord[] = [];
  const invalid: string[] = [];
  let skippedOverLimit = 0;

  for (const raw of entries.slice(0, MAX_PROMOTERS)) {
    const normalized = normalizeKenyanPhone(raw.phone || '');
    if (!normalized) {
      if (raw.phone && raw.phone.trim()) invalid.push(raw.phone.trim());
      continue;
    }
    const found = store.promoters.find((p) => p.phone === normalized);
    if (found) {
      existing.push(found);
      continue;
    }
    if (store.promoters.length >= MAX_PROMOTERS) {
      skippedOverLimit += 1;
      continue;
    }
    const localPhone = toLocalKenyanFormat(normalized) || normalized;
    const cleanName =
      String(raw.name || '').trim().slice(0, 60) || `Promoter ${localPhone.slice(-4)}`;
    const code = generateUniquePromoterCode(cleanName, existingCodes);
    const promoter: PromoterRecord = {
      id: crypto.randomUUID(),
      code,
      name: cleanName,
      phone: normalized,
      localPhone,
      commissionRate: PROMOTER_COMMISSION_RATE,
      referralLink: `${SITE_BASE}/?promo=${code}`,
      createdAt: new Date().toISOString(),
      totalReferrals: 0,
      totalSalesKes: 0,
      totalCommissionKes: 0,
      paidCommissionKes: 0,
    };
    store.promoters.unshift(promoter);
    added.push(promoter);
  }

  if (added.length > 0) {
    await savePromotersStore(store);
  }

  return {
    ok: true,
    added,
    existing,
    invalid,
    skippedOverLimit,
    totalPromoters: store.promoters.length,
    maxPromoters: MAX_PROMOTERS,
  };
}

export async function recordPendingPromoterOrder(input: {
  checkoutRequestIds: string[];
  promoCode: string;
  buyerPhone: string;
  buyerName?: string;
  itemTitle: string;
  amountKes: number;
}): Promise<void> {
  const code = String(input.promoCode || '').trim().toUpperCase();
  if (!code || input.checkoutRequestIds.length === 0) return;

  const store = await loadPromotersStore();
  const promoter = store.promoters.find((p) => p.code.toUpperCase() === code);
  if (!promoter) return;

  const amountKes = Math.max(0, Math.round(Number(input.amountKes) || 0));
  const commissionKes = Math.round(amountKes * (promoter.commissionRate || PROMOTER_COMMISSION_RATE));

  const sale: PromoterSaleRecord = {
    id: crypto.randomUUID(),
    checkoutRequestIds: input.checkoutRequestIds.filter(Boolean),
    promoterCode: promoter.code,
    promoterName: promoter.name,
    promoterPhone: promoter.phone,
    promoterLocalPhone: promoter.localPhone,
    buyerPhone: toLocalKenyanFormat(input.buyerPhone) || input.buyerPhone,
    buyerName: (input.buyerName || '').trim() || 'Website Customer',
    itemTitle: input.itemTitle || 'CBCMaterials Purchase',
    amountKes,
    commissionKes,
    status: 'INITIATED',
    createdAt: new Date().toISOString(),
  };

  store.sales.unshift(sale);
  if (store.sales.length > 500) {
    store.sales = store.sales.slice(0, 500);
  }
  await savePromotersStore(store);
}

export async function confirmPromoterSaleByCheckoutIds(input: {
  candidateIds: string[];
  receipt: string;
  amountKes?: number;
  buyerPhone?: string;
  buyerName?: string;
}): Promise<PromoterSaleRecord | null> {
  const cleanIds = input.candidateIds.filter(Boolean);
  if (cleanIds.length === 0) return null;

  const store = await loadPromotersStore();
  const sale = store.sales.find(
    (s) =>
      s.status === 'INITIATED' &&
      s.checkoutRequestIds.some((cid) => cleanIds.includes(cid))
  );
  if (!sale) return null;

  const finalAmount = input.amountKes && input.amountKes > 0 ? Math.round(input.amountKes) : sale.amountKes;
  const promoter = store.promoters.find((p) => p.code === sale.promoterCode);
  const rate = promoter?.commissionRate || PROMOTER_COMMISSION_RATE;
  const finalCommission = Math.round(finalAmount * rate);

  sale.amountKes = finalAmount;
  sale.commissionKes = finalCommission;
  sale.mpesaReceipt = input.receipt;
  if (input.buyerPhone) sale.buyerPhone = toLocalKenyanFormat(input.buyerPhone) || input.buyerPhone;
  if (input.buyerName) sale.buyerName = input.buyerName;
  sale.status = 'PENDING_PAYOUT';
  sale.confirmedAt = new Date().toISOString();

  if (promoter) {
    promoter.totalReferrals += 1;
    promoter.totalSalesKes += finalAmount;
    promoter.totalCommissionKes += finalCommission;
  }

  await savePromotersStore(store);

  // Instantly notify website owner via WhatsApp so they know WHO referred the customer & exact 30% M-Pesa payout
  void sendWhatsAppAdminNotification(
    `🤝 *PROMOTER REFERRAL SALE CONFIRMED!*\n` +
      `• Referred By: ${sale.promoterName} (${sale.promoterLocalPhone} | Code: ${sale.promoterCode})\n` +
      `• Customer: ${sale.buyerName} (${sale.buyerPhone})\n` +
      `• Item: ${sale.itemTitle}\n` +
      `• Sale Amount: KSh ${finalAmount.toLocaleString()}\n` +
      `• Receipt: ${input.receipt}\n` +
      `💰 *SEND 30% M-PESA COMMISSION: KSh ${finalCommission.toLocaleString()} → ${sale.promoterLocalPhone}*`
  ).catch(() => {});

  return sale;
}

export async function markPromoterSalePaid(saleId: string): Promise<{ ok: boolean; error?: string }> {
  const store = await loadPromotersStore();
  const sale = store.sales.find((s) => s.id === saleId);
  if (!sale) return { ok: false, error: 'Referral sale not found.' };
  if (sale.status === 'PAID') return { ok: true };

  sale.status = 'PAID';
  sale.paidAt = new Date().toISOString();

  const promoter = store.promoters.find((p) => p.code === sale.promoterCode);
  if (promoter) {
    promoter.paidCommissionKes += sale.commissionKes;
  }
  await savePromotersStore(store);
  return { ok: true };
}

export async function deletePromoterById(promoterId: string): Promise<{ ok: boolean }> {
  const store = await loadPromotersStore();
  store.promoters = store.promoters.filter((p) => p.id !== promoterId);
  await savePromotersStore(store);
  return { ok: true };
}
