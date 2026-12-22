import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/admin-session';
import { getAdminDealersQueue } from '@/lib/admin-queries';
import { AdminVerificationConsole } from '@/components/admin/AdminVerificationConsole';

export const dynamic = 'force-dynamic';

export default async function AdminConsolePage() {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
  }

  const queue = await getAdminDealersQueue();

  return (
    <AdminVerificationConsole
      admin={{
        channel: session.channel,
        identifier: session.identifier,
      }}
      initialCounts={queue.counts}
      initialDealers={queue.dealers}
    />
  );
}
