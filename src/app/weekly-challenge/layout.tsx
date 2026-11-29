import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'WEEKLY TEST CHALLENGE (Friday Night · KSh 50) | CBCMaterials Kenya',
  description:
    'Join the Weekly Friday Night CBC Test Challenge (Grades 6, 7, 8 & 9) on cbcmaterials.shop! Entry only KSh 50 — Number 1 wins a KSh 1,500 Shopping Voucher & Top Referrer wins KSh 1,000!',
  openGraph: {
    title: '🌙 WEEKLY TEST CHALLENGE (Friday Night) — Win KSh 1,500 Shopping Voucher!',
    description:
      'Every Friday at night for Grades 6, 7, 8 & 9. Entry fee KSh 50 via M-Pesa STK Push. Number 1 wins a KSh 1,500 Shopping Voucher & Top Referrer wins KSh 1,000!',
    url: 'https://www.cbcmaterials.shop/weekly-challenge',
    siteName: 'CBCMaterials Kenya',
    type: 'website',
  },
};

export default function WeeklyChallengeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
