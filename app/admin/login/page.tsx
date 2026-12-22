import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/admin-session';
import { isAdminAuthConfigured } from '@/lib/admin-verification';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getAdminSession();
  if (session) {
    redirect('/admin');
  }

  const params = await searchParams;
  const initialError =
    params.error === 'invalid_link'
      ? 'This sign-in link has expired or was already used. Request a new link.'
      : params.error === 'not_allowlisted'
        ? 'Your email is not on the PuneGaadi admin allowlist.'
        : params.error === 'rate_limited'
          ? 'Too many verification attempts. Please wait a few minutes and try again.'
          : null;

  const authConfigured = isAdminAuthConfigured();

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="max-w-5xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/"
              className="text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap"
            >
              PuneGaadi
            </Link>
            <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
              Admin
            </span>
          </div>

          <Link
            href="/"
            className="min-h-[40px] px-3.5 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Public site
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm">
          <AdminLoginForm
            authConfigured={authConfigured}
            initialError={initialError}
          />
        </div>
      </main>
    </div>
  );
}
