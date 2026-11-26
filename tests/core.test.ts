import { describe, expect, it } from 'vitest';
import { settleRun } from '../src/core/economy';
import { tri } from '../src/core/math';
import { flightMods, isAtRest, stepBody, type Body } from '../src/core/physics';
import {
  applyRun,
  buy,
  freshProgress,
  isUnlocked,
  parseProgress,
  priceOf,
  selectLauncher,
  serializeProgress,
  type Progress,
} from '../src/core/progress';
import { createRng } from '../src/core/rng';
import { createRun, launchVelocity, stepRun, type Run, type RunEvent } from '../src/core/run';
import { DEFAULT_TUNING as T } from '../src/core/tuning';

const STEP = 1 / 60;
const idle = { act: false, glide: false };
const press = { act: true, glide: false };

function withProgress(over: Partial<Progress>): Progress {
  return { ...freshProgress(), ...over };
}

/** Plays a run until it ends, pressing at the given times (s). */
function playRun(p: Progress, pressAt: number[], maxSeconds = 300): { run: Run; events: RunEvent[] } {
  const run = createRun(p, T);
  const events: RunEvent[] = [];
  const presses = [...pressAt];
  for (let i = 0; i < maxSeconds / STEP && run.phase !== 'end'; i++) {
    const now = i * STEP;
    const act = presses.length > 0 && now >= (presses[0] as number);
    if (act) presses.shift();
    events.push(...stepRun(run, STEP, act ? press : idle, p, T));
  }
  return { run, events };
}

describe('math and rng', () => {
  it('tri goes 0 → 1 → 0', () => {
    expect(tri(0)).toBe(0);
    expect(tri(0.5)).toBeCloseTo(0.5);
    expect(tri(1)).toBe(1);
    expect(tri(2)).toBe(0);
    expect(tri(3.5)).toBeCloseTo(0.5);
  });

  it('the rng repeats for the same seed and stays in range', () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 100; i++) {
      const x = a.next();
      expect(x).toBe(b.next());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
    const r = createRng(7);
    for (let i = 0; i < 100; i++) {
      const n = r.int(3, 6);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(6);
    }
  });
});

describe('physics', () => {
  const mods = flightMods(T, 0, 0, false);

  it('bounces off the ground, losing speed', () => {
    const b: Body = { x: 0, y: 0.1, vx: 10, vy: -20 };
    const impact = stepBody(b, STEP, T, mods);
    expect(impact).not.toBeNull();
    expect(b.y).toBe(0);
    expect(b.vy).toBeGreaterThan(0);
    expect(b.vy).toBeLessThan(20);
    expect(b.vx).toBeLessThan(10);
  });

  it('slides then stops when too slow to bounce', () => {
    const b: Body = { x: 0, y: 0, vx: 5, vy: -1 };
    for (let i = 0; i < 600 && !isAtRest(b, T); i++) stepBody(b, STEP, T, mods);
    expect(isAtRest(b, T)).toBe(true);
    expect(b.x).toBeGreaterThan(0);
  });

  it('the cape lowers drag and the helmet raises the bounce', () => {
    const better = flightMods(T, 4, 4, false);
    expect(better.drag).toBeLessThan(mods.drag);
    expect(better.restitution).toBeGreaterThan(mods.restitution);
    expect(flightMods(T, 0, 99, false).restitution).toBe(T.maxRestitution);
  });

  it('gliding falls slowly', () => {
    const free: Body = { x: 0, y: 50, vx: 10, vy: -10 };
    const glide: Body = { ...free };
    for (let i = 0; i < 60; i++) {
      stepBody(free, STEP, T, mods);
      stepBody(glide, STEP, T, flightMods(T, 0, 0, true));
    }
    expect(glide.y).toBeGreaterThan(free.y);
  });
});

describe('launch', () => {
  it('a fuller gauge throws faster, PARFAIT adds a bonus', () => {
    const weak = launchVelocity('bat', 0.2, 34, 0, T);
    const strong = launchVelocity('bat', 0.85, 34, 0, T);
    const perfect = launchVelocity('bat', 0.95, 34, 0, T);
    expect(strong.speed).toBeGreaterThan(weak.speed);
    expect(perfect.perfect).toBe(true);
    expect(strong.perfect).toBe(false);
    expect(perfect.speed).toBeCloseTo(T.batSpeed * (T.powerFloor + (1 - T.powerFloor) * 0.95) * T.perfectBonus);
  });

  it('Gros bras adds launch speed', () => {
    expect(launchVelocity('bat', 0.5, 34, 3, T).speed).toBeGreaterThan(launchVelocity('bat', 0.5, 34, 0, T).speed);
  });
});

describe('a whole run', () => {
  it('the bat takes one press, flies, bounces, stops and pays', () => {
    const p = freshProgress();
    const { run, events } = playRun(p, [T.gaugePeriod / 2]); // press at the top of the gauge
    expect(run.phase).toBe('end');
    expect(events.some((e) => e.type === 'launch' && e.perfect)).toBe(true);
    expect(events.some((e) => e.type === 'bounce')).toBe(true);
    const end = events.find((e) => e.type === 'end');
    expect(end?.type === 'end' && end.result.distance).toBeGreaterThan(30);
    expect(end?.type === 'end' && end.result.total).toBeGreaterThan(0);
  });

  it('golf takes two presses: angle then power', () => {
    const p = withProgress({ record: T.golfUnlock, launcher: 'golf', runs: 1 });
    const run = createRun(p, T);
    stepRun(run, STEP, press, p, T);
    expect(run.phase).toBe('aim');
    expect(run.aimStep).toBe(1);
    stepRun(run, STEP, press, p, T);
    expect(run.phase).toBe('swing');
  });

  it('a locked launcher falls back to the bat', () => {
    expect(createRun(withProgress({ launcher: 'cannon' }), T).launcher).toBe('bat');
  });

  it('the same presses give the same distance (deterministic)', () => {
    const p = freshProgress();
    const a = playRun(p, [0.4]).run.body.x;
    const b = playRun(p, [0.4]).run.body.x;
    expect(a).toBe(b);
  });

  it('confetti shots are spent in flight and push forwards', () => {
    const p = withProgress({ levels: { ...freshProgress().levels, gun: 2 } });
    const plain = playRun(freshProgress(), [0.55]).run.body.x;
    const { run, events } = playRun(p, [0.55, 1.2, 1.8]);
    expect(events.filter((e) => e.type === 'charge')).toHaveLength(2);
    expect(run.charges).toBe(0);
    expect(run.body.x).toBeGreaterThan(plain);
  });
});

describe('economy', () => {
  it('every run pays for distance and coins', () => {
    const r = settleRun(freshProgress(), { distance: 90.7, coins: 3, crossedFinish: false, hardLandings: 0 }, T);
    expect(r.distance).toBe(90);
    expect(r.distancePay).toBe(45);
    expect(r.coinPay).toBe(15);
    expect(r.recordPay).toBe(0); // no record bonus on the very first run
    expect(r.total).toBe(60);
  });

  it('beating the record pays a bonus for the extra metres and lists unlocks', () => {
    const before = withProgress({ record: 250, runs: 3 });
    const r = settleRun(before, { distance: 350, coins: 0, crossedFinish: false, hardLandings: 0 }, T);
    expect(r.isRecord).toBe(true);
    expect(r.recordPay).toBe(Math.floor(100 * T.recordBonus));
    expect(r.unlocks).toEqual(['Club de golf']);
  });

  it('a worse run still pays, without a bonus', () => {
    const r = settleRun(withProgress({ record: 500, runs: 5 }), { distance: 100, coins: 0, crossedFinish: false, hardLandings: 0 }, T);
    expect(r.isRecord).toBe(false);
    expect(r.total).toBe(50);
  });
});

describe('progress and market', () => {
  it('buying spends money, raises the level and the next price', () => {
    const p = withProgress({ money: 1000 });
    const price = priceOf(p, 'power', T);
    const out = buy(p, 'power', T);
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.progress.money).toBe(1000 - price);
    expect(out.progress.levels.power).toBe(1);
    expect(priceOf(out.progress, 'power', T)).toBeGreaterThan(price);
    expect(p.levels.power).toBe(0); // the old progress is left untouched
  });

  it('refuses when too poor or at max level', () => {
    expect(buy(withProgress({ money: 0 }), 'gun', T)).toEqual({ ok: false, reason: 'too-poor' });
    const maxed = withProgress({ money: 1e9, levels: { ...freshProgress().levels, gun: T.maxLevel } });
    expect(buy(maxed, 'gun', T)).toEqual({ ok: false, reason: 'max-level' });
  });

  it('launchers unlock with the record', () => {
    const p = withProgress({ record: 400 });
    expect(isUnlocked(p, 'golf', T)).toBe(true);
    expect(isUnlocked(p, 'cannon', T)).toBe(false);
    expect(selectLauncher(p, 'cannon', T).launcher).toBe('bat');
    expect(selectLauncher(p, 'golf', T).launcher).toBe('golf');
  });

  it('applying a run adds money, record, runs and bumps', () => {
    const r = settleRun(freshProgress(), { distance: 120, coins: 2, crossedFinish: false, hardLandings: 1 }, T);
    const p = applyRun(freshProgress(), r);
    expect(p).toMatchObject({ money: r.total, record: 120, runs: 1, bumps: 1 });
  });

  it('a save round-trips, and a broken save falls back to defaults', () => {
    const p = withProgress({ money: 123, record: 456, runs: 7, launcher: 'golf', levels: { ...freshProgress().levels, cape: 2 } });
    expect(parseProgress(serializeProgress(p))).toEqual(p);
    expect(parseProgress(null)).toEqual(freshProgress());
    expect(parseProgress('not json')).toEqual(freshProgress());
    expect(parseProgress('{"money": -5, "launcher": "rocket", "levels": {"cape": "x", "gun": 3}}')).toEqual(
      withProgress({ levels: { ...freshProgress().levels, gun: 3 } }),
    );
  });
});
