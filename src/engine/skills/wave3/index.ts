import type { SkillHandler } from '../../types';
import { absorbHandler } from './absorb';
import { barrageHandler } from './barrage';
import { barrierHandler } from './barrier';
import { crippleHandler } from './cripple';
import { curseHandler } from './curse';
import { empowerHandler } from './empower';
import { harmonyHandler } from './harmony';
import { reflectHandler } from './reflect';
import { sapHandler } from './sap';
import { silenceHandler } from './silence';
import { summonHandler } from './summon';
import { unleashHandler } from './unleash';
import { vengeanceHandler } from './vengeance';
import { venomHandler } from './venom';
import { witherHandler } from './wither';

export const WAVE3_HANDLERS: readonly SkillHandler[] = [
  harmonyHandler,
  unleashHandler,
  absorbHandler,
  barrierHandler,
  reflectHandler,
  vengeanceHandler,
  summonHandler,
  empowerHandler,
  silenceHandler,
  witherHandler,
  sapHandler,
  crippleHandler,
  curseHandler,
  barrageHandler,
  venomHandler,
];
