export interface Records {
  bestStage: number;
  bestScore: number;
}

/** Folds a run into the stored records, reporting which ones it beat. */
export function mergeRecords(best: Records, stage: number, score: number) {
  return {
    bestStage: Math.max(best.bestStage, stage),
    bestScore: Math.max(best.bestScore, score),
    isNewBestStage: stage > best.bestStage,
    isNewBestScore: score > best.bestScore,
  };
}
