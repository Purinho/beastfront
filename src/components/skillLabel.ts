import { CARD_CATALOG_BY_ID } from '@/data/cards';
import type { SkillDefinition } from '@/engine/types';
import { getCardName, getFactionName, getSkillName, translate, type SupportedLocale } from '@/i18n';

export function skillLabel(def: SkillDefinition, locale: SupportedLocale = 'de'): string {
  const parts: string[] = [];
  if (def.trigger === 'onPlay') parts.push(translate(locale, 'skill.onPlayPrefix'));
  if (def.trigger === 'onDeath') parts.push(translate(locale, 'skill.onDeathPrefix'));
  parts.push(getSkillName(def.id, locale));
  if (def.targetSkillId) parts.push(getSkillName(def.targetSkillId, locale));
  if (def.factionFilter) parts.push(getFactionName(def.factionFilter, locale));
  if (def.all) parts.push(translate(locale, 'skill.all'));
  if (def.value !== undefined) parts.push(String(def.value));
  if (def.cooldown !== undefined) parts.push('C' + String(def.cooldown));
  if (def.summonCardId) {
    const tokenDef = CARD_CATALOG_BY_ID[def.summonCardId];
    parts.push(getCardName(def.summonCardId, tokenDef?.name ?? def.summonCardId, locale));
  }
  return parts.join(' ');
}
