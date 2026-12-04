import { Scene } from '../core/stateMachine.ts';
import { WaveCanvas } from '../visuals/waveCanvas.ts';

/**
 * Blocker screen shown on mobile or narrow non-desktop viewports since
 * the experience is built specifically for desktop screens.
 */
export class DesktopOnlyScene implements Scene {
  readonly id = 'desktopOnly' as const;
  private readonly wave: WaveCanvas;

  /** Create the desktop-only disclaimer scene. */
  constructor(wave: WaveCanvas) {
    this.wave = wave;
  }

  /** Render the laptop icon and desktop requirement notice. */
  mount(container: HTMLElement): void {
    this.wave.setMode('black');

    const wrapper = document.createElement('div');
    wrapper.className = 'disclaimer-screen is-desktop-only';
    wrapper.innerHTML = `
      <svg class="disclaimer-icon disclaimer-icon-laptop" viewBox="0 0 48 34" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="7" y="4" width="34" height="22" rx="2" />
        <line x1="22" y1="6.5" x2="26" y2="6.5" />
        <path d="M2 27.5h44l-1.5 2H3.5L2 27.5Z" fill="currentColor" stroke="none" />
      </svg>
      <p class="disclaimer-text">
        Pour visiter ce site, veuillez le<br />consulter sur un ordinateur.
      </p>
    `;

    container.appendChild(wrapper);
  }

  /** Clean up scene resources. */
  unmount(): void {}
}
