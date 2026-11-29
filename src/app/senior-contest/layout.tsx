import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'NATIONAL CONTEST – SENIOR SCHOOL (Grades 10–12) | CBCMaterials Kenya',
  description:
    'Register for the Senior School National Contest (Grades 10–12) on cbcmaterials.shop! Win a Brand New Laptop, KSh 20,000 School Fee & School Uniform.',
  openGraph: {
    title: '🏆 SENIOR SCHOOL NATIONAL CONTEST (Grades 10–12) | cbcmaterials.shop',
    description:
      'Grades 10–12 Senior School National Contest across all pathways & subjects (KSh 500 per test, 2 hours, 100 marks). Register now!',
    url: 'https://www.cbcmaterials.shop/senior-contest',
    siteName: 'CBCMaterials Kenya',
    type: 'website',
  },
};

export default function SeniorContestLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
