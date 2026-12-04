const CHAPTER_DURATION_SEC = 6;
const CHAPTER_COUNT = 4;

const BATTERY_ICON = `
  <svg class="teaser-battery" viewBox="0 0 28 14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
    <rect x="1" y="2" width="22" height="10" rx="1.5" />
    <rect x="23" y="4.5" width="3" height="5" rx="0.8" fill="currentColor" stroke="none" />
    <rect x="4" y="4.5" width="4.5" height="5" fill="currentColor" stroke="none" />
    <rect x="10" y="4.5" width="4.5" height="5" fill="currentColor" stroke="none" />
    <rect x="16" y="4.5" width="4.5" height="5" fill="currentColor" stroke="none" />
  </svg>
`;

const RECOVERY_ITEMS = [
  'Enable USB',
  'Disable USB',
  'Configuration',
  'RECOVERY/EBOOT.PBP',
  'HEN/EBOOT.PBP',
  'CPU Speed',
  'Advanced',
  'Plugins',
  'Exit',
];

function buildVolumeBars(count: number, activeCount: number): string {
  return Array.from({ length: count }, (_, idx) => {
    const active = idx < activeCount ? ' is-filled' : '';
    return `<span class="teaser-vol-bar${active}"></span>`;
  }).join('');
}

/**
 * Animated background trailer previewing upcoming PSP XMB features:
 * 1. Crimson XMB Menu (Game / Saved Data Utility)
 * 2. Home / Quit Game Dialog
 * 3. System Information (6.60 PRO-B10)
 * 4. Custom Firmware Recovery Menu
 */
export class TeaserStage {
  private root: HTMLElement | null = null;
  private chapters: HTMLElement[] = [];
  private recoveryRows: HTMLElement[] = [];
  private quitChoices: HTMLElement[] = [];
  private rafId: number | null = null;
  private startMs = 0;

  /** Mount the teaser background layer into the scene container. */
  mount(container: HTMLElement): void {
    const root = document.createElement('div');
    root.className = 'teaser-stage';
    root.setAttribute('aria-hidden', 'true');

    root.innerHTML = `
      <!-- Chapter 0: Crimson XMB Menu -->
      <section class="teaser-chapter teaser-xmb">
        <div class="teaser-hud">
          <span>26/6 10:21 PM</span>
          ${BATTERY_ICON}
        </div>
        <div class="teaser-xmb-layout">
          <div class="teaser-xmb-row">
            <div class="teaser-xmb-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                <rect x="3" y="4" width="18" height="16" rx="1.5" />
                <line x1="7" y1="4" x2="7" y2="20" />
                <line x1="17" y1="4" x2="17" y2="20" />
              </svg>
            </div>
            <div class="teaser-xmb-icon is-active">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M6.5 7.5C4.5 7.5 3 9.3 2.5 12.2L1.8 16.5C1.5 18 2.6 19 3.9 18.6L7.4 16H16.6L20.1 18.6C21.4 19 22.5 18 22.2 16.5L21.5 12.2C21 9.3 19.5 7.5 17.5 7.5H6.5Z" />
              </svg>
              <span class="teaser-xmb-cat">Game</span>
            </div>
            <div class="teaser-xmb-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                <circle cx="12" cy="12" r="9" />
                <ellipse cx="12" cy="12" rx="4" ry="9" />
                <line x1="3" y1="12" x2="21" y2="12" />
              </svg>
            </div>
            <div class="teaser-xmb-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                <path d="M5 9h14l-1.2 10H6.2L5 9Z" />
                <path d="M9 9V7a3 3 0 0 1 6 0v2" />
              </svg>
            </div>
          </div>
          <div class="teaser-xmb-sublist">
            <div class="teaser-xmb-subitem is-selected">
              <span class="teaser-memstick"></span>
              <span>Saved Data Utility</span>
            </div>
            <div class="teaser-xmb-subitem">
              <span class="teaser-memstick is-solid"></span>
              <span>Memory Stick™</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Chapter 1: Home / Quit Screen -->
      <section class="teaser-chapter teaser-quit">
        <div class="teaser-hud">
          <span>10/17 4:02AM</span>
          ${BATTERY_ICON}
        </div>
        <div class="teaser-quit-box">
          <div class="teaser-quit-rule"></div>
          <p class="teaser-quit-question">Do you want to quit the game?</p>
          <div class="teaser-quit-options">
            <span class="teaser-quit-choice">Yes</span>
            <span class="teaser-quit-choice is-selected">No</span>
          </div>
          <div class="teaser-quit-rule"></div>
        </div>
        <div class="teaser-quit-footer">
          <div class="teaser-vol-row">
            <svg class="teaser-speaker" viewBox="0 0 24 24" fill="currentColor">
              <path d="M4 9v6h4l5 4V5L8 9H4Zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.49 4.49 0 0 0 17.5 12Z" />
            </svg>
            <div class="teaser-vol-bars">${buildVolumeBars(26, 21)}</div>
          </div>
          <div class="teaser-prompts">
            <span>✕ Enter</span>
            <span>○ Back</span>
          </div>
        </div>
      </section>

      <!-- Chapter 2: System Information -->
      <section class="teaser-chapter teaser-sysinfo">
        <div class="teaser-hud">
          <span>7/1 19:49</span>
          ${BATTERY_ICON}
        </div>
        <div class="teaser-sysinfo-table">
          <div class="teaser-sysinfo-row">
            <span class="teaser-sysinfo-key">Logiciel système</span>
            <span class="teaser-sysinfo-val">6.60 PRO-B10</span>
          </div>
          <div class="teaser-sysinfo-row">
            <span class="teaser-sysinfo-key">Pseudo</span>
            <span class="teaser-sysinfo-val">-</span>
          </div>
          <div class="teaser-sysinfo-row">
            <span class="teaser-sysinfo-key">Adresse MAC</span>
            <span class="teaser-sysinfo-val">[ Model: 02g ]</span>
          </div>
        </div>
        <div class="teaser-prompts teaser-sysinfo-back">
          <span>○ Précédent</span>
        </div>
      </section>

      <!-- Chapter 3: Recovery Menu -->
      <section class="teaser-chapter teaser-recovery">
        <header class="teaser-recovery-header">Recovery Menu V0.1</header>
        <ul class="teaser-recovery-list">
          ${RECOVERY_ITEMS.map(
            (item, idx) =>
              `<li class="teaser-recovery-item${idx === 0 ? ' is-selected' : ''}">${item}</li>`
          ).join('')}
        </ul>
      </section>

      <div class="teaser-vignette"></div>
    `;

    container.prepend(root);
    this.root = root;
    this.chapters = Array.from(root.querySelectorAll<HTMLElement>('.teaser-chapter'));
    this.recoveryRows = Array.from(root.querySelectorAll<HTMLElement>('.teaser-recovery-item'));
    this.quitChoices = Array.from(root.querySelectorAll<HTMLElement>('.teaser-quit-choice'));

    this.startMs = performance.now();
    window.requestAnimationFrame(() => {
      this.root?.classList.add('is-active');
    });

    const tick = (): void => {
      this.updateFrame();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  /** Stop animation loop and remove DOM node cleanly. */
  unmount(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.root?.remove();
    this.root = null;
    this.chapters = [];
    this.recoveryRows = [];
    this.quitChoices = [];
  }

  private updateFrame(): void {
    const elapsedSec = (performance.now() - this.startMs) / 1000;
    const cycleSec = elapsedSec % (CHAPTER_DURATION_SEC * CHAPTER_COUNT);
    const activeIndex = Math.floor(cycleSec / CHAPTER_DURATION_SEC);
    const localSec = cycleSec - activeIndex * CHAPTER_DURATION_SEC;

    this.chapters.forEach((chapter, index) => {
      chapter.classList.toggle('is-current', index === activeIndex);
    });

    // Subtle animated cursor toggle in Quit screen (Chapter 1)
    if (activeIndex === 1 && this.quitChoices.length === 2) {
      const selectYes = Math.floor(localSec / 2.2) % 2 === 1;
      this.quitChoices[0].classList.toggle('is-selected', selectYes);
      this.quitChoices[1].classList.toggle('is-selected', !selectYes);
    }

    // Subtle animated menu walk in Recovery Menu (Chapter 3)
    if (activeIndex === 3 && this.recoveryRows.length > 0) {
      const step = Math.floor(localSec / 1.1) % this.recoveryRows.length;
      this.recoveryRows.forEach((row, idx) => {
        row.classList.toggle('is-selected', idx === step);
      });
    }
  }
}
