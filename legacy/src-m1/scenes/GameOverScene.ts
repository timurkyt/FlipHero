// Run-over screen: shows final score/stage; SPACE starts a fresh run.

import Phaser from 'phaser';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  init(data: { score: number; stage: number }): void {
    this.add
      .text(400, 400, 'RUN OVER', { fontFamily: 'monospace', fontSize: '48px', color: '#ff4466' })
      .setOrigin(0.5);
    this.add
      .text(400, 470, `Stage ${data.stage}   Score ${data.score}`, {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#e0e0ff',
      })
      .setOrigin(0.5);
    this.add
      .text(400, 540, 'Press SPACE for a new run', { fontFamily: 'monospace', fontSize: '18px', color: '#8888aa' })
      .setOrigin(0.5);

    this.input.keyboard!.once('keydown-SPACE', () => this.scene.start('Table'));
  }
}