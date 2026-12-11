import { NextResponse } from 'next/server';
import { verifyAdminPasswordString } from '@/lib/admin-auth';
import { supabaseAdmin } from '@/lib/supabase';
import { normalizeKenyanPhone } from '@/lib/mpesa';
import {
  MAX_PROMOTERS,
  addBulkPromoters,
  addOrGetPromoter,
  buildPromoterWaUrl,
  deletePromoterById,
  loadPromotersStore,
  markPromoterSalePaid,
  tryAutoSendPromoterWhatsApp,
} from '@/lib/promoters';

function isAdmin(req: Request): boolean {
  const pwd = (req.headers.get('x-admin-password') || '').trim();
  return Boolean(pwd && verifyAdminPasswordString(pwd));
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = (searchParams.get('code') || '').trim().toUpperCase();
  const phone = (searchParams.get('phone') || '').trim();
  const source = (searchParams.get('source') || '').trim().toLowerCase();

  if (isAdmin(req)) {
    const store = await loadPromotersStore();

    if (source === 'contacts') {
      const existingPhones = new Set(store.promoters.map((p) => p.phone));
      let contacts: Array<{
        id: string;
        name: string;
        phoneIntl: string;
        phoneLocal: string;
        label?: string;
        alreadyPromoter: boolean;
      }> = [];
      try {
        const { data, error } = await supabaseAdmin.storage
          .from('cbc-materials')
          .download('_system/admin-bulk-contacts.json');
        if (!error && data) {
          const parsed = JSON.parse(await data.text());
          if (Array.isArray(parsed)) {
            contacts = parsed
              .filter((c) => c && c.enabled !== false && c.phoneIntl)
              .map((c) => ({
                id: String(c.id || c.phoneIntl),
                name: String(c.name || 'Contact').trim(),
                phoneIntl: String(c.phoneIntl),
                phoneLocal: String(c.phoneLocal || c.phoneIntl),
                label: String(c.label || ''),
                alreadyPromoter: existingPhones.has(String(c.phoneIntl)),
              }));
          }
        }
      } catch {
        contacts = [];
      }
      return NextResponse.json({
        ok: true,
        contacts,
        totalContacts: contacts.length,
        promoterCount: store.promoters.length,
        maxPromoters: MAX_PROMOTERS,
      });
    }
    const confirmedSales = store.sales.filter((s) => s.status === 'PENDING_PAYOUT' || s.status === 'PAID');
    const totalPendingCommissionKes = store.sales
      .filter((s) => s.status === 'PENDING_PAYOUT')
      .reduce((acc, s) => acc + s.commissionKes, 0);
    const totalPaidCommissionKes = store.sales
      .filter((s) => s.status === 'PAID')
      .reduce((acc, s) => acc + s.commissionKes, 0);

    return NextResponse.json({
      ok: true,
      promoters: store.promoters,
      sales: store.sales,
      summary: {
        promoterCount: store.promoters.length,
        maxPromoters: MAX_PROMOTERS,
        confirmedReferralSales: confirmedSales.length,
        totalPendingCommissionKes,
        totalPaidCommissionKes,
      },
    });
  }

  // Public promoter lookup by code or own phone number (for promoter earnings check)
  if (code || phone) {
    const store = await loadPromotersStore();
    const normPhone = phone ? normalizeKenyanPhone(phone) : '';
    const promoter = store.promoters.find(
      (p) => (code && p.code.toUpperCase() === code) || (normPhone && p.phone === normPhone)
    );
    if (!promoter) {
      return NextResponse.json({ ok: false, error: 'Promoter not found.' }, { status: 404 });
    }
    const mySales = store.sales
      .filter((s) => s.promoterCode === promoter.code && (s.status === 'PENDING_PAYOUT' || s.status === 'PAID'))
      .map((s) => ({
        id: s.id,
        itemTitle: s.itemTitle,
        amountKes: s.amountKes,
        commissionKes: s.commissionKes,
        status: s.status,
        confirmedAt: s.confirmedAt || s.createdAt,
      }));
    return NextResponse.json({
      ok: true,
      promoter: {
        code: promoter.code,
        name: promoter.name,
        localPhone: promoter.localPhone,
        commissionRate: promoter.commissionRate,
        referralLink: promoter.referralLink,
        totalReferrals: promoter.totalReferrals,
        totalSalesKes: promoter.totalSalesKes,
        totalCommissionKes: promoter.totalCommissionKes,
        paidCommissionKes: promoter.paidCommissionKes,
      },
      sales: mySales,
    });
  }

  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = String(body?.action || 'add_promoter');

    if (action === 'add_promoter') {
      if (!isAdmin(req)) {
        return NextResponse.json({ ok: false, error: 'Admin password required.' }, { status: 401 });
      }
      const result = await addOrGetPromoter({
        name: String(body?.name || ''),
        phone: String(body?.phone || ''),
      });
      if (!result.ok || !result.promoter) {
        return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
      }
      const delivery = await tryAutoSendPromoterWhatsApp(result.promoter);
      return NextResponse.json({
        ...result,
        waLink: delivery.waLink,
        sentViaApi: delivery.sentViaApi,
        maxPromoters: MAX_PROMOTERS,
      });
    }

    if (action === 'add_bulk_promoters') {
      if (!isAdmin(req)) {
        return NextResponse.json({ ok: false, error: 'Admin password required.' }, { status: 401 });
      }
      const rawEntries = Array.isArray(body?.entries) ? body.entries : [];
      if (rawEntries.length === 0) {
        return NextResponse.json(
          { ok: false, error: 'Paste at least one promoter phone number.' },
          { status: 400 }
        );
      }
      const entries = rawEntries
        .slice(0, MAX_PROMOTERS)
        .map((e: { name?: unknown; phone?: unknown }) => ({
          name: String(e?.name || '').trim(),
          phone: String(e?.phone || '').trim(),
        }));
      const result = await addBulkPromoters(entries);
      const waLinks: Record<string, string> = {};
      for (const p of [...result.added, ...result.existing]) {
        waLinks[p.id] = buildPromoterWaUrl(p);
      }
      // Best-effort parallel API send for newly added promoters if Meta WhatsApp API is configured
      let apiSentCount = 0;
      if (result.added.length > 0 && (process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_WHATSAPP_TOKEN)) {
        const deliveries = await Promise.all(
          result.added.slice(0, 25).map((p) => tryAutoSendPromoterWhatsApp(p))
        );
        apiSentCount = deliveries.filter((d) => d.sentViaApi).length;
      }
      return NextResponse.json({ ...result, waLinks, apiSentCount });
    }

    if (action === 'mark_paid') {
      if (!isAdmin(req)) {
        return NextResponse.json({ ok: false, error: 'Admin password required.' }, { status: 401 });
      }
      const res = await markPromoterSalePaid(String(body?.saleId || ''));
      if (!res.ok) return NextResponse.json(res, { status: 404 });
      return NextResponse.json(res);
    }

    if (action === 'delete_promoter') {
      if (!isAdmin(req)) {
        return NextResponse.json({ ok: false, error: 'Admin password required.' }, { status: 401 });
      }
      const res = await deletePromoterById(String(body?.promoterId || ''));
      return NextResponse.json(res);
    }

    return NextResponse.json({ ok: false, error: 'Unknown action.' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to process promoter request.' },
      { status: 500 }
    );
  }
}
