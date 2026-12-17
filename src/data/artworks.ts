/**
 * Registry of card IDs that currently have a generated artwork under
 * `public/artworks/cards/<id>.jpg`. Cards missing from this set automatically
 * render the faction gradient + SVG emblem fallback without triggering 404s.
 */
export const AVAILABLE_CARD_ARTWORKS: ReadonlySet<string> = new Set([
  'cmd_hh_skarr',
  'cmd_ib_brann',
  'cmd_ib_torin',
  'cmd_pm_sylva',
  'cmd_sc_oron',
  'cmd_sw_nyx',
  'cmd_sw_veyra',
  'cmd_vf_krax',
  'cmd_vf_malakor',
  'ib_01',
  'ib_02',
  'ib_03',
  'ib_04',
  'ib_05',
  'ib_06',
  'ib_07',
  'ib_08',
  'ib_09',
  'ib_10',
  'ib_11',
  'ib_12',
  'ib_13',
  'sw_01',
  'sw_02',
  'sw_03',
  'sw_04',
  'sw_05',
  'sw_06',
  'sw_07',
  'sw_08',
  'sw_09',
  'sw_11',
  'sw_12',
  'sw_13',
  'vf_01',
  'vf_02',
  'vf_03',
  'vf_04',
  'vf_05',
  'vf_07',
  'vf_08',
  'vf_10',
  'vf_12',
]);

export function getCardArtworkUrl(definitionId: string): string | null {
  if (!AVAILABLE_CARD_ARTWORKS.has(definitionId)) return null;
  const baseUrl =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  return `${baseUrl}artworks/cards/${definitionId}.jpg`;
}
