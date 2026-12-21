import { describe, expect, it } from 'vitest';
import {
  MAX_MODULES,
  OPPONENTS,
  BOSS_OPPONENT,
  MODULE_SHOP_ITEMS,
  STARTING_COINS,
  getBossesCleared,
  getMaxModulesForStage,
  getModuleCost,
  getModuleScaleForStage,
  getOpponentForStage,
  getStageCoinReward,
  getStageHp,
  gridCellToPos,
  isValidModulePlacement,
  posToGridCell,
} from '../src/game/types';

describe('stage HP scaling', () => {
  it('stage 1 HP is the 2000 base', () => {
    expect(getStageHp(1)).toBe(2000);
  });

  it('grows by x1.3 per stage, rounded to 50', () => {
    expect(getStageHp(2)).toBe(Math.round((2000 * 1.3) / 50) * 50);
    expect(getStageHp(10)).toBeGreaterThan(getStageHp(9));
  });

  it('boss stages get x1.5', () => {
    expect(getStageHp(5)).toBe(Math.round((2000 * 1.3 ** 4 * 1.5) / 50) * 50);
    expect(getStageHp(5)).toBeGreaterThan(getStageHp(4));
  });
});

describe('opponent rotation', () => {
  it('every 5th stage is the boss', () => {
    for (const stage of [5, 10, 15]) {
      const { opponent, isBoss } = getOpponentForStage(stage);
      expect(isBoss).toBe(true);
      expect(opponent).toBe(BOSS_OPPONENT);
    }
  });

  it('non-boss stages cycle through the opponent pool', () => {
    for (const stage of [1, 2, 3, 4, 6, 7]) {
      const { opponent, isBoss } = getOpponentForStage(stage);
      expect(isBoss).toBe(false);
      expect(OPPONENTS).toContain(opponent);
    }
    expect(getOpponentForStage(1).opponent).toBe(getOpponentForStage(1 + 2 * OPPONENTS.length).opponent);
  });
});

describe('coin economy', () => {
  it('normal stages pay 50 + stage*12', () => {
    expect(getStageCoinReward(1)).toBe(62);
    expect(getStageCoinReward(3)).toBe(86);
  });

  it('boss stages pay 80 + stage*20', () => {
    expect(getStageCoinReward(5)).toBe(180);
    expect(getStageCoinReward(10)).toBe(280);
  });

  it('starting coins are positive and cover at least one cheap module', () => {
    expect(STARTING_COINS).toBeGreaterThan(0);
    const cheapest = Math.min(...MODULE_SHOP_ITEMS.map((m) => getModuleCost(m.type)));
    expect(STARTING_COINS).toBeGreaterThanOrEqual(cheapest);
  });
});

describe('module scaling across bosses', () => {
  it('no shrink before the first boss is cleared', () => {
    expect(getModuleScaleForStage(1)).toBe(1);
    expect(getModuleScaleForStage(5)).toBe(1);
  });

  it('shrinks x0.8 per boss cleared, floored at 0.45', () => {
    expect(getBossesCleared(6)).toBe(1);
    expect(getModuleScaleForStage(6)).toBeCloseTo(0.8, 5);
    expect(getModuleScaleForStage(1000)).toBe(0.45);
  });

  it('gains +6 module slots per boss cleared', () => {
    expect(getMaxModulesForStage(1)).toBe(MAX_MODULES);
    expect(getMaxModulesForStage(6)).toBe(MAX_MODULES + 6);
  });
});

describe('grid placement', () => {
  it('gridCellToPos/posToGridCell round-trip', () => {
    for (let col = 0; col < 5; col++) {
      for (let row = 0; row < 5; row++) {
        const { x, y } = gridCellToPos(col, row);
        const cell = posToGridCell(x, y);
        expect(cell).not.toBeNull();
        expect(cell!.col).toBe(col);
        expect(cell!.row).toBe(row);
      }
    }
  });

  it('rejects overlapping modules by spacing', () => {
    const { x, y } = gridCellToPos(2, 2);
    const existing = [{ id: 1, col: 2, row: 2, x, y, radius: 19, type: 's' as const }];
    const result = isValidModulePlacement(x, y, 19, existing);
    expect(result.valid).toBe(false);
    expect(result.reason).toBe('spacing');
  });

  it('ignores the module being moved (ignoreId)', () => {
    const { x, y } = gridCellToPos(2, 2);
    const existing = [{ id: 7, col: 2, row: 2, x, y, radius: 19, type: 's' as const }];
    const result = isValidModulePlacement(x, y, 19, existing, 7);
    expect(result.reason).not.toBe('spacing');
  });
});