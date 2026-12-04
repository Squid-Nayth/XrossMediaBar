import { SoundEngine } from '../audio/soundEngine.ts';
import { Scene } from '../core/stateMachine.ts';
import { WaveCanvas } from '../visuals/waveCanvas.ts';

const IGNORED_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab']);

/**
 * Minimal user-interaction gate shown on initial load so browsers permit
 * unmuted playback of the PSP startup jingle.
 */
export class BootScene implements Scene {
  readonly id = 'boot' as const;
  private readonly sound: SoundEngine;
  private readonly wave: WaveCanvas;
  private readonly onBoot: () => void;
  private triggered = false;
  private cleanupListeners: (() => void) | null = null;

  /** Create the boot gate scene. */
  constructor(sound: SoundEngine, wave: WaveCanvas, onBoot: () => void) {
    this.sound = sound;
    this.wave = wave;
    this.onBoot = onBoot;
  }

  /** Mount the "Click / Press any key to start" prompt and bind input listeners. */
  mount(container: HTMLElement): void {
    this.triggered = false;
    this.wave.setMode('boot');

    const wrapper = document.createElement('div');
    wrapper.className = 'boot-screen';

    const prompt = document.createElement('p');
    prompt.className = 'boot-prompt';
    prompt.textContent = 'Click / Press any key to start';

    wrapper.appendChild(prompt);
    container.appendChild(wrapper);

    const handlePointer = (): void => {
      this.triggerBoot();
    };

    const handleKey = (event: KeyboardEvent): void => {
      if (event.repeat || IGNORED_KEYS.has(event.key)) {
        return;
      }
      event.preventDefault();
      this.triggerBoot();
    };

    window.addEventListener('pointerdown', handlePointer);
    window.addEventListener('keydown', handleKey);

    this.cleanupListeners = () => {
      window.removeEventListener('pointerdown', handlePointer);
      window.removeEventListener('keydown', handleKey);
    };
  }

  /** Remove interaction listeners when leaving the boot gate. */
  unmount(): void {
    this.cleanupListeners?.();
    this.cleanupListeners = null;
  }

  private triggerBoot(): void {
    if (this.triggered) {
      return;
    }
    this.triggered = true;
    void this.sound.unlock();
    void this.sound.playStartupJingle();
    this.onBoot();
  }
}
