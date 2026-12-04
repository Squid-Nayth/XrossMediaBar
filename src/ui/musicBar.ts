import { SoundEngine } from '../audio/soundEngine.ts';

const INITIAL_HIDE_DELAY_MS = 3500;
const HOVER_LEAVE_HIDE_DELAY_MS = 1100;

const PAUSE_ICON = `
  <svg class="music-toggle-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="6" y="5" width="4" height="14" rx="1" />
    <rect x="14" y="5" width="4" height="14" rx="1" />
  </svg>
`;

const PLAY_ICON = `
  <svg class="music-toggle-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <polygon points="7,5 19,12 7,19" />
  </svg>
`;

/**
 * Translucent XMB-inspired music player bar that automatically appears on mount,
 * fades out after a short delay, and reappears smoothly on hover.
 */
export class MusicBar {
  private readonly sound: SoundEngine;
  private readonly trackTitle: string;
  private hideTimer: number | null = null;
  private isHovered = false;
  private isDragging = false;
  private isFocused = false;
  private dockEl: HTMLElement | null = null;
  private toggleBtn: HTMLButtonElement | null = null;
  private cleanupFns: Array<() => void> = [];

  /** Create a music bar controller bound to SoundEngine. */
  constructor(sound: SoundEngine, trackTitle: string) {
    this.sound = sound;
    this.trackTitle = trackTitle;
  }

  /** Mount the music dock into the target container and reveal it briefly. */
  mount(container: HTMLElement): void {
    const dock = document.createElement('aside');
    dock.className = 'music-dock is-visible';
    dock.setAttribute('aria-label', 'Music player');

    const bar = document.createElement('div');
    bar.className = 'music-bar';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'music-toggle-btn';

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'music-volume-slider';
    slider.min = '0';
    slider.max = '1';
    slider.step = '0.01';
    slider.value = String(this.sound.getBgmVolume());
    slider.setAttribute('aria-label', 'Music volume');
    this.syncSliderFill(slider);

    const title = document.createElement('span');
    title.className = 'music-track-title';
    title.textContent = this.trackTitle;

    bar.appendChild(toggleBtn);
    bar.appendChild(slider);
    bar.appendChild(title);
    dock.appendChild(bar);
    container.appendChild(dock);

    this.dockEl = dock;
    this.toggleBtn = toggleBtn;
    this.updateToggleVisual(this.sound.isBgmPlaying());

    const unsubBgm = this.sound.onBgmStateChange((playing) => {
      this.updateToggleVisual(playing);
    });

    const onToggle = (): void => {
      void this.sound.toggleBgm();
    };
    const onVolumeInput = (): void => {
      this.sound.setBgmVolume(Number(slider.value));
      this.syncSliderFill(slider);
    };
    const onSliderPointerDown = (): void => {
      this.isDragging = true;
      this.show();
    };
    const onWindowPointerUp = (): void => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.scheduleHide(HOVER_LEAVE_HIDE_DELAY_MS);
    };
    const onPointerEnter = (): void => {
      this.isHovered = true;
      this.show();
    };
    const onPointerLeave = (): void => {
      this.isHovered = false;
      this.scheduleHide(HOVER_LEAVE_HIDE_DELAY_MS);
    };
    const onFocusIn = (): void => {
      this.isFocused = true;
      this.show();
    };
    const onFocusOut = (event: FocusEvent): void => {
      const next = event.relatedTarget as Node | null;
      if (next && dock.contains(next)) return;
      this.isFocused = false;
      this.scheduleHide(HOVER_LEAVE_HIDE_DELAY_MS);
    };

    toggleBtn.addEventListener('click', onToggle);
    slider.addEventListener('input', onVolumeInput);
    slider.addEventListener('pointerdown', onSliderPointerDown);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);
    dock.addEventListener('pointerenter', onPointerEnter);
    dock.addEventListener('pointerleave', onPointerLeave);
    dock.addEventListener('focusin', onFocusIn);
    dock.addEventListener('focusout', onFocusOut);

    this.cleanupFns = [
      unsubBgm,
      () => toggleBtn.removeEventListener('click', onToggle),
      () => slider.removeEventListener('input', onVolumeInput),
      () => slider.removeEventListener('pointerdown', onSliderPointerDown),
      () => window.removeEventListener('pointerup', onWindowPointerUp),
      () => window.removeEventListener('pointercancel', onWindowPointerUp),
      () => dock.removeEventListener('pointerenter', onPointerEnter),
      () => dock.removeEventListener('pointerleave', onPointerLeave),
      () => dock.removeEventListener('focusin', onFocusIn),
      () => dock.removeEventListener('focusout', onFocusOut),
    ];

    this.scheduleHide(INITIAL_HIDE_DELAY_MS);
  }

  /** Reveal the music bar and cancel any pending auto-hide timer. */
  show(): void {
    this.clearHideTimer();
    this.dockEl?.classList.add('is-visible');
  }

  /** Unmount listeners and clear timers. */
  unmount(): void {
    this.clearHideTimer();
    for (const fn of this.cleanupFns) {
      fn();
    }
    this.cleanupFns = [];
    this.dockEl = null;
    this.toggleBtn = null;
  }

  private scheduleHide(delayMs: number): void {
    this.clearHideTimer();
    if (this.isHovered || this.isDragging || this.isFocused) {
      return;
    }
    this.hideTimer = window.setTimeout(() => {
      if (!this.isHovered && !this.isDragging && !this.isFocused) {
        this.dockEl?.classList.remove('is-visible');
      }
    }, delayMs);
  }

  private clearHideTimer(): void {
    if (this.hideTimer !== null) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
  }

  private updateToggleVisual(playing: boolean): void {
    if (!this.toggleBtn) return;
    this.toggleBtn.innerHTML = playing ? PAUSE_ICON : PLAY_ICON;
    const label = playing ? 'Pause music' : 'Resume music';
    this.toggleBtn.setAttribute('aria-label', label);
    this.toggleBtn.title = label;
  }

  private syncSliderFill(slider: HTMLInputElement): void {
    const pct = Math.round(Number(slider.value) * 100);
    slider.style.setProperty('--vol', `${pct}%`);
  }
}
