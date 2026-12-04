export interface TimelineCue {
  /** Time offset in milliseconds from sequence start. */
  atMs: number;
  /** Callback executed when the cue timestamp is reached. */
  run: () => void;
}

/** Schedule ordered cues relative to a single start time with clean cancellation. */
export class Timeline {
  private timers: number[] = [];

  /** Start executing a list of timed cues. */
  play(cues: TimelineCue[]): void {
    this.stop();
    for (const cue of cues) {
      const id = window.setTimeout(cue.run, cue.atMs);
      this.timers.push(id);
    }
  }

  /** Cancel all pending cues. */
  stop(): void {
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];
  }
}
