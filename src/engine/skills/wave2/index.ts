import type { SkillHandler } from '../../types';
import { acidHandler } from './acid';
import { berserkHandler } from './berserk';
import { cleaveHandler } from './cleave';
import { defianceHandler } from './defiance';
import { enfeebleHandler } from './enfeeble';
import { evadeHandler } from './evade';
import { fortifyHandler } from './fortify';
import { frenzyHandler } from './frenzy';
import { mendHandler } from './mend';
import { packHandler } from './pack';
import { snareHandler } from './snare';
import { weakenHandler } from './weaken';

export const WAVE2_HANDLERS: readonly SkillHandler[] = [
  enfeebleHandler,
  weakenHandler,
  snareHandler,
  acidHandler,
  berserkHandler,
  cleaveHandler,
  frenzyHandler,
  defianceHandler,
  packHandler,
  evadeHandler,
  mendHandler,
  fortifyHandler,
];
