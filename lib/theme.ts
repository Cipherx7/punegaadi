export type PuneTheme = 'day' | 'night';

export const THEME_STORAGE_KEY = 'pg_theme';

export const PUNE_THEME_META: Record<
  PuneTheme,
  {
    name: string;
    themeColor: string;
    switchLabel: string;
    switchAriaLabel: string;
  }
> = {
  day: {
    name: 'Pune Day',
    themeColor: '#FAFAF9',
    switchLabel: 'Pune Night',
    switchAriaLabel: 'Switch to Pune Night dark mode',
  },
  night: {
    name: 'Pune Night',
    themeColor: '#09090B',
    switchLabel: 'Pune Day',
    switchAriaLabel: 'Switch to Pune Day light mode',
  },
};

export function parsePuneTheme(value: string | null | undefined): PuneTheme {
  return value === 'night' || value === 'dark' ? 'night' : 'day';
}

export function getNextPuneTheme(current: PuneTheme): PuneTheme {
  return current === 'night' ? 'day' : 'night';
}
