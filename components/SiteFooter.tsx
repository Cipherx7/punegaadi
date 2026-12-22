import Link from 'next/link';
import {
  ArrowRight,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Play,
  Store,
} from 'lucide-react';

const PLAY_STORE_URL = 'https://play.google.com/store/apps';
const SUPPORT_PHONE = '+912067001234';
const SUPPORT_PHONE_DISPLAY = '+91 20 6700 1234';
const SUPPORT_WHATSAPP_URL =
  'https://wa.me/919822000000?text=Hi%20PuneGaadi%2C%20I%20would%20like%20to%20connect.';
const SUPPORT_EMAIL = 'hello@punegaadi.in';

export function SiteFooter({ compactBottomPadding = false }: { compactBottomPadding?: boolean }) {
  return (
    <footer
      data-testid="site-footer"
      className={`border-t border-zinc-200 bg-white text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 ${
        compactBottomPadding ? 'pb-20 sm:pb-8' : ''
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          <div className="space-y-3">
            <Link
              href="/"
              className="inline-block text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400 rounded-sm"
            >
              PuneGaadi
            </Link>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xs">
              Check live used car availability across Pune dealers before you
              visit.
            </p>
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              <Link
                href="/"
                className="hover:text-zinc-950 dark:hover:text-zinc-50 underline-offset-4 hover:underline whitespace-nowrap"
              >
                Home
              </Link>
              <Link
                href="/cars"
                className="hover:text-zinc-950 dark:hover:text-zinc-50 underline-offset-4 hover:underline whitespace-nowrap"
              >
                Cars
              </Link>
              <Link
                href="/dealers"
                className="hover:text-zinc-950 dark:hover:text-zinc-50 underline-offset-4 hover:underline whitespace-nowrap"
              >
                Pune dealers
              </Link>
            </nav>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
              For dealers
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              List cars from their registration number, share WhatsApp cards,
              and manage your Pune showroom inventory.
            </p>
            <div className="pt-1">
              <Link
                href="/dealer"
                data-testid="footer-dealer-cta"
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-slate-950 dark:bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-slate-800 dark:hover:bg-zinc-200 active:scale-[0.99] transition whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 dark:focus-visible:outline-zinc-100"
              >
                <Store className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>For dealers</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
              Connect with us
            </h2>
            <ul className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
              <li>
                <a
                  href={SUPPORT_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] inline-flex items-center gap-2.5 text-zinc-800 dark:text-zinc-200 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
                >
                  <MessageCircle
                    className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span>WhatsApp support</span>
                </a>
              </li>
              <li>
                <a
                  href={`tel:${SUPPORT_PHONE}`}
                  className="min-h-[40px] inline-flex items-center gap-2.5 text-zinc-800 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors tabular-nums"
                >
                  <Phone
                    className="h-4 w-4 text-zinc-600 dark:text-zinc-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{SUPPORT_PHONE_DISPLAY}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="min-h-[40px] inline-flex items-center gap-2.5 text-zinc-800 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
                >
                  <Mail
                    className="h-4 w-4 text-zinc-600 dark:text-zinc-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{SUPPORT_EMAIL}</span>
                </a>
              </li>
              <li className="inline-flex items-center gap-2.5 text-zinc-600 dark:text-zinc-400 pt-0.5">
                <MapPin
                  className="h-4 w-4 text-zinc-500 dark:text-zinc-400 shrink-0"
                  aria-hidden="true"
                />
                <span>Pune, Maharashtra</span>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
              Download on Play Store
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Get the PuneGaadi Android app to check live dealer inventory on
              the go.
            </p>
            <div className="pt-1">
              <a
                href={PLAY_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="playstore-download-link"
                aria-label="Download PuneGaadi on Google Play Store"
                className="min-h-[52px] inline-flex items-center gap-3 rounded-xl bg-zinc-950 dark:bg-zinc-900 dark:border dark:border-zinc-700 px-4 py-2.5 text-white hover:bg-zinc-800 active:scale-[0.99] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400"
              >
                <span className="h-8 w-8 rounded-lg bg-white/10 inline-flex items-center justify-center shrink-0">
                  <Play
                    className="h-4 w-4 fill-emerald-400 text-emerald-400 translate-x-[1px]"
                    aria-hidden="true"
                  />
                </span>
                <span className="flex flex-col text-left leading-tight">
                  <span className="text-[11px] font-medium text-zinc-300 tracking-wide">
                    GET IT ON
                  </span>
                  <span className="text-base font-bold text-white whitespace-nowrap">
                    Google Play
                  </span>
                </span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-zinc-200 dark:border-zinc-800 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p>© 2026 PuneGaadi · Used cars across Pune</p>
            <p>No account required to browse · English</p>
          </div>
          <p data-testid="analytics-privacy-notice" className="text-zinc-500 dark:text-zinc-400">
            We record anonymous visit and button-tap counts to help Pune dealers
            understand car interest. No names, phone numbers, or IP addresses
            are stored.
          </p>
          <p data-testid="catalogue-attribution" className="text-zinc-500 dark:text-zinc-400">
            <a
              href="https://variantwise.com/data"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-800 dark:hover:text-zinc-200 underline-offset-4 hover:underline"
            >
              Data: VariantWise (variantwise.com), CC BY 4.0
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
