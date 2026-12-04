import { SoundEngine } from '../audio/soundEngine.ts';
import { Scene } from '../core/stateMachine.ts';
import { BackgroundVideo } from '../ui/backgroundVideo.ts';
import { MusicBar } from '../ui/musicBar.ts';
import { TeaserStage } from '../ui/teaserStage.ts';
import { WaveCanvas } from '../visuals/waveCanvas.ts';

const TEASER_DELAY_MS = 10_000;
const VIDEO_START_BGM_SEC = 33;

interface SocialLinkConfig {
  href: string;
  label: string;
  svg: string;
}

const SOCIAL_LINKS: SocialLinkConfig[] = [
  {
    href: 'https://www.instagram.com/nayth.exe/',
    label: 'Instagram (@nayth.exe)',
    svg: `
      <svg class="wip-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
        <circle cx="12" cy="12" r="4.2" />
        <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    `,
  },
  {
    href: 'https://github.com/Squid-Nayth',
    label: 'GitHub (Squid-Nayth)',
    svg: `
      <svg class="wip-action-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
      </svg>
    `,
  },
];

function createSocialLink({ href, label, svg }: SocialLinkConfig): HTMLAnchorElement {
  const link = document.createElement('a');
  link.className = 'wip-circle-action';
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', label);
  link.title = label;
  link.innerHTML = svg;
  return link;
}

/**
 * Post-startup screen displaying plain "Work In Progress" text over the same
 * pale-lavender white background as the PSP logo reveal, with a circular
 * bottom-left refresh icon button and bottom-right social links.
 */
export class WipScene implements Scene {
  readonly id = 'wip' as const;
  private readonly wave: WaveCanvas;
  private readonly sound: SoundEngine;
  private readonly onReplay: () => void;
  private readonly musicBar: MusicBar;
  private readonly teaserStage = new TeaserStage();
  private readonly bgVideo = new BackgroundVideo();
  private cleanupListeners: (() => void) | null = null;
  private bgmDelayTimer: number | null = null;
  private teaserTimer: number | null = null;
  private teaserCleanupTimer: number | null = null;
  private removeStartupWait: (() => void) | null = null;
  private removeBgmReach: (() => void) | null = null;
  private rootContainer: HTMLElement | null = null;
  private active = false;
  private videoStarted = false;

  /** Create the Work In Progress scene. */
  constructor(wave: WaveCanvas, sound: SoundEngine, onReplay: () => void) {
    this.wave = wave;
    this.sound = sound;
    this.onReplay = onReplay;
    this.musicBar = new MusicBar(sound, 'UMD - Trashii & Zorrovian');
  }

  /** Render the "Work In Progress" text, replay button, social links, and music bar. */
  mount(container: HTMLElement): void {
    this.active = true;
    this.videoStarted = false;
    this.rootContainer = container;
    container.classList.remove('is-teaser', 'is-video-bg');
    this.wave.setMode('light');

    const centerLayer = document.createElement('div');
    centerLayer.className = 'wip-center-layer';

    const text = document.createElement('p');
    text.className = 'wip-text';
    text.textContent = 'Work In Progress';
    centerLayer.appendChild(text);

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'wip-circle-action wip-refresh-btn';
    replayBtn.setAttribute('aria-label', 'Replay startup jingle');
    replayBtn.title = 'Replay intro (R)';
    replayBtn.innerHTML = `
      <svg class="wip-action-icon wip-refresh-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 12a9 9 0 1 1-2.64-6.36" />
        <polyline points="21 3 21 9 15 9" />
      </svg>
    `;

    const socialNav = document.createElement('nav');
    socialNav.className = 'wip-social-links';
    socialNav.setAttribute('aria-label', 'Social links');
    for (const item of SOCIAL_LINKS) {
      socialNav.appendChild(createSocialLink(item));
    }

    container.appendChild(centerLayer);
    container.appendChild(replayBtn);
    container.appendChild(socialNav);

    replayBtn.addEventListener('click', this.onReplay);

    const handleKey = (event: KeyboardEvent): void => {
      if (!event.repeat && event.key.toLowerCase() === 'r') {
        this.onReplay();
      }
    };

    window.addEventListener('keydown', handleKey);
    this.cleanupListeners = () => {
      window.removeEventListener('keydown', handleKey);
      replayBtn.removeEventListener('click', this.onReplay);
    };

    this.startMusicAfterJingle(container);
    this.teaserTimer = window.setTimeout(() => {
      if (!this.active || this.videoStarted) return;
      this.wave.setMode('teaser');
      this.teaserStage.mount(container);
      this.bgVideo.mount(container);
      container.classList.add('is-teaser');
    }, TEASER_DELAY_MS);
  }

  /** Clean up keyboard, button, teaser, video, and music bar resources on exit. */
  unmount(): void {
    this.active = false;
    this.videoStarted = false;
    if (this.bgmDelayTimer !== null) {
      window.clearTimeout(this.bgmDelayTimer);
      this.bgmDelayTimer = null;
    }
    if (this.teaserTimer !== null) {
      window.clearTimeout(this.teaserTimer);
      this.teaserTimer = null;
    }
    if (this.teaserCleanupTimer !== null) {
      window.clearTimeout(this.teaserCleanupTimer);
      this.teaserCleanupTimer = null;
    }
    this.removeStartupWait?.();
    this.removeStartupWait = null;
    this.removeBgmReach?.();
    this.removeBgmReach = null;
    this.bgVideo.unmount();
    this.teaserStage.unmount();
    this.rootContainer?.classList.remove('is-teaser', 'is-video-bg');
    this.rootContainer = null;
    this.musicBar.unmount();
    this.sound.stopBgm();
    this.cleanupListeners?.();
    this.cleanupListeners = null;
  }

  private startMusicAfterJingle(container: HTMLElement): void {
    let started = false;
    const launch = (): void => {
      if (started || !this.active) return;
      started = true;
      if (this.bgmDelayTimer !== null) {
        window.clearTimeout(this.bgmDelayTimer);
        this.bgmDelayTimer = null;
      }
      this.removeStartupWait?.();
      this.removeStartupWait = null;

      void this.sound.startBgm();
      this.musicBar.mount(container);

      this.removeBgmReach = this.sound.onBgmTimeReach(VIDEO_START_BGM_SEC, () => {
        this.activateBackgroundVideo(container);
      });
    };

    if (this.sound.isStartupPlaying()) {
      this.removeStartupWait = this.sound.onStartupEnded(launch);
      this.bgmDelayTimer = window.setTimeout(launch, 750);
    } else {
      launch();
    }
  }

  private activateBackgroundVideo(container: HTMLElement): void {
    if (!this.active || this.videoStarted) {
      return;
    }
    this.videoStarted = true;
    if (this.teaserTimer !== null) {
      window.clearTimeout(this.teaserTimer);
      this.teaserTimer = null;
    }

    container.classList.add('is-teaser', 'is-video-bg');

    if (!container.querySelector('.wip-bg-video-layer')) {
      this.bgVideo.mount(container);
    }
    void this.bgVideo.showAndPlay();

    this.teaserCleanupTimer = window.setTimeout(() => {
      if (!this.active) return;
      this.teaserStage.unmount();
      this.wave.setMode('black');
    }, 1500);
  }
}
