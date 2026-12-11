export type SupportedLocale = 'de' | 'en';

export interface LocaleInfo {
  code: SupportedLocale;
  nativeLabel: string;
  shortLabel: string;
}

export const SUPPORTED_LOCALES: readonly LocaleInfo[] = [
  { code: 'de', nativeLabel: 'Deutsch', shortLabel: 'DE' },
  { code: 'en', nativeLabel: 'English', shortLabel: 'EN' },
];
