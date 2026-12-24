import Phaser from 'phaser';
import { GAME_WIDTH, gameHeightFor } from './config/layout';
import { GameScene } from './scenes/GameScene';
import { PreloadScene } from './scenes/PreloadScene';

const parent = document.getElementById('game')!;
const currentHeight = () => gameHeightFor(parent.clientWidth, parent.clientHeight);

/** 캔버스 글자는 폰트가 준비된 뒤에 그려야 한다. 실패하거나 늦어지면 기기 기본 폰트로 진행한다. */
async function loadFont(): Promise<void> {
  const timeout = new Promise((resolve) => setTimeout(resolve, 4000));
  await Promise.race([document.fonts.load('40px Jua', '가A1').catch(() => undefined), timeout]);
}

async function start(): Promise<void> {
  await loadFont();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#2b2350',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: currentHeight(),
    },
    // 한 손가락으로 움직이면서 다른 손가락으로 스킬을 누를 수 있어야 한다
    input: { activePointers: 3 },
    scene: [PreloadScene, GameScene],
  });

  // 회전·주소창 표시 등으로 화면 비율이 바뀌면 세로 길이를 다시 계산한다
  new ResizeObserver(() => {
    const height = currentHeight();
    if (height !== game.scale.height) game.scale.setGameSize(GAME_WIDTH, height);
    else game.scale.refresh();
  }).observe(parent);

  if (import.meta.env.DEV) Object.assign(window, { __game: game });
}

void start();
