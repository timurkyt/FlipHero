import Phaser from 'phaser';
import { TABLE } from './core/physics';
import { TableScene } from './scenes/TableScene';
import { GameOverScene } from './scenes/GameOverScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: TABLE.width,
  height: TABLE.height,
  backgroundColor: '#0a0a14',
  scene: [TableScene, GameOverScene],
};

new Phaser.Game(config);