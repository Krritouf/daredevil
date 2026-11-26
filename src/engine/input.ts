/** Keyboard and pointer (mouse and touch), collected between steps and read once per step. */

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface InputFrame {
  /** Key codes pressed since the last step (KeyboardEvent.code). */
  readonly keys: ReadonlySet<string>;
  /** Pointer presses since the last step, in logical coordinates. */
  readonly taps: readonly Point[];
  /** Keys held right now. */
  readonly held: ReadonlySet<string>;
  /** Where the pointer is held down right now, if it is. */
  readonly pointerHeld: Point | null;
}

export class Input {
  private readonly keys = new Set<string>();
  private readonly held = new Set<string>();
  private taps: Point[] = [];
  private pointer: Point | null = null;
  private readonly activePointers = new Set<number>();

  constructor(
    target: HTMLElement,
    private readonly toLogical: (clientX: number, clientY: number) => Point,
  ) {
    window.addEventListener('keydown', (e) => {
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (!e.repeat) this.keys.add(e.code);
      this.held.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => {
      this.held.clear();
      this.activePointers.clear();
      this.pointer = null;
    });
    target.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      target.setPointerCapture(e.pointerId);
      this.activePointers.add(e.pointerId);
      const p = this.toLogical(e.clientX, e.clientY);
      this.taps.push(p);
      this.pointer = p;
    });
    target.addEventListener('pointermove', (e) => {
      if (this.activePointers.has(e.pointerId)) this.pointer = this.toLogical(e.clientX, e.clientY);
    });
    const release = (e: PointerEvent): void => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size === 0) this.pointer = null;
    };
    target.addEventListener('pointerup', release);
    target.addEventListener('pointercancel', release);
    target.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** What happened since the last call. Presses are consumed; held state stays. */
  take(): InputFrame {
    const frame: InputFrame = {
      keys: new Set(this.keys),
      taps: this.taps,
      held: new Set(this.held),
      pointerHeld: this.pointer,
    };
    this.keys.clear();
    this.taps = [];
    return frame;
  }
}

const GAME_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
