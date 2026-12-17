import { AnimatePresence, motion } from 'framer-motion';
import type { BattleEvent, SkillId } from '@/engine/types';
import { getSkillIcon } from './skillIcons';

export type CardTargetFxKind =
  | 'slash'
  | 'block'
  | 'partial_block'
  | 'skill_hit'
  | 'heal'
  | 'shield'
  | 'buff'
  | 'debuff'
  | 'poison'
  | 'negate'
  | 'reflect'
  | 'target_reticle'
  | 'wall_intercept';

export interface CardTargetFx {
  key: string;
  kind: CardTargetFxKind;
  color: string;
  icon?: string | undefined;
}

const HEAL_SKILLS = new Set<SkillId>(['Heal', 'Mend', 'Harmony', 'Feast']);
const SHIELD_SKILLS = new Set<SkillId>([
  'Ward',
  'Barrier',
  'Armor',
  'Fortify',
  'Absorb',
  'Reflect',
  'Wall',
  'Evade',
]);
const POISON_SKILLS = new Set<SkillId>(['Poison', 'Venom', 'Acid']);
const BUFF_SKILLS = new Set<SkillId>([
  'Inspire',
  'Empower',
  'Berserk',
  'Frenzy',
  'Unleash',
  'Pack',
  'Defiance',
  'Vengeance',
  'Summon',
]);
const DEBUFF_SKILLS = new Set<SkillId>([
  'Enfeeble',
  'Weaken',
  'Snare',
  'Silence',
  'Wither',
  'Sap',
  'Cripple',
  'Curse',
]);

function classifySkillFx(skillId: SkillId): { kind: CardTargetFxKind; color: string } {
  if (HEAL_SKILLS.has(skillId)) return { kind: 'heal', color: '#4ADE80' };
  if (SHIELD_SKILLS.has(skillId)) return { kind: 'shield', color: '#38BDF8' };
  if (POISON_SKILLS.has(skillId)) return { kind: 'poison', color: '#A3E635' };
  if (BUFF_SKILLS.has(skillId)) return { kind: 'buff', color: '#FBBF24' };
  if (DEBUFF_SKILLS.has(skillId)) return { kind: 'debuff', color: '#C084FC' };
  return { kind: 'skill_hit', color: '#FB923C' };
}

export function getCardTargetFx(
  event: BattleEvent | null,
  instanceId: string
): CardTargetFx | null {
  if (!event) return null;

  switch (event.type) {
    case 'ATTACK_DECLARED': {
      if (event.actualTargetId !== instanceId) return null;
      return event.redirectedByWall
        ? {
            key: `wall_${event.seq}_${instanceId}`,
            kind: 'wall_intercept',
            color: '#38BDF8',
            icon: '🛡',
          }
        : {
            key: `reticle_${event.seq}_${instanceId}`,
            kind: 'target_reticle',
            color: '#FCA5A5',
            icon: '⚔',
          };
    }

    case 'DAMAGE_DEALT': {
      if (event.targetId !== instanceId) return null;
      const blocked = event.blockedByArmor + event.blockedByWard + event.blockedByAbsorb;
      if (event.finalAmount === 0 && blocked > 0) {
        return {
          key: `blk_${event.seq}_${instanceId}`,
          kind: 'block',
          color: '#38BDF8',
          icon: '🛡',
        };
      }
      if (event.finalAmount > 0 && blocked > 0) {
        return {
          key: `pblk_${event.seq}_${instanceId}`,
          kind: 'partial_block',
          color: '#F59E0B',
          icon: '🛡',
        };
      }
      if (event.finalAmount > 0 && event.cause === 'skill') {
        const cls = event.skillId
          ? classifySkillFx(event.skillId)
          : { kind: 'skill_hit' as const, color: '#FB923C' };
        return {
          key: `skdmg_${event.seq}_${instanceId}`,
          kind: 'skill_hit',
          color: cls.color,
          icon: event.skillId ? getSkillIcon(event.skillId) : '⚡',
        };
      }
      if (event.finalAmount > 0) {
        return {
          key: `slash_${event.seq}_${instanceId}`,
          kind: 'slash',
          color: '#F87171',
        };
      }
      return null;
    }

    case 'SKILL_ACTIVATED': {
      if (!event.targetIds.includes(instanceId)) return null;
      const cls = classifySkillFx(event.skillId);
      return {
        key: `sk_${event.seq}_${event.skillId}_${instanceId}`,
        kind: cls.kind,
        color: cls.color,
        icon: getSkillIcon(event.skillId),
      };
    }

    case 'BGE_TRIGGERED': {
      if (!event.targetIds.includes(instanceId)) return null;
      const cls = classifySkillFx(event.skillId);
      return {
        key: `bge_${event.seq}_${event.bgeId}_${instanceId}`,
        kind: cls.kind,
        color: cls.color,
        icon: getSkillIcon(event.skillId),
      };
    }

    case 'HEAL_APPLIED': {
      if (event.targetId !== instanceId || event.amount <= 0) return null;
      return {
        key: `heal_${event.seq}_${instanceId}`,
        kind: 'heal',
        color: '#4ADE80',
        icon: '✚',
      };
    }

    case 'STATUS_APPLIED': {
      if (event.targetId !== instanceId) return null;
      if (event.status === 'ward' || event.status === 'barrier') {
        return {
          key: `st_${event.seq}_${event.status}_${instanceId}`,
          kind: 'shield',
          color: '#38BDF8',
          icon: event.skillId ? getSkillIcon(event.skillId) : '🛡',
        };
      }
      if (event.status === 'inspire' || event.status === 'empower' || event.status === 'unleash') {
        return {
          key: `st_${event.seq}_${event.status}_${instanceId}`,
          kind: 'buff',
          color: '#FBBF24',
          icon: event.skillId ? getSkillIcon(event.skillId) : '🔥',
        };
      }
      if (event.status === 'poison' || event.status === 'acid') {
        return {
          key: `st_${event.seq}_${event.status}_${instanceId}`,
          kind: 'poison',
          color: '#A3E635',
          icon: event.skillId ? getSkillIcon(event.skillId) : '☠',
        };
      }
      return {
        key: `st_${event.seq}_${event.status}_${instanceId}`,
        kind: 'debuff',
        color: '#C084FC',
        icon: event.skillId ? getSkillIcon(event.skillId) : '💢',
      };
    }

    case 'POISON_TICKED': {
      if (event.targetId !== instanceId) return null;
      return {
        key: `psn_${event.seq}_${instanceId}`,
        kind: 'poison',
        color: '#A3E635',
        icon: '☠',
      };
    }

    case 'STAT_CHANGED': {
      if (event.targetId !== instanceId) return null;
      const isBuff = event.attackDelta >= 0 && event.currentHpDelta >= 0;
      return {
        key: `stat_${event.seq}_${instanceId}`,
        kind: isBuff ? 'buff' : 'debuff',
        color: isBuff ? '#FBBF24' : '#C084FC',
        icon: getSkillIcon(event.skillId),
      };
    }

    case 'SKILL_NEGATED': {
      if (event.targetId !== instanceId) return null;
      return {
        key: `neg_${event.seq}_${instanceId}`,
        kind: 'negate',
        color: event.reason === 'evade' ? '#38BDF8' : '#C084FC',
        icon: event.reason === 'evade' ? '💨' : '🔇',
      };
    }

    case 'SKILL_REFLECTED': {
      if (event.reflectorId === instanceId) {
        return {
          key: `ref_${event.seq}_${instanceId}`,
          kind: 'reflect',
          color: '#38BDF8',
          icon: '🪞',
        };
      }
      if (event.newTargetId === instanceId) {
        return {
          key: `refhit_${event.seq}_${instanceId}`,
          kind: 'skill_hit',
          color: '#FB923C',
          icon: getSkillIcon(event.skillId),
        };
      }
      return null;
    }

    default:
      return null;
  }
}

export function CardTargetFxOverlay({ fx }: { fx: CardTargetFx | null }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-visible">
      <AnimatePresence mode="popLayout">
        {fx && (
          <motion.div
            key={fx.key}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="relative flex h-full w-full items-center justify-center"
          >
            {/* Card border flash / aura */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: [0, 0.95, 0], scale: [0.96, 1.04, 1.06] }}
              transition={{ duration: 0.32 }}
              className="absolute inset-0 rounded-lg border-2"
              style={{
                borderColor: fx.color,
                backgroundColor: `${fx.color}20`,
                boxShadow: `0 0 18px ${fx.color}99, inset 0 0 14px ${fx.color}55`,
              }}
            />

            {/* Slash arcs for direct attacks and partial blocks */}
            {(fx.kind === 'slash' || fx.kind === 'partial_block') && (
              <svg
                viewBox="0 0 100 120"
                className="absolute inset-0 h-full w-full overflow-visible"
                aria-hidden
              >
                <motion.path
                  d="M 14 22 L 88 96"
                  stroke="#FFFFFF"
                  strokeWidth="7"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 0] }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                  style={{ filter: `drop-shadow(0 0 6px ${fx.color})` }}
                />
                <motion.path
                  d="M 14 22 L 88 96"
                  stroke={fx.color}
                  strokeWidth="11"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: [0, 1, 1], opacity: [0, 0.75, 0] }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                />
              </svg>
            )}

            {/* Shield / block / wall / negate / reflect expanding ring */}
            {(fx.kind === 'block' ||
              fx.kind === 'partial_block' ||
              fx.kind === 'wall_intercept' ||
              fx.kind === 'shield' ||
              fx.kind === 'negate' ||
              fx.kind === 'reflect') && (
              <motion.div
                initial={{ scale: 0.65, opacity: 0.95 }}
                animate={{ scale: 1.25, opacity: 0 }}
                transition={{ duration: 0.34, ease: 'easeOut' }}
                className="absolute h-12 w-12 rounded-full border-2"
                style={{
                  borderColor: fx.color,
                  boxShadow: `0 0 16px ${fx.color}`,
                }}
              />
            )}

            {/* Rising heal / buff particles */}
            {(fx.kind === 'heal' || fx.kind === 'buff') && (
              <>
                <motion.span
                  initial={{ opacity: 0, y: 8, scale: 0.6 }}
                  animate={{ opacity: [0, 1, 0], y: -18, scale: 1.1 }}
                  transition={{ duration: 0.36 }}
                  className="absolute left-1/4 top-1/2 h-2 w-2 rounded-full"
                  style={{ backgroundColor: fx.color, boxShadow: `0 0 8px ${fx.color}` }}
                />
                <motion.span
                  initial={{ opacity: 0, y: 10, scale: 0.6 }}
                  animate={{ opacity: [0, 1, 0], y: -22, scale: 1.1 }}
                  transition={{ duration: 0.36, delay: 0.05 }}
                  className="absolute right-1/4 top-1/2 h-2 w-2 rounded-full"
                  style={{ backgroundColor: fx.color, boxShadow: `0 0 8px ${fx.color}` }}
                />
              </>
            )}

            {/* Contracting debuff / poison ring */}
            {(fx.kind === 'debuff' || fx.kind === 'poison') && (
              <motion.div
                initial={{ scale: 1.28, opacity: 0.9 }}
                animate={{ scale: 0.72, opacity: 0 }}
                transition={{ duration: 0.32, ease: 'easeIn' }}
                className="absolute h-12 w-12 rounded-full border-2 border-dashed"
                style={{ borderColor: fx.color }}
              />
            )}

            {/* Skill / shield / target icon badge */}
            {fx.icon && (
              <motion.span
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: [0.6, 1.18, 1], opacity: [0, 1, 0] }}
                transition={{ duration: 0.34 }}
                className="relative flex h-9 w-9 items-center justify-center rounded-full border text-base font-extrabold shadow-lg"
                style={{
                  borderColor: fx.color,
                  backgroundColor: '#1C1410D9',
                  boxShadow: `0 0 14px ${fx.color}`,
                }}
              >
                {fx.icon}
              </motion.span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
