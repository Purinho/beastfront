import { describe, expect, it } from 'vitest';
import { CARD_CATALOG_BY_ID } from '@/data/cards';
import { WAVE1_RELEASE_CONFIG, WAVE3_RELEASE_CONFIG } from '@/data/releaseConfig';
import {
  generateTowerFloor,
  getCommanderMaxHp,
  getUnlockedTowerCheckpoints,
} from '@/data/tower';
import { createRegistry } from '@/engine/skills/registry';
import {
  applyTowerFloorResult,
  createInitialSaveData,
  startTowerRunOnSave,
} from '@/store/saveSchema';

const registry = createRegistry();

describe('Trial Tower (5-floor stage attrition)', () => {
  it('generates scaling floors and 5th-floor BGE bosses deterministically', () => {
    const f1 = generateTowerFloor(1, WAVE3_RELEASE_CONFIG);
    const f5 = generateTowerFloor(5, WAVE3_RELEASE_CONFIG);
    const f10 = generateTowerFloor(10, WAVE3_RELEASE_CONFIG);

    expect(f1.isBoss).toBe(false);
    expect(f1.bgeId).toBeNull();
    expect(f1.enemyDeck.cards).toHaveLength(10);

    expect(f5.isBoss).toBe(true);
    expect(f5.bgeId).toBeTruthy();
    expect(f5.boss?.bonusCommanderHp).toBeGreaterThan(0);
    expect(f5.milestoneReward).toBeDefined();

    expect(f10.isBoss).toBe(true);
    expect(f10.enemyDeck.commanderLevel).toBeGreaterThan(f1.enemyDeck.commanderLevel);
    expect(f10.floorReward.gold).toBeGreaterThan(f1.floorReward.gold);
  });

  it('tracks commander HP carryover, exhausted cards, checkpoint recovery, and insufficient-card run termination', () => {
    const base = createInitialSaveData();
    const start = startTowerRunOnSave(
      base,
      1,
      base.activeDeckId,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG
    );
    expect(start.ok).toBe(true);
    if (!start.ok) return;

    const maxHp = getCommanderMaxHp(start.run.commanderId, 1, CARD_CATALOG_BY_ID);
    expect(start.run.remainingCommanderHp).toBe(maxHp);

    // Win floor 1 with 18 HP left and 2 lost cards -> cards exhausted, HP carried over
    const f1Res = applyTowerFloorResult(
      start.nextSave,
      {
        outcome: 'win',
        remainingCommanderHp: 18,
        defeatedPlayerCards: start.run.activeDeckCards.slice(0, 2),
      },
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(f1Res.summary.runEnded).toBe(false);
    expect(f1Res.summary.exhaustedCountAdded).toBe(2);
    expect(f1Res.nextSave.towerProgress.activeRun?.currentFloor).toBe(2);
    expect(f1Res.nextSave.towerProgress.activeRun?.remainingCommanderHp).toBe(18);
    expect(f1Res.nextSave.towerProgress.activeRun?.exhaustedCardInstanceIds).toHaveLength(2);
    expect(f1Res.nextSave.towerProgress.highestFloor).toBe(1);

    // Reach floor 5 boss win -> full HP & exhausted cards reset, checkpoint advances to 6
    const atFloor5 = {
      ...f1Res.nextSave,
      towerProgress: {
        ...f1Res.nextSave.towerProgress,
        activeRun: {
          ...f1Res.nextSave.towerProgress.activeRun!,
          currentFloor: 5,
        },
      },
    };
    const f5Res = applyTowerFloorResult(
      atFloor5,
      {
        outcome: 'win',
        remainingCommanderHp: 9,
        defeatedPlayerCards: [],
        seed: 777,
      },
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(f5Res.summary.checkpointReached).toBe(true);
    expect(f5Res.summary.milestoneGold).toBeGreaterThan(0);
    expect(f5Res.summary.milestoneBoosterCards).toHaveLength(3);
    expect(f5Res.nextSave.towerProgress.highestFloor).toBe(5);
    expect(f5Res.nextSave.towerProgress.activeRun?.checkpointFloor).toBe(6);
    expect(f5Res.nextSave.towerProgress.activeRun?.remainingCommanderHp).toBe(maxHp);
    expect(f5Res.nextSave.towerProgress.activeRun?.exhaustedCardInstanceIds).toEqual([]);
    expect(getUnlockedTowerCheckpoints(5)).toEqual([1, 6]);

    // Losing enough cards so <10 remain ends the stage run cleanly
    const lowCards = startTowerRunOnSave(
      base,
      1,
      base.activeDeckId,
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG
    );
    expect(lowCards.ok).toBe(true);
    if (!lowCards.ok) return;
    // Initial onboarding has 15 cards -> losing 6 leaves 9 (<10)
    const ended = applyTowerFloorResult(
      lowCards.nextSave,
      {
        outcome: 'win',
        remainingCommanderHp: 20,
        defeatedPlayerCards: lowCards.run.activeDeckCards.slice(0, 6),
      },
      CARD_CATALOG_BY_ID,
      WAVE1_RELEASE_CONFIG,
      registry
    );
    expect(ended.summary.runEnded).toBe(true);
    expect(ended.summary.runEndReason).toBe('insufficient_cards');
    expect(ended.nextSave.towerProgress.activeRun).toBeNull();
  });
});
