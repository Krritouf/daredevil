/**
 * Fixed-step simulation: the game always advances by the same dt, whatever the frame rate,
 * so physics is reproducible and testable. Rendering happens once per frame.
 */
export class FixedStepper {
  private acc = 0;

  constructor(
    readonly step: number,
    /** Longest frame time taken into account, so a stall does not trigger a burst of steps. */
    readonly maxFrame = 0.25,
  ) {}

  /** Runs as many steps as the elapsed time allows. Returns the leftover share of a step (0..1). */
  advance(elapsed: number, onStep: (dt: number) => void): number {
    this.acc += Math.min(Math.max(0, elapsed), this.maxFrame);
    while (this.acc >= this.step) {
      onStep(this.step);
      this.acc -= this.step;
    }
    return this.acc / this.step;
  }
}

export interface LoopHandle {
  stop(): void;
}

export function startLoop(
  stepper: FixedStepper,
  onStep: (dt: number) => void,
  onRender: (alpha: number) => void,
  now: () => number = () => performance.now() / 1000,
): LoopHandle {
  let last = now();
  let raf = 0;
  const frame = (): void => {
    const t = now();
    const alpha = stepper.advance(t - last, onStep);
    last = t;
    onRender(alpha);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return { stop: () => cancelAnimationFrame(raf) };
}
