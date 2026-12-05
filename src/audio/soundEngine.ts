import startupMediaUrl from '../../assets/PSP Startup Sound.mp4?url';
import bgmMediaUrl from '../../assets/UMD - Trashiii & Zorrovian [Official Visualiser].mp3?url';

export const STARTUP_DURATION_SEC = 9.683;
const DEFAULT_BGM_VOLUME = 0.55;

/**
 * Manages the PSP startup jingle (master clock for IntroScene) and
 * looping background music playback with volume and pause/resume controls.
 */
export class SoundEngine {
  private readonly media: HTMLVideoElement;
  private readonly bgm: HTMLAudioElement;
  private context: AudioContext | null = null;
  private fallbackStartMs: number | null = null;
  private bgmPrimed = false;
  private bgmActive = false;
  private bgmListeners = new Set<(playing: boolean) => void>();

  /** Preload the startup MP4 and background MP3 media elements. */
  constructor() {
    this.media = document.createElement('video');
    this.media.src = startupMediaUrl;
    this.media.preload = 'auto';
    this.media.playsInline = true;
    this.media.disablePictureInPicture = true;
    this.media.disableRemotePlayback = true;
    this.media.muted = false;
    this.media.volume = 1;
    this.media.setAttribute('aria-hidden', 'true');
    Object.assign(this.media.style, {
      position: 'fixed',
      width: '1px',
      height: '1px',
      opacity: '0',
      pointerEvents: 'none',
      left: '-9999px',
      top: '-9999px',
    });
    document.body.appendChild(this.media);

    this.bgm = new Audio(bgmMediaUrl);
    this.bgm.preload = 'auto';
    this.bgm.loop = true;
    this.bgm.volume = DEFAULT_BGM_VOLUME;
    this.bgm.addEventListener('play', () => this.emitBgmState(true));
    this.bgm.addEventListener('pause', () => this.emitBgmState(false));
  }

  /** Lazily unlock the Web Audio API context for future XMB UI sound effects. */
  async unlock(): Promise<void> {
    if (!this.context) {
      this.context = new AudioContext();
    }
    if (this.context.state === 'suspended') {
      await this.context.resume();
    }
  }

  /**
   * Start the startup jingle from the beginning and prime BGM for later playback.
   * Must be invoked inside a user gesture to ensure unmuted audio playback.
   */
  async playStartupJingle(): Promise<void> {
    this.stopBgm();
    this.primeBgm();
    this.fallbackStartMs = null;
    if (this.media.readyState > 0) {
      this.media.currentTime = 0;
    }

    try {
      await this.media.play();
    } catch (err) {
      console.warn('Startup jingle playback failed, falling back to timer:', err);
      // Fallback to high-resolution timer if media playback is blocked/unavailable.
      this.fallbackStartMs = performance.now();
    }
  }

  /** Stop and rewind the startup jingle. */
  stopStartupJingle(): void {
    this.media.pause();
    if (this.media.readyState > 0) {
      this.media.currentTime = 0;
    }
    this.fallbackStartMs = null;
  }

  /** Return the current playback timestamp in seconds for visual synchronization. */
  getStartupTimeSeconds(): number {
    if (this.fallbackStartMs !== null) {
      return Math.min((performance.now() - this.fallbackStartMs) / 1000, STARTUP_DURATION_SEC);
    }
    if (this.media.ended && !this.media.seeking && this.media.currentTime > 1) {
      return this.getStartupDurationSeconds();
    }
    return this.media.currentTime;
  }

  /** Return known duration of the startup jingle in seconds. */
  getStartupDurationSeconds(): number {
    const d = this.media.duration;
    return Number.isFinite(d) && d > 0 ? d : STARTUP_DURATION_SEC;
  }

  /** Return true if the startup MP4 is still actively playing. */
  isStartupPlaying(): boolean {
    return !this.media.paused && !this.media.ended;
  }

  /** Register a listener fired once when the MP4 track reaches its end. */
  onStartupEnded(handler: () => void): () => void {
    const onEnded = (): void => handler();
    this.media.addEventListener('ended', onEnded, { once: true });
    return () => this.media.removeEventListener('ended', onEnded);
  }

  /** Start background music from the beginning on loop. */
  async startBgm(): Promise<void> {
    this.bgmActive = true;
    this.bgm.muted = false;
    if (this.bgm.readyState > 0) {
      this.bgm.currentTime = 0;
    }
    try {
      await this.bgm.play();
    } catch (err) {
      console.warn('Background music playback failed:', err);
      this.emitBgmState(false);
    }
  }

  /** Toggle background music between playing and paused. */
  async toggleBgm(): Promise<boolean> {
    if (this.isBgmPlaying()) {
      this.bgm.pause();
      return false;
    }
    this.bgmActive = true;
    this.bgm.muted = false;
    try {
      await this.bgm.play();
      return true;
    } catch {
      return false;
    }
  }

  /** Stop and rewind background music. */
  stopBgm(): void {
    this.bgmActive = false;
    this.bgm.pause();
    if (this.bgm.readyState > 0) {
      this.bgm.currentTime = 0;
    }
  }

  /** Set background music volume in range [0, 1]. */
  setBgmVolume(volume: number): void {
    this.bgm.volume = Math.max(0, Math.min(1, volume));
  }

  /** Return current background music volume in range [0, 1]. */
  getBgmVolume(): number {
    return this.bgm.volume;
  }

  /** Return whether background music is currently playing. */
  isBgmPlaying(): boolean {
    return !this.bgm.paused;
  }

  /** Return current playback time of the background music in seconds. */
  getBgmTimeSeconds(): number {
    return this.bgm.currentTime;
  }

  /**
   * Invoke handler once when background music playback reaches targetSeconds.
   */
  onBgmTimeReach(targetSeconds: number, handler: () => void): () => void {
    if (this.bgm.currentTime >= targetSeconds) {
      handler();
      return () => {};
    }
    let fired = false;
    const check = (): void => {
      if (fired || this.bgm.currentTime < targetSeconds) {
        return;
      }
      fired = true;
      this.bgm.removeEventListener('timeupdate', check);
      handler();
    };
    this.bgm.addEventListener('timeupdate', check);
    return () => this.bgm.removeEventListener('timeupdate', check);
  }

  /** Subscribe to background music play/pause updates. */
  onBgmStateChange(listener: (playing: boolean) => void): () => void {
    this.bgmListeners.add(listener);
    return () => this.bgmListeners.delete(listener);
  }

  private primeBgm(): void {
    if (this.bgmPrimed) {
      return;
    }
    this.bgmPrimed = true;
    this.bgm.muted = true;
    this.bgm
      .play()
      .then(() => {
        if (!this.bgmActive) {
          this.bgm.pause();
          if (this.bgm.readyState > 0) {
            this.bgm.currentTime = 0;
          }
        }
        this.bgm.muted = false;
      })
      .catch(() => {
        this.bgmPrimed = false;
        this.bgm.muted = false;
      });
  }

  private emitBgmState(playing: boolean): void {
    for (const listener of this.bgmListeners) {
      listener(playing);
    }
  }
}
