import bgVideoUrl from '../../assets/15 PSP Games That Still Impress Over 20 Years Later.mp4?url';

/**
 * Renders the muted PSP gameplay showcase video in the background of the page,
 * explicitly disabling Picture-in-Picture and remote playback across tab switches.
 */
export class BackgroundVideo {
  private layerEl: HTMLElement | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private active = false;
  private cleanupFns: Array<() => void> = [];

  /**
   * Create and mount the hidden/preloading video layer so buffering can begin
   * ahead of the 33-second reveal cue.
   */
  mount(container: HTMLElement): void {
    const layer = document.createElement('div');
    layer.className = 'wip-bg-video-layer';
    layer.setAttribute('aria-hidden', 'true');

    const video = document.createElement('video');
    video.className = 'wip-bg-video';
    video.src = bgVideoUrl;
    video.preload = 'auto';
    video.loop = true;
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    video.playsInline = true;
    video.controls = false;
    video.tabIndex = -1;
    video.disablePictureInPicture = true;
    video.disableRemotePlayback = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('disablepictureinpicture', '');
    video.setAttribute('disableremoteplayback', '');
    video.setAttribute('aria-hidden', 'true');

    const scrim = document.createElement('div');
    scrim.className = 'wip-bg-video-scrim';

    layer.appendChild(video);
    layer.appendChild(scrim);
    container.prepend(layer);

    const preventPip = (): void => {
      if (document.pictureInPictureElement === video) {
        void document.exitPictureInPicture().catch(() => {});
      }
    };

    const handleVisibility = (): void => {
      if (document.visibilityState === 'visible' && this.active && video.paused) {
        void video.play().catch(() => {});
      }
    };

    video.addEventListener('enterpictureinpicture', preventPip);
    document.addEventListener('visibilitychange', handleVisibility);

    this.cleanupFns = [
      () => video.removeEventListener('enterpictureinpicture', preventPip),
      () => document.removeEventListener('visibilitychange', handleVisibility),
    ];

    this.layerEl = layer;
    this.videoEl = video;
  }

  /** Start muted playback and fade the background video layer into view. */
  async showAndPlay(): Promise<void> {
    if (!this.videoEl || !this.layerEl || this.active) {
      return;
    }
    this.active = true;
    this.videoEl.muted = true;
    this.videoEl.volume = 0;

    try {
      await this.videoEl.play();
    } catch {
      // Ignore transient playback rejection; visibility handler retries when active.
    }

    window.requestAnimationFrame(() => {
      this.layerEl?.classList.add('is-visible');
    });
  }

  /** Pause, detach listeners, and remove the video element from the DOM. */
  unmount(): void {
    this.active = false;
    for (const fn of this.cleanupFns) {
      fn();
    }
    this.cleanupFns = [];

    if (this.videoEl) {
      if (document.pictureInPictureElement === this.videoEl) {
        void document.exitPictureInPicture().catch(() => {});
      }
      this.videoEl.pause();
      this.videoEl.removeAttribute('src');
      this.videoEl.load();
      this.videoEl = null;
    }

    this.layerEl?.remove();
    this.layerEl = null;
  }
}
