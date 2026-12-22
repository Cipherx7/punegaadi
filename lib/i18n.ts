export type Locale = 'en' | 'hi' | 'mr';

export const DEFAULT_LOCALE: Locale = 'en';
export const SUPPORTED_LOCALES: readonly Locale[] = ['en', 'hi', 'mr'] as const;

export interface Dictionary {
  brandName: string;
  city: string;
  buyer: {
    siteTitle: string;
    siteDescription: string;
    homeHeading: string;
    homeSubtitle: string;
    emptyTitle: string;
    emptyDescription: string;
    footerNote: string;
  };
  dealer: {
    workspaceLabel: string;
    navInventory: string;
    homeHeading: string;
    homeSubtitle: string;
    stageNotice: string;
  };
}

const en: Dictionary = {
  brandName: 'PuneGaadi',
  city: 'Pune',
  buyer: {
    siteTitle: 'PuneGaadi — Used Cars in Pune',
    siteDescription:
      'Browse verified used cars from dealerships across Pune. No account required.',
    homeHeading: 'Used cars in Pune',
    homeSubtitle:
      'Direct listings from verified dealerships across Pune. Browse freely without signing in.',
    emptyTitle: 'No cars listed yet',
    emptyDescription:
      'Verified cars will appear here as soon as dealers publish their inventory.',
    footerNote: 'PuneGaadi · Pune, Maharashtra',
  },
  dealer: {
    workspaceLabel: 'Dealer',
    navInventory: 'Inventory',
    homeHeading: 'Dealer workspace',
    homeSubtitle:
      'Manage your Pune car inventory, pricing, and photos from one place.',
    stageNotice:
      'Sign-in and inventory tools are scheduled for the next build stage.',
  },
};

// Ready for Hindi (hi) and Marathi (mr) translations in a later stage.
const dictionaries: Record<Locale, Dictionary> = {
  en,
  hi: en,
  mr: en,
};

export function getDictionary(locale: Locale = DEFAULT_LOCALE): Dictionary {
  return dictionaries[locale] ?? dictionaries.en;
}
