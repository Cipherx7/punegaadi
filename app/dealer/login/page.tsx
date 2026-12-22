import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  BarChart3,
  Check,
  MessageCircle,
  ScanLine,
  ShieldCheck,
} from 'lucide-react';
import { getDealerSession } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';
import { DealerLoginForm } from '@/components/dealer/DealerLoginForm';
import dealerShowroomHero from '@/src/assets/images/dealer_showroom_hero_1795868099254.jpg';

const DEALER_FEATURES = [
  {
    step: '01',
    icon: ScanLine,
    title: 'Instant RC auto-fill',
    description:
      'Enter a Maharashtra plate number to pre-fill make, model, fuel, year, and registration dates in seconds.',
  },
  {
    step: '02',
    icon: MessageCircle,
    title: 'One-tap WhatsApp cards',
    description:
      'Share individual cars or your full catalogue with clean cover-photo link previews ready for WhatsApp buyers.',
  },
  {
    step: '03',
    icon: BarChart3,
    title: 'Buyer interest insights',
    description:
      'See anonymous views, WhatsApp taps, and call taps per vehicle across 7, 30, or 90 days.',
  },
  {
    step: '04',
    icon: ShieldCheck,
    title: 'Verified Pune lot page',
    description:
      'Publish a fast public showroom page with your area, logo, map pin, and registered business credentials.',
  },
] as const;

const SIGN_IN_POINTS = [
  'Exclusively for verified Pune used car dealerships',
  'Passwordless access via 6-digit SMS OTP or email sign-in link',
  'New accounts finish dealership setup and start listing in one minute',
] as const;

export default async function DealerLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getDealerSession();
  if (session) {
    const existingDealer = await getDealerByUserId(session.userId);
    redirect(existingDealer ? '/dealer' : '/dealer/onboarding');
  }

  const params = await searchParams;
  const initialError =
    params.error === 'invalid_link'
      ? 'This sign-in link has expired or was already used. Request a new link.'
      : params.error === 'rate_limited'
        ? 'Too many sign-in attempts. Please wait a few minutes and try again.'
        : null;

  return (
    <div className="bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="max-w-6xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <Link
            href="/"
            className="text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 rounded-sm"
          >
            PuneGaadi
          </Link>

          <nav
            aria-label="Public links"
            className="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <Link
              href="/cars"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Cars
            </Link>
            <Link
              href="/dealers"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Pune dealers
            </Link>
          </nav>

          <Link
            href="/"
            className="min-h-[40px] px-3.5 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Buyer site
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-sm font-medium text-slate-600">
                PuneGaadi Dealer Portal
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-slate-950 leading-[1.12] [text-wrap:balance]">
                Sell your Pune inventory faster, with zero clutter.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Publish a car in under two minutes from its plate number, share
                high-converting WhatsApp previews, and track every buyer tap
                from one clean desk.
              </p>
            </div>

            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-[#0B1120]">
              <Image
                src={dealerShowroomHero}
                alt="Modern automotive dealership showroom interior"
                fill
                priority
                placeholder="blur"
                sizes="(min-width: 1024px) 58vw, 100vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/85 via-[#0B1120]/20 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-100">
                <span className="font-semibold text-white">
                  Built for Pune car dealerships
                </span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span>No passwords required</span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span>Instant public link</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex">
            <div className="w-full flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm">
              <DealerLoginForm initialError={initialError} />

              <div className="mt-8 pt-6 border-t border-slate-100 space-y-3">
                <p className="text-xs font-semibold text-slate-900">
                  Quick access for Pune dealers
                </p>
                <ul className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
                  {SIGN_IN_POINTS.map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 text-emerald-700 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        <section
          aria-labelledby="dealer-features-heading"
          className="mt-12 sm:mt-16 pt-10 border-t border-slate-200/80"
        >
          <div className="max-w-2xl">
            <h2
              id="dealer-features-heading"
              className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 [text-wrap:balance]"
            >
              Everything your lot needs to move cars cleanly
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
              Designed around how used cars actually sell in Pune—fast listing,
              WhatsApp-first sharing, and honest buyer numbers.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {DEALER_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.step}
                  className="pt-5 border-t border-slate-200/90 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-400">
                      {feature.step}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-950">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
