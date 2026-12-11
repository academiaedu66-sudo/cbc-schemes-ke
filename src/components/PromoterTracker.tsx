'use client';

import { useEffect } from 'react';

export default function PromoterTracker() {
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const promo = (params.get('promo') || params.get('promoter') || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '');
      if (promo && promo.length >= 4) {
        window.localStorage.setItem('cbc_promo_code', promo);
        document.cookie = `cbc_promo_code=${encodeURIComponent(promo)}; path=/; max-age=2592000; SameSite=Lax`;
      }
    } catch {
      // ignore storage/cookie errors
    }
  }, []);

  return null;
}
