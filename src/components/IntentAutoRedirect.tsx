'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const CRAWLER_UA_RE = /bot|crawler|spider|slurp|googlebot|bingbot|yandex|duckduckbot/i;

export default function IntentAutoRedirect({
  targetHref,
  delayMs = 1200,
}: {
  targetHref: string;
  delayMs?: number;
}) {
  const router = useRouter();

  useEffect(() => {
    // Let search engine crawlers index the full rich SEO & FAQ content cleanly
    if (typeof navigator !== 'undefined') {
      if (navigator.webdriver || CRAWLER_UA_RE.test(navigator.userAgent || '')) {
        return;
      }
    }
    const timer = setTimeout(() => {
      router.replace(targetHref);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [router, targetHref, delayMs]);

  return null;
}
