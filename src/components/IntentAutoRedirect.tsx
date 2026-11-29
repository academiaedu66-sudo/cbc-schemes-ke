'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function IntentAutoRedirect({
  targetHref,
  delayMs = 800,
}: {
  targetHref: string;
  delayMs?: number;
}) {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace(targetHref);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [router, targetHref, delayMs]);

  return null;
}
