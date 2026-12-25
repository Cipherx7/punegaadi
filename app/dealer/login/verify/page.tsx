import { redirect } from 'next/navigation';
import { VerifyDealerEmail } from '@/lib/clerk-login';

export default function VerifyEmailPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) {
    redirect('/dealer/login?error=invalid_link');
  }
  return <VerifyDealerEmail />;
}
