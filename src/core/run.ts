import { launcher, type LauncherId } from './catalog';
import { settleRun, type RunResult } from './economy';
import { DEG, lerp, tri } from './math';
import { flightMods, isAtRest, stepBody, type Body } from './physics';
import { isUnlocked, type Progress } from './progress';
import type { Tuning } from './tuning';

/**
 * One try, from aiming to the stuntman stopping. Pure game logic: no drawing, no sound, no DOM.
 * The run reports what happened through events, and the shell turns them into sound and effects.
 */

export type Phase = 'aim' | 'swing' | 'fly' | 'end';

export interface RunInput {
  /** A press this step: hit, set the angle, or fire confetti. */
  readonly act: boolean;
  /** Held: glide. */
  readonly glide: boolean;
}

export type RunEvent =
  | { readonly type: 'angle-set'; readonly angle: number }
  | { readonly type: 'swing'; readonly launcher: LauncherId }
  | { readonly type: 'launch'; readonly launcher: LauncherId; readonly speed: number; readonly perfect: boolean }
  | { readonly type: 'bounce'; readonly speed: number; readonly hard: boolean }
  | { readonly type: 'charge' }
  | { readonly type: 'charge-empty' }
  | { readonly type: 'finish' }
  | { readonly type: 'end'; readonly result: RunResult };

export interface Run {
  phase: Phase;
  readonly launcher: LauncherId;
  /** 0: waiting for the first press. 1: angle set, waiting for the power press (golf, cannon). */
  aimStep: 0 | 1;
  /** Time since the current gauge started moving. */
  gaugeT: number;
  /** Launch angle in degrees, once set. */
  angle: number;
  /** Gauge value 0..1 at the press. */
  power: number;
  perfect: boolean;
  swingT: number;
  readonly body: Body;
  time: number;
  charges: number;
  glideFuel: number;
  gliding: boolean;
  bounces: number;
  hardLandings: number;
  coins: number;
  crossedFinish: boolean;
  result: RunResult | null;
}

export function createRun(p: Progress, t: Tuning): Run {
  const id = isUnlocked(p, p.launcher, t) ? p.launcher : 'bat';
  return {
    phase: 'aim',
    launcher: id,
    aimStep: 0,
    gaugeT: 0,
    angle: t.batAngle,
    power: 0,
    perfect: false,
    swingT: 0,
    body: { x: 0, y: 1, vx: 0, vy: 0 },
    time: 0,
    charges: p.levels.gun * t.gunPer,
    glideFuel: p.levels.glider * t.gliderPer,
    gliding: false,
    bounces: 0,
    hardLandings: 0,
    coins: 0,
    crossedFinish: false,
    result: null,
  };
}

/** The power gauge right now, 0..1. */
export const gaugeNow = (r: Run, t: Tuning): number => tri(r.gaugeT / (t.gaugePeriod / 2));
/** The angle needle right now, in degrees. */
export const needleNow = (r: Run, t: Tuning): number =>
  lerp(t.angleMin, t.angleMax, tri(r.gaugeT / (t.anglePeriod / 2)));

export interface LaunchVelocity {
  readonly vx: number;
  readonly vy: number;
  readonly speed: number;
  readonly perfect: boolean;
}

export function launchVelocity(
  id: LauncherId,
  power: number,
  angleDeg: number,
  powerLevel: number,
  t: Tuning,
): LaunchVelocity {
  const perfect = power >= t.sweetSpot;
  let speed = launcher(id).speed(t) * lerp(t.powerFloor, 1, power) * (1 + powerLevel * t.powerPer);
  if (perfect) speed *= t.perfectBonus;
  const a = angleDeg * DEG;
  return { vx: speed * Math.cos(a), vy: speed * Math.sin(a), speed, perfect };
}

export function stepRun(r: Run, dt: number, input: RunInput, p: Progress, t: Tuning): RunEvent[] {
  const events: RunEvent[] = [];
  r.time += dt;
  switch (r.phase) {
    case 'aim':
      stepAim(r, dt, input, t, events);
      break;
    case 'swing':
      r.swingT += dt;
      if (r.swingT >= (r.launcher === 'cannon' ? t.cannonDelay : t.swingDelay)) launch(r, p, t, events);
      break;
    case 'fly':
      stepFly(r, dt, input, p, t, events);
      break;
    case 'end':
      break;
  }
  return events;
}

function stepAim(r: Run, dt: number, input: RunInput, t: Tuning, events: RunEvent[]): void {
  r.gaugeT += dt;
  if (!input.act) return;
  if (launcher(r.launcher).aimsAngle && r.aimStep === 0) {
    r.angle = needleNow(r, t);
    r.aimStep = 1;
    r.gaugeT = 0;
    events.push({ type: 'angle-set', angle: r.angle });
    return;
  }
  r.power = gaugeNow(r, t);
  if (r.launcher === 'bat') r.angle = t.batAngle + (r.power - 0.5) * t.batAngleSpread;
  r.phase = 'swing';
  r.swingT = 0;
  events.push({ type: 'swing', launcher: r.launcher });
}

function launch(r: Run, p: Progress, t: Tuning, events: RunEvent[]): void {
  const v = launchVelocity(r.launcher, r.power, r.angle, p.levels.power, t);
  r.perfect = v.perfect;
  r.body.vx = v.vx;
  r.body.vy = v.vy;
  if (r.launcher === 'cannon') {
    r.body.x = 1.5;
    r.body.y = 2.2;
  }
  r.phase = 'fly';
  events.push({ type: 'launch', launcher: r.launcher, speed: v.speed, perfect: v.perfect });
}

function stepFly(r: Run, dt: number, input: RunInput, p: Progress, t: Tuning, events: RunEvent[]): void {
  const b = r.body;
  if (input.act) {
    if (r.charges > 0) {
      r.charges--;
      b.vx += t.chargeKickX;
      b.vy = Math.max(b.vy, 0) + t.chargeKickY;
      events.push({ type: 'charge' });
    } else if (p.levels.gun > 0) {
      events.push({ type: 'charge-empty' });
    }
  }
  r.gliding = input.glide && r.glideFuel > 0 && b.vy < 0 && b.y > t.glideMinHeight;
  if (r.gliding) r.glideFuel = Math.max(0, r.glideFuel - dt);

  const impact = stepBody(b, dt, t, flightMods(t, p.levels.cape, p.levels.helmet, r.gliding));
  if (impact !== null) {
    r.bounces++;
    const hard = impact > t.hardImpact;
    if (impact > t.bumpImpact) r.hardLandings++;
    events.push({ type: 'bounce', speed: impact, hard });
  }

  if (!r.crossedFinish && b.x >= t.finishDistance) {
    r.crossedFinish = true;
    events.push({ type: 'finish' });
  }

  if (isAtRest(b, t)) {
    b.vx = 0;
    r.phase = 'end';
    r.result = settleRun(
      p,
      { distance: b.x, coins: r.coins, crossedFinish: r.crossedFinish, hardLandings: r.hardLandings },
      t,
    );
    events.push({ type: 'end', result: r.result });
  }
}
