import type { MetadataRoute } from 'next';
import { cacheLife } from 'next/cache';
import {
  getAllGradeSeoInfos,
  getCachedAllSitemapResources,
  SITE_URL,
} from '@/lib/seo-catalog';
import { SEO_TOPIC_PILLARS } from '@/lib/seo-topics';
import { WEBSITE_BUTTONS_FOR_DAILY_STATUS } from '@/lib/whatsapp-status-autoposter';

async function buildCachedSitemap(): Promise<MetadataRoute.Sitemap> {
  'use cache';
  cacheLife('hours');

  const todayIso = `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`;
  const gradeHubs = getAllGradeSeoInfos();
  const materials = await getCachedAllSitemapResources();
  const nowIso = todayIso;

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: nowIso,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/contest`,
      lastModified: nowIso,
      changeFrequency: 'hourly',
      priority: 0.99,
    },
    {
      url: `${SITE_URL}/weekly-challenge`,
      lastModified: nowIso,
      changeFrequency: 'hourly',
      priority: 0.99,
    },
    {
      url: `${SITE_URL}/primary-contest`,
      lastModified: nowIso,
      changeFrequency: 'hourly',
      priority: 0.99,
    },
    {
      url: `${SITE_URL}/senior-contest`,
      lastModified: nowIso,
      changeFrequency: 'hourly',
      priority: 0.99,
    },
    {
      url: `${SITE_URL}/contest/leaderboard`,
      lastModified: nowIso,
      changeFrequency: 'hourly',
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/tutors-kenya`,
      lastModified: nowIso,
      changeFrequency: 'daily',
      priority: 0.96,
    },
    {
      url: `${SITE_URL}/teaching-gigs-kenya`,
      lastModified: nowIso,
      changeFrequency: 'daily',
      priority: 0.96,
    },
    {
      url: `${SITE_URL}/cv-generator-kenya`,
      lastModified: nowIso,
      changeFrequency: 'daily',
      priority: 0.96,
    },
    {
      url: `${SITE_URL}/flashcards`,
      lastModified: nowIso,
      changeFrequency: 'daily',
      priority: 0.98,
    },
    {
      url: `${SITE_URL}/ai-career-tools`,
      lastModified: nowIso,
      changeFrequency: 'daily',
      priority: 0.98,
    },
    {
      url: `${SITE_URL}/ai-career-tools/usa-resume-builder`,
      lastModified: nowIso,
      changeFrequency: 'daily',
      priority: 0.98,
    },
    {
      url: `${SITE_URL}/ai-career-tools/uk-cv-builder`,
      lastModified: nowIso,
      changeFrequency: 'daily',
      priority: 0.98,
    },
    {
      url: `${SITE_URL}/ai-career-tools/canada-resume-builder`,
      lastModified: nowIso,
      changeFrequency: 'daily',
      priority: 0.98,
    },
    {
      url: `${SITE_URL}/ai-career-tools/interview-questions`,
      lastModified: nowIso,
      changeFrequency: 'daily',
      priority: 0.98,
    },
    {
      url: `${SITE_URL}/advertise`,
      lastModified: nowIso,
      changeFrequency: 'weekly',
      priority: 0.96,
    },
    ...['nairobi', 'kiambu', 'mombasa', 'kisumu', 'nakuru', 'eldoret', 'machakos', 'nyeri', 'kakamega', 'thika'].map((c) => ({
      url: `${SITE_URL}/tutors-kenya/${c}`,
      lastModified: nowIso,
      changeFrequency: 'daily' as const,
      priority: 0.94,
    })),
    {
      url: `${SITE_URL}/marketplace`,
      lastModified: nowIso,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/videos`,
      lastModified: nowIso,
      changeFrequency: 'daily',
      priority: 0.97,
    },
    ...SEO_TOPIC_PILLARS.map((tp) => ({
      url: `${SITE_URL}/topics/${tp.slug}`,
      lastModified: nowIso,
      changeFrequency: 'daily' as const,
      priority: 0.98,
    })),
    ...WEBSITE_BUTTONS_FOR_DAILY_STATUS.map((btn) => ({
      url: `${SITE_URL}/videos/${btn.buttonId}`,
      lastModified: nowIso,
      changeFrequency: 'daily' as const,
      priority: 0.94,
    })),
    ...WEBSITE_BUTTONS_FOR_DAILY_STATUS.map((btn) => ({
      url: `${SITE_URL}/status-ad/${btn.buttonId}`,
      lastModified: nowIso,
      changeFrequency: 'daily' as const,
      priority: 0.9,
    })),
    ...gradeHubs.map((g) => ({
      url: `${SITE_URL}/grades/${g.slug}`,
      lastModified: nowIso,
      changeFrequency: 'daily' as const,
      priority: 0.95,
    })),
    {
      url: `${SITE_URL}/privacy-policy`,
      lastModified: '2026-01-15T00:00:00.000Z',
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: '2026-01-15T00:00:00.000Z',
      changeFrequency: 'monthly',
      priority: 0.4,
    },
  ];

  const materialEntries: MetadataRoute.Sitemap = materials.map((m) => ({
    url: `${SITE_URL}/materials/${m.id}`,
    lastModified: m.created_at || nowIso,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  return [...staticEntries, ...materialEntries];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildCachedSitemap();
}
