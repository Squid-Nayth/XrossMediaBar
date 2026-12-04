export type SceneId = 'headphone' | 'desktopOnly' | 'boot' | 'intro' | 'wip' | 'xmb';

export interface Scene {
  readonly id: SceneId;
  mount(container: HTMLElement): void;
  unmount(): void;
}

export class SceneManager {
  private current: Scene | null = null;
  private readonly container: HTMLElement;
  private readonly scenes = new Map<SceneId, Scene>();

  /** Create a scene manager bound to a root DOM container. */
  constructor(container: HTMLElement) {
    this.container = container;
  }

  /** Register a scene instance by its identifier. */
  register(scene: Scene): void {
    this.scenes.set(scene.id, scene);
  }

  /** Return the identifier of the currently mounted scene, if any. */
  getCurrentId(): SceneId | null {
    return this.current?.id ?? null;
  }

  /** Transition cleanly from the active scene to the target scene. */
  goTo(id: SceneId): void {
    const next = this.scenes.get(id);
    if (!next) {
      throw new Error(`Unknown scene: ${id}`);
    }

    this.current?.unmount();
    this.container.innerHTML = '';
    this.current = next;
    this.current.mount(this.container);
  }
}
