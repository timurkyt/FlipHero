import { describe, expect, it } from 'vitest';
import { readRun, writeRun, RUN_KEY, type SavedRun } from '../src/game/runSave';

const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
};

describe('run save', () => {
  it('round-trips and clears', () => {
    const store = memory();
    const run = { stage: 3, bumpers: [], upgrades: [], offers: [] } as unknown as SavedRun;
    writeRun(run, store);
    expect(readRun(store)).toEqual(run);
    writeRun(null, store);
    expect(readRun(store)).toBeNull();
  });

  it('ignores corrupt data', () => {
    const store = memory();
    for (const bad of ['{', '{"stage":2}', '7']) {
      store.setItem(RUN_KEY, bad);
      expect(readRun(store)).toBeNull();
    }
  });
});
