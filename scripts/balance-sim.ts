import fs from 'node:fs';
import { chooseMove } from '@/ai/monteCarlo';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { AI_REFERENCE_DECKS, STARTER_DECK } from '@/data/starterDecks';
import { DEFAULT_BATTLE_CONFIG, initBattle, playTurn } from '@/engine/battleEngine';
import { deriveAiSeed } from '@/engine/rng';
import { createRegistry } from '@/engine/skills/registry';
import type { BattleMode, DeckDefinition } from '@/engine/types';

interface CliOptions {
  deckA: string;
  deckB: string;
  games: number;
  mode: BattleMode;
  seed: number;
  rollouts: number;
  json: boolean;
}

const DECK_ALIASES: Readonly<Record<string, DeckDefinition>> = {
  starter: STARTER_DECK,
  ironburrow: AI_REFERENCE_DECKS[0]!,
  stormwing: AI_REFERENCE_DECKS[1]!,
  venomfang: AI_REFERENCE_DECKS[2]!,
  hollowhive: AI_REFERENCE_DECKS[3]!,
  suncrest: AI_REFERENCE_DECKS[4]!,
  primordial: AI_REFERENCE_DECKS[5]!,
};

function parseArgs(argv: readonly string[]): CliOptions {
  const opts: CliOptions = {
    deckA: 'starter',
    deckB: 'ironburrow',
    games: 50,
    mode: 'standard',
    seed: 42,
    rollouts: 30,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--deckA' && next) {
      opts.deckA = next;
      i++;
    } else if (arg === '--deckB' && next) {
      opts.deckB = next;
      i++;
    } else if (arg === '--games' && next) {
      opts.games = Math.max(1, Number(next));
      i++;
    } else if (arg === '--mode' && (next === 'standard' || next === 'surge')) {
      opts.mode = next;
      i++;
    } else if (arg === '--seed' && next) {
      opts.seed = Number(next);
      i++;
    } else if (arg === '--rollouts' && next) {
      opts.rollouts = Math.max(1, Number(next));
      i++;
    }
  }
  return opts;
}

function resolveDeck(ref: string): DeckDefinition {
  const alias = DECK_ALIASES[ref];
  if (alias) return alias;
  const known = [STARTER_DECK, ...AI_REFERENCE_DECKS].find((d) => d.id === ref);
  if (known) return known;
  if (fs.existsSync(ref)) {
    return JSON.parse(fs.readFileSync(ref, 'utf8')) as DeckDefinition;
  }
  throw new Error(`Unbekanntes Deck '${ref}'. Erlaubt: starter, ironburrow, stormwing, venomfang, hollowhive, suncrest, primordial, Deck-ID oder JSON-Pfad.`);
}

function main(): void {
  const opts = parseArgs(process.argv.slice(2));
  const deckA = resolveDeck(opts.deckA);
  const deckB = resolveDeck(opts.deckB);
  const registry = createRegistry();
  const deps = { registry, catalogById: CARD_CATALOG_BY_ID };

  let winsA = 0;
  let winsB = 0;
  let draws = 0;
  let totalTurns = 0;
  let sumCmdHpOnWinA = 0;
  let sumCmdHpOnWinB = 0;
  const cardPlays = new Map<string, number>();

  for (let g = 0; g < opts.games; g++) {
    const matchSeed = opts.seed + g * 1009;
    let { state } = initBattle(
      deckA,
      deckB,
      matchSeed,
      { ...DEFAULT_BATTLE_CONFIG, mode: opts.mode, recordEvents: false },
      CARD_CATALOG_BY_ID
    );

    let guard = 0;
    while (state.winner === null && guard++ < 120) {
      const side = state.activeSide;
      const move = chooseMove(state, side, deps, {
        timeBudgetMs: Number.POSITIVE_INFINITY,
        maxRollouts: opts.rollouts,
        seed: deriveAiSeed(matchSeed, state.turnNumber),
        epsilon: 0,
      }).action;

      if (move.type === 'PLAY_CARD') {
        const played = state.sides[side].hand[move.handIndex];
        if (played) {
          cardPlays.set(played.definitionId, (cardPlays.get(played.definitionId) ?? 0) + 1);
        }
      }
      state = playTurn(state, move, registry, CARD_CATALOG_BY_ID).nextState;
    }

    totalTurns += state.turnNumber;
    if (state.winner === 'player') {
      winsA++;
      sumCmdHpOnWinA += Math.max(0, state.sides.player.commander.currentHp);
    } else if (state.winner === 'enemy') {
      winsB++;
      sumCmdHpOnWinB += Math.max(0, state.sides.enemy.commander.currentHp);
    } else {
      draws++;
    }
  }

  const report = {
    deckA: { id: deckA.id, name: deckA.name, wins: winsA, winRate: Number((winsA / opts.games).toFixed(4)) },
    deckB: { id: deckB.id, name: deckB.name, wins: winsB, winRate: Number((winsB / opts.games).toFixed(4)) },
    draws,
    drawRate: Number((draws / opts.games).toFixed(4)),
    games: opts.games,
    mode: opts.mode,
    seed: opts.seed,
    rolloutsPerMove: opts.rollouts,
    avgTurns: Number((totalTurns / opts.games).toFixed(2)),
    avgWinnerCommanderHp: {
      deckA: winsA > 0 ? Number((sumCmdHpOnWinA / winsA).toFixed(2)) : 0,
      deckB: winsB > 0 ? Number((sumCmdHpOnWinB / winsB).toFixed(2)) : 0,
    },
    topPlayedCards: [...cardPlays.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([id, count]) => ({ id, name: CARD_CATALOG_BY_ID[id]?.name ?? id, count })),
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log(`\n=== Beastfront Balancing-Simulation (${opts.games} Spiele · ${opts.mode}) ===`);
  console.log(`Deck A: ${deckA.name} -> ${winsA}/${opts.games} (${(report.deckA.winRate * 100).toFixed(1)}%) | Avg Rest-HP: ${report.avgWinnerCommanderHp.deckA}`);
  console.log(`Deck B: ${deckB.name} -> ${winsB}/${opts.games} (${(report.deckB.winRate * 100).toFixed(1)}%) | Avg Rest-HP: ${report.avgWinnerCommanderHp.deckB}`);
  console.log(`Draws:  ${draws} (${(report.drawRate * 100).toFixed(1)}%) | Avg Züge: ${report.avgTurns}`);
  console.log('Top gespielte Karten:', report.topPlayedCards.map((c) => `${c.id}(${c.count})`).join(', '));
}

main();
