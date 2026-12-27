import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PointerDragTracker } from './pointerDragLogic';

const CAMERA = 1;
const JOYSTICK = 2;

test('a joystick pointer alone never moves the camera or counts as a tap', () => {
  const drag = new PointerDragTracker();
  assert.deepEqual(drag.move(JOYSTICK, 80, 40), { dx: 0, dy: 0 });
  assert.equal(drag.end(JOYSTICK), false);
  assert.equal(drag.active, false);
});

test('other pointers do not move, end or cancel the camera drag', () => {
  const drag = new PointerDragTracker();
  drag.start(CAMERA, 100, 100);
  drag.start(JOYSTICK, 10, 10);
  assert.deepEqual(drag.move(JOYSTICK, 50, 10), { dx: 0, dy: 0 });
  assert.equal(drag.end(JOYSTICK), false);
  drag.cancel(JOYSTICK);
  assert.equal(drag.active, true);
  assert.deepEqual(drag.move(CAMERA, 112, 97), { dx: 12, dy: -3 });
});

test('pointercancel ends the drag without a tap and the next press works', () => {
  const drag = new PointerDragTracker();
  drag.start(CAMERA, 100, 100);
  drag.cancel(CAMERA);
  assert.equal(drag.active, false);
  assert.deepEqual(drag.move(CAMERA, 200, 100), { dx: 0, dy: 0 });
  assert.equal(drag.end(CAMERA), false);

  drag.start(3, 50, 50);
  assert.deepEqual(drag.move(3, 45, 50), { dx: -5, dy: 0 });
});

test('cancel without an id drops the active drag', () => {
  const drag = new PointerDragTracker();
  drag.start(CAMERA, 0, 0);
  drag.cancel();
  assert.equal(drag.active, false);
});

test('a still press is a tap, but vertical and horizontal swipes are not', () => {
  const drag = new PointerDragTracker();
  drag.start(CAMERA, 100, 100);
  drag.move(CAMERA, 102, 101);
  assert.equal(drag.end(CAMERA), true);

  drag.start(CAMERA, 100, 100);
  assert.deepEqual(drag.move(CAMERA, 100, 160), { dx: 0, dy: 60 });
  assert.equal(drag.end(CAMERA), false);

  drag.start(CAMERA, 100, 100);
  drag.move(CAMERA, 160, 100);
  assert.equal(drag.end(CAMERA), false);
});

test('swiping out and back to the start is not a tap', () => {
  const drag = new PointerDragTracker();
  drag.start(CAMERA, 100, 100);
  drag.move(CAMERA, 100, 140);
  drag.move(CAMERA, 100, 100);
  assert.equal(drag.end(CAMERA), false);
});
