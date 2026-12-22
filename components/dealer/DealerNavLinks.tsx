'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { href: '/dealer', label: 'Inventory' },
  { href: '/dealer/insights', label: 'Insights' },
  { href: '/dealer/profile', label: 'Profile' },
] as const;

export function DealerNavLinks() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Dealer navigation"
      className="flex items-center gap-5 sm:gap-7 overflow-x-auto"
    >
      {NAV_ITEMS.map((item) => {
        const active =
          item.href === '/dealer'
            ? pathname === '/dealer' || pathname.startsWith('/dealer/cars')
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`relative min-h-[44px] inline-flex items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              active
                ? 'text-white after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#E0533C]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
