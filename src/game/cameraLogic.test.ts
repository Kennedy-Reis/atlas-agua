import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  dampAngle,
  FollowCameraRig,
  MAX_PITCH,
  MIN_PITCH,
  wrapAngle,
  type FollowTarget,
} from './cameraLogic';

const DT = 1 / 60;
const near = (actual: number, expected: number, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);

const target = (over: Partial<FollowTarget> = {}): FollowTarget => ({
  focus: { x: 0, y: 2, z: 0 },
  baseYaw: 0,
  basePitch: 0.3,
  distance: 12,
  ...over,
});

function run(rig: FollowCameraRig, t: FollowTarget, seconds: number, dt = DT): void {
  for (let i = 0; i < Math.round(seconds / dt); i++) rig.update(t, dt);
}

function settledRig(t = target()): FollowCameraRig {
  const rig = new FollowCameraRig();
  run(rig, t, 6);
  return rig;
}

const distanceToFocus = (rig: FollowCameraRig) =>
  Math.hypot(
    rig.position.x - rig.focus.x,
    rig.position.y - rig.focus.y,
    rig.position.z - rig.focus.z,
  );

test('angles interpolate through the shortest arc across the +-PI seam', () => {
  const from = Math.PI - 0.1;
  const to = -Math.PI + 0.1;
  const next = dampAngle(from, to, 5, 0.1);
  assert.ok(next > from && next < from + 0.2, 'must keep turning forward through PI');
  near(wrapAngle(dampAngle(from, to, 5, 100) - to), 0);
});

test('angle smoothing does not depend on the frame rate', () => {
  let slow = 0;
  let fast = 0;
  for (let i = 0; i < 30; i++) slow = dampAngle(slow, 2, 5, 1 / 30);
  for (let i = 0; i < 120; i++) fast = dampAngle(fast, 2, 5, 1 / 120);
  near(slow, fast, 1e-9);
});

test('the camera keeps its distance during a half turn', () => {
  const rig = settledRig();
  rig.rotate(Math.PI * 0.99, 0);
  for (let i = 0; i < 120; i++) {
    rig.update(target(), DT);
    near(distanceToFocus(rig), 12, 1e-3);
  }
  near(rig.yaw, Math.PI * 0.99, 1e-3);
});

test('the view direction follows the rotation on both axes', () => {
  const rig = settledRig();
  rig.rotate(0.8, 0.2);
  run(rig, target(), 3);
  near(Math.atan2(rig.focus.x - rig.position.x, rig.focus.z - rig.position.z), 0.8, 1e-3);
  near(Math.asin((rig.position.y - rig.focus.y) / distanceToFocus(rig)), 0.5, 1e-3);
});

test('a vertical drag changes only the pitch: down raises the camera, up lowers it', () => {
  const rig = settledRig();
  const { yaw, pitch } = rig;
  rig.drag(0, 50);
  run(rig, target(), 2);
  assert.ok(rig.pitch > pitch + 0.1);
  near(rig.yaw, yaw, 1e-6);
  rig.drag(0, -80);
  run(rig, target(), 2);
  assert.ok(rig.pitch < pitch);
});

test('pitch stops at its limits and reverses at once after an overshoot', () => {
  const rig = settledRig();
  rig.drag(0, 5000);
  run(rig, target(), 3);
  near(rig.pitch, MAX_PITCH, 1e-3);

  rig.rotate(0, -0.2);
  run(rig, target(), 3);
  near(rig.pitch, MAX_PITCH - 0.2, 1e-3);

  rig.drag(0, -5000);
  run(rig, target(), 3);
  near(rig.pitch, MIN_PITCH, 1e-3);
  assert.ok(rig.position.y > rig.focus.y, 'the camera never drops below its focus');
});

test('a view set by the player is never recentered while the boat sails and turns', () => {
  const rig = settledRig();
  rig.rotate(1.2, 0.15);
  let heading = 0;
  let z = 0;
  for (let i = 0; i < 60 * 20; i++) {
    z += 25 * DT;
    if (i < 300) heading += 0.5 * DT;
    rig.update(target({ focus: { x: 0, y: 2, z }, baseYaw: heading }), DT);
  }
  near(rig.yaw, heading + 1.2, 1e-3);
  near(rig.pitch, 0.45, 1e-3);
});

test('resetView returns to the default view without unwinding full turns', () => {
  const rig = settledRig();
  rig.rotate(Math.PI * 4 + 0.3, 0.2);
  run(rig, target(), 5);
  rig.resetView();
  rig.update(target(), DT);
  assert.ok(Math.abs(rig.yaw) < 0.31, 'only the remaining 0.3 rad should be undone');
  run(rig, target(), 5);
  near(wrapAngle(rig.yaw), 0, 1e-3);
  near(rig.pitch, 0.3, 1e-3);
});

test('adopting an external camera does not make it jump', () => {
  const rig = new FollowCameraRig();
  rig.rotate(0.7, 0.1);
  run(rig, target(), 1);
  const position = { x: -30, y: 25, z: 40 };
  rig.syncFrom(position, { x: 3, y: 4, z: -5 });
  rig.update(target(), 1e-7);
  near(rig.position.x, position.x, 1e-3);
  near(rig.position.y, position.y, 1e-3);
  near(rig.position.z, position.z, 1e-3);
});
