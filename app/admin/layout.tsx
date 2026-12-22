import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Admin Verification Console — PuneGaadi',
  description:
    'Review dealership verification credentials, documents, and audit history for PuneGaadi.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-slate-100/70 text-slate-950">
      {children}
    </div>
  );
}
