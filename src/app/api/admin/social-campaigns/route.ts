import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { verifyAdminPasswordString } from '@/lib/admin-auth';
import { supabaseAdmin } from '@/lib/supabase';

const BUCKET = 'cbc-materials';
const GROUPS_KEY = '_system/admin-social-groups.json';

export interface SavedSocialGroup {
  id: string;
  name: string;
  url: string;
  category: 'contest' | 'teachers_cbc' | 'side_hustles' | 'promoters';
  policyNote: string;
  lastPostedAt?: string;
  postsCount: number;
  createdAt: string;
}

function isAdmin(req: Request): boolean {
  const pwd = (req.headers.get('x-admin-password') || '').trim();
  return Boolean(pwd && verifyAdminPasswordString(pwd));
}

async function loadGroups(): Promise<SavedSocialGroup[]> {
  try {
    const { data, error } = await supabaseAdmin.storage.from(BUCKET).download(GROUPS_KEY);
    if (error || !data) return [];
    const parsed = JSON.parse(await data.text());
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveGroups(groups: SavedSocialGroup[]): Promise<void> {
  await supabaseAdmin.storage
    .from(BUCKET)
    .upload(GROUPS_KEY, Buffer.from(JSON.stringify(groups, null, 2)), {
      contentType: 'application/json',
      upsert: true,
    });
}

export async function GET(req: Request) {
  if (!isAdmin(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const groups = await loadGroups();
  return NextResponse.json({ ok: true, groups });
}

export async function POST(req: Request) {
  if (!isAdmin(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const action = String(body?.action || 'add_group');
    const groups = await loadGroups();

    if (action === 'add_group') {
      const name = String(body?.name || '').trim().slice(0, 120);
      const url = String(body?.url || '').trim();
      const category = (['contest', 'teachers_cbc', 'side_hustles', 'promoters'].includes(
        String(body?.category || '')
      )
        ? String(body?.category)
        : 'contest') as SavedSocialGroup['category'];
      const policyNote = String(body?.policyNote || '').trim().slice(0, 180);

      if (!name || !url) {
        return NextResponse.json({ error: 'Group name and URL are required.' }, { status: 400 });
      }
      const group: SavedSocialGroup = {
        id: crypto.randomUUID(),
        name,
        url,
        category,
        policyNote: policyNote || 'Follow group rules; put link in first comment if links are restricted.',
        postsCount: 0,
        createdAt: new Date().toISOString(),
      };
      groups.unshift(group);
      await saveGroups(groups);
      return NextResponse.json({ ok: true, group, groups });
    }

    if (action === 'mark_posted') {
      const id = String(body?.id || '');
      const target = groups.find((g) => g.id === id);
      if (target) {
        target.lastPostedAt = new Date().toISOString();
        target.postsCount = (target.postsCount || 0) + 1;
        await saveGroups(groups);
      }
      return NextResponse.json({ ok: true, groups });
    }

    if (action === 'delete_group') {
      const id = String(body?.id || '');
      const next = groups.filter((g) => g.id !== id);
      await saveGroups(next);
      return NextResponse.json({ ok: true, groups: next });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update social groups' },
      { status: 500 }
    );
  }
}
