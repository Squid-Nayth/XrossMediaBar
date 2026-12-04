import './styles/main.css';
import { SoundEngine } from './audio/soundEngine.ts';
import { SceneManager } from './core/stateMachine.ts';
import { BootScene } from './scenes/bootScene.ts';
import { DesktopOnlyScene } from './scenes/desktopOnlyScene.ts';
import { HeadphoneScene } from './scenes/headphoneScene.ts';
import { IntroScene } from './scenes/introScene.ts';
import { WipScene } from './scenes/wipScene.ts';
import { XmbScene } from './scenes/xmbScene.ts';
import { WaveCanvas } from './visuals/waveCanvas.ts';

const DESKTOP_MIN_WIDTH = 1024;
const DESKTOP_MIN_HEIGHT = 540;

function isDesktopEnvironment(): boolean {
  const coarseOnly = window.matchMedia('(pointer: coarse) and (hover: none)').matches;
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
  return (
    !coarseOnly &&
    !mobileUa &&
    window.innerWidth >= DESKTOP_MIN_WIDTH &&
    window.innerHeight >= DESKTOP_MIN_HEIGHT
  );
}

const waveElement = document.querySelector<HTMLCanvasElement>('#xmb-wave');
const sceneRoot = document.querySelector<HTMLElement>('#scene-root');

if (!waveElement || !sceneRoot) {
  throw new Error('Required DOM containers (#xmb-wave, #scene-root) were not found.');
}

const wave = new WaveCanvas(waveElement);
const sound = new SoundEngine();
const manager = new SceneManager(sceneRoot);

const replayIntro = (): void => {
  if (!isDesktopEnvironment()) {
    sound.stopStartupJingle();
    sound.stopBgm();
    manager.goTo('desktopOnly');
    return;
  }
  void sound.unlock();
  void sound.playStartupJingle();
  manager.goTo('intro');
};

manager.register(
  new HeadphoneScene(wave, () => {
    manager.goTo(isDesktopEnvironment() ? 'boot' : 'desktopOnly');
  })
);
manager.register(new DesktopOnlyScene(wave));
manager.register(new BootScene(sound, wave, () => manager.goTo('intro')));
manager.register(new IntroScene(sound, wave, () => manager.goTo('wip')));
manager.register(new WipScene(wave, sound, replayIntro));
manager.register(new XmbScene());

window.addEventListener('resize', () => {
  const current = manager.getCurrentId();
  if (current === null || current === 'headphone') {
    return;
  }
  if (!isDesktopEnvironment() && current !== 'desktopOnly') {
    sound.stopStartupJingle();
    sound.stopBgm();
    manager.goTo('desktopOnly');
  } else if (isDesktopEnvironment() && current === 'desktopOnly') {
    manager.goTo('boot');
  }
});

wave.setMode('black');
wave.start();
manager.goTo('headphone');
