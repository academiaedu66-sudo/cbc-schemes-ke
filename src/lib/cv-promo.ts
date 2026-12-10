export const CV_FREE_PROMO_UNTIL_ISO = '2026-12-11T15:30:00.000Z';
export const CV_FREE_PROMO_UNTIL_MS = Date.parse(CV_FREE_PROMO_UNTIL_ISO);

/** Returns true while the 24-hour free CV & Resume promo window is active. */
export function isCvFreePromoActive(nowMs: number = Date.now()): boolean {
  return nowMs < CV_FREE_PROMO_UNTIL_MS;
}

/** Returns a concise countdown string like "23h 59m left", or "" once expired. */
export function formatCvPromoRemaining(nowMs: number = Date.now()): string {
  const diff = CV_FREE_PROMO_UNTIL_MS - nowMs;
  if (diff <= 0) return '';
  const totalMinutes = Math.floor(diff / 60_000);
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hrs}h ${mins}m left`;
}
