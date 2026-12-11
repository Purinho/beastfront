/**
 * Registry of card IDs that currently have a generated artwork under
 * `public/artworks/cards/<id>.jpg`. Cards missing from this set automatically
 * render the faction gradient + SVG emblem fallback without triggering 404s.
 */
export const AVAILABLE_CARD_ARTWORKS: ReadonlySet<string> = new Set([
  'cmd_sw_nyx',
  'cmd_sw_veyra',
  'sw_01',
  'sw_02',
  'sw_03',
  'sw_05',
  'sw_06',
  'sw_07',
  'sw_08',
]);

export function getCardArtworkUrl(definitionId: string): string | null {
  if (!AVAILABLE_CARD_ARTWORKS.has(definitionId)) return null;
  return `/artworks/cards/${definitionId}.jpg`;
}
