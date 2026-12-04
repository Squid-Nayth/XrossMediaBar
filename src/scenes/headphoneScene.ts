import { Scene } from '../core/stateMachine.ts';
import { WaveCanvas } from '../visuals/waveCanvas.ts';

const HEADPHONE_DURATION_MS = 2800;

/**
 * Opening disclaimer shown on all devices before the interactive start screen
 * (or the mobile desktop-only notice), recommending headphones.
 */
export class HeadphoneScene implements Scene {
  readonly id = 'headphone' as const;
  private readonly wave: WaveCanvas;
  private readonly onComplete: () => void;
  private timerId: number | null = null;

  /** Create the headphone recommendation disclaimer scene. */
  constructor(wave: WaveCanvas, onComplete: () => void) {
    this.wave = wave;
    this.onComplete = onComplete;
  }

  /** Render the headphone icon and notice on a pure black background. */
  mount(container: HTMLElement): void {
    this.wave.setMode('black');

    const wrapper = document.createElement('div');
    wrapper.className = 'disclaimer-screen is-headphone';
    wrapper.innerHTML = `
      <svg class="disclaimer-icon disclaimer-icon-headphone" viewBox="0 0 36 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M5 17v-2a13 13 0 0 1 26 0v2" />
        <rect x="3" y="15" width="5.5" height="11" rx="2.5" />
        <rect x="27.5" y="15" width="5.5" height="11" rx="2.5" />
        <line x1="9.5" y1="16.5" x2="9.5" y2="24.5" />
        <line x1="26.5" y1="16.5" x2="26.5" y2="24.5" />
      </svg>
      <p class="disclaimer-text">Pour une meilleure expérience, veuillez porter un casque.</p>
    `;

    container.appendChild(wrapper);

    this.timerId = window.setTimeout(() => {
      this.onComplete();
    }, HEADPHONE_DURATION_MS);
  }

  /** Cancel the disclaimer timer on unmount. */
  unmount(): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }
}
