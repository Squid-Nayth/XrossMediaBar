import { SoundEngine } from '../audio/soundEngine.ts';
import { Scene } from '../core/stateMachine.ts';
import { WaveCanvas } from '../visuals/waveCanvas.ts';

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Authentic PSP startup sequence synced to PSP Startup Sound.mp4:
 * 1. Horizontal-blurred reveal of "Sony Computer Entertainment" + cyan streak
 * 2. Blue/orchid XMB wave sweep -> bright lavender-white flash
 * 3. Geometric PSP / PlayStation Portable logo reveal
 * 4. Smooth fade to black before entering the Work In Progress screen
 */
export class IntroScene implements Scene {
  readonly id = 'intro' as const;
  private readonly sound: SoundEngine;
  private readonly wave: WaveCanvas;
  private readonly onComplete: () => void;

  private rafId: number | null = null;
  private removeEndedListener: (() => void) | null = null;
  private finished = false;

  /** Create the intro scene driven by audio playback time. */
  constructor(sound: SoundEngine, wave: WaveCanvas, onComplete: () => void) {
    this.sound = sound;
    this.wave = wave;
    this.onComplete = onComplete;
  }

  /** Mount the SCE title, directional blur SVG filter, and PSP logo overlay. */
  mount(container: HTMLElement): void {
    this.finished = false;
    this.wave.setMode('intro');
    this.wave.setIntroTime(0);

    const stage = document.createElement('div');
    stage.className = 'intro-stage';
    stage.innerHTML = `
      <svg class="svg-filters" width="0" height="0" aria-hidden="true">
        <defs>
          <filter id="sce-hblur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur id="sce-blur-node" in="SourceGraphic" stdDeviation="24 0" />
          </filter>
        </defs>
      </svg>

      <div class="intro-layer">
        <h1 class="sce-title" aria-label="Sony Computer Entertainment">
          Sony Computer Entertainment
        </h1>
      </div>

      <div class="intro-layer">
        <div class="psp-logo-wrap" aria-label="PSP PlayStation Portable">
          <svg class="psp-logo-svg" viewBox="0 0 962 318" role="img" aria-label="PSP PlayStation Portable">
            <g class="psp-glyphs">
              <!-- First P -->
              <rect x="0" y="0" width="300" height="12" />
              <rect x="288" y="0" width="12" height="89" />
              <rect x="0" y="77" width="300" height="12" />
              <rect x="0" y="77" width="12" height="89" />
              <!-- Stepped angular S -->
              <rect x="300" y="154" width="165" height="12" />
              <rect x="453" y="0" width="12" height="166" />
              <rect x="453" y="0" width="165" height="12" />
              <!-- Second P -->
              <rect x="663" y="0" width="299" height="12" />
              <rect x="950" y="0" width="12" height="89" />
              <rect x="663" y="77" width="299" height="12" />
              <rect x="663" y="77" width="12" height="89" />
            </g>
            <text class="psp-tm" x="984" y="165">TM</text>
            <text class="psp-subtitle" x="481" y="300" text-anchor="middle">PlayStation<tspan class="psp-reg">®</tspan>Portable</text>
          </svg>
        </div>
      </div>
    `;

    container.appendChild(stage);

    const sceTitle = stage.querySelector<HTMLElement>('.sce-title');
    const sceBlur = stage.querySelector<SVGFEGaussianBlurElement>('#sce-blur-node');
    const pspLogo = stage.querySelector<HTMLElement>('.psp-logo-wrap');

    this.removeEndedListener = this.sound.onStartupEnded(() => {
      this.finish();
    });

    const tick = (): void => {
      if (this.finished) {
        return;
      }

      const t = this.sound.getStartupTimeSeconds();
      const duration = this.sound.getStartupDurationSeconds();
      this.wave.setIntroTime(t);

      // 1. Sony Computer Entertainment directional blur & fade (0.00s - 2.15s)
      if (sceTitle && sceBlur) {
        const inP = smoothstep(0.0, 0.65, t);
        const outP = smoothstep(1.50, 2.15, t);
        const opacity = t > 2.2 ? 0 : inP * (1 - outP);
        const blurX = (1 - inP) * 26 + outP * 14;
        const scaleX = 1 + (1 - inP) * 0.08 + outP * 0.04;

        sceTitle.style.opacity = opacity.toFixed(3);
        sceTitle.style.transform = `scaleX(${scaleX.toFixed(4)})`;
        sceBlur.setAttribute('stdDeviation', `${blurX.toFixed(2)} 0`);
      }

      // 2. PSP / PlayStation Portable logo fade on pale-lavender stage (4.75s - 9.05s)
      if (pspLogo) {
        const logoIn = smoothstep(4.75, 5.45, t);
        const logoOut = 1 - smoothstep(8.20, 9.05, t);
        const logoOpacity = logoIn * logoOut;
        const subtleScale = 0.992 + smoothstep(4.75, 8.80, t) * 0.012;

        pspLogo.style.opacity = logoOpacity.toFixed(3);
        pspLogo.style.transform = `scale(${subtleScale.toFixed(4)})`;
      }

      if (t >= Math.min(duration - 0.02, 9.15)) {
        this.finish();
        return;
      }

      this.rafId = window.requestAnimationFrame(tick);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  /** Clean up animation frames and media listeners on exit. */
  unmount(): void {
    this.finished = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.removeEndedListener?.();
    this.removeEndedListener = null;
  }

  private finish(): void {
    if (this.finished) {
      return;
    }
    this.finished = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.removeEndedListener?.();
    this.removeEndedListener = null;
    this.onComplete();
  }
}
