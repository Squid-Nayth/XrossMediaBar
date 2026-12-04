import { Scene } from '../core/stateMachine.ts';

/** Placeholder scene for the upcoming Cross-Media-Bar (XMB) interface. */
export class XmbScene implements Scene {
  readonly id = 'xmb' as const;

  /** Mount the XMB menu root. */
  mount(container: HTMLElement): void {
    const label = document.createElement('p');
    label.className = 'scene-label';
    label.textContent = 'XrossMediaBar';
    container.appendChild(label);
  }

  /** Clean up XMB listeners and animations. */
  unmount(): void {}
}
