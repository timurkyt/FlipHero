import { describe, expect, it } from 'vitest';
import { mergeRecords } from '../src/game/records';

const best = { bestStage: 4, bestScore: 900 };

describe('mergeRecords', () => {
  it('keeps each record independently', () => {
    expect(mergeRecords(best, 2, 1200)).toEqual({
      bestStage: 4, bestScore: 1200, isNewBestStage: false, isNewBestScore: true,
    });
  });

  it('does not count a tie or a repeat commit as new', () => {
    const next = mergeRecords(best, 4, 900);
    expect(next.isNewBestStage || next.isNewBestScore).toBe(false);
  });
});
