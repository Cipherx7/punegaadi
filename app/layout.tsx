import { ClerkProvider } from '@clerk/nextjs';
import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { GoogleMapsQuotaBanner } from '@/components/GoogleMapsQuotaBanner';
import { ThemeProvider } from '@/components/ThemeProvider';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'PuneGaadi — Used Cars in Pune',
  description: 'Used cars from verified dealers across Pune.',
  openGraph: {
    title: 'PuneGaadi — Used Cars in Pune',
    description: 'Used cars from verified dealers across Pune.',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PuneGaadi — Used Cars in Pune',
    description: 'Used cars from verified dealers across Pune.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FAFAF9',
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('pg_theme');if(t==='night'||t==='dark'){document.documentElement.classList.add('dark');document.documentElement.dataset.theme='night';}else{document.documentElement.classList.remove('dark');document.documentElement.dataset.theme='day';}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const content = (
    <ThemeProvider>
      <GoogleMapsQuotaBanner />
      {children}
    </ThemeProvider>
  );
  return (
    <html lang="en" data-scroll-behavior="smooth" className={plusJakartaSans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-dvh bg-[#FAFAF9] text-zinc-950 dark:bg-[#09090B] dark:text-zinc-50 antialiased transition-colors duration-200"
      >
        {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
          ? <ClerkProvider>{content}</ClerkProvider>
          : content}
      </body>
    </html>
  );
}
