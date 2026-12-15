import { AnimatePresence, motion } from 'framer-motion';
import type { BattleEvent, SkillId } from '@/engine/types';
import { getSkillIcon } from './skillIcons';

interface Props {
  event: BattleEvent | null;
}

const HEAL_SKILLS = new Set<SkillId>(['Heal', 'Mend', 'Harmony', 'Feast']);
const POISON_SKILLS = new Set<SkillId>(['Poison', 'Venom', 'Acid']);
const SHIELD_SKILLS = new Set<SkillId>(['Ward', 'Barrier', 'Armor', 'Fortify', 'Absorb', 'Reflect']);

function burstColor(skillId?: SkillId): string {
  if (!skillId) return '#F59E0B';
  if (HEAL_SKILLS.has(skillId)) return '#4ADE80';
  if (POISON_SKILLS.has(skillId)) return '#A3E635';
  if (SHIELD_SKILLS.has(skillId)) return '#38BDF8';
  return '#FBBF24';
}

export function BattleFxOverlay({ event }: Props) {
  const showSkill = event?.type === 'SKILL_ACTIVATED';
  const showAttack = event?.type === 'ATTACK_DECLARED';
  const key = showSkill
    ? `sk_${event.seq}_${event.sourceId}_${event.skillId}`
    : showAttack
      ? `atk_${event.seq}_${event.attackerId}_${event.actualTargetId}`
      : 'none';

  const symbol = showSkill ? getSkillIcon(event.skillId) : showAttack ? '⚔' : '';
  const color = showSkill ? burstColor(event.skillId) : '#FCA5A5';

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden">
      <AnimatePresence mode="popLayout">
        {(showSkill || showAttack) && (
          <motion.div
            key={key}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: [0, 0.95, 0], scale: [0.5, 1.35, 1.65] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="flex h-16 w-16 items-center justify-center rounded-full border-2 text-2xl font-extrabold shadow-2xl"
            style={{
              borderColor: color,
              backgroundColor: `${color}22`,
              boxShadow: `0 0 28px ${color}88`,
            }}
          >
            <span>{symbol}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
