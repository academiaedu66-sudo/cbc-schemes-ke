import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'NATIONAL CONTEST – PRIMARY SCHOOL (Grades 1–6) | CBCMaterials Kenya',
  description:
    'Register for the Primary School National Contest (Grades 1–6) on cbcmaterials.shop! Win a Brand New Laptop, KSh 20,000 School Fee & School Uniform.',
  openGraph: {
    title: '🏆 PRIMARY SCHOOL NATIONAL CONTEST (Grades 1–6) | cbcmaterials.shop',
    description:
      'Grades 1–6 National Contest across all Primary subjects (KSh 500 per test, 2 hours, 100 marks). Register now!',
    url: 'https://www.cbcmaterials.shop/primary-contest',
    siteName: 'CBCMaterials Kenya',
    type: 'website',
  },
};

export default function PrimaryContestLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
