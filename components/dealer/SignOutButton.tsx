'use client';

import { useState } from 'react';
import { LogOut } from 'lucide-react';

export function SignOutButton() {
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch('/api/dealer/auth/logout', {
        method: 'POST',
        headers: {
          'X-Requested-With': 'fetch',
        },
      });
    } finally {
      window.location.assign('/dealer/login');
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={signingOut}
      className="min-h-[40px] px-3.5 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 text-xs sm:text-sm font-medium text-slate-100 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60"
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
    </button>
  );
}
