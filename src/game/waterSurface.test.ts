import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { buildAmazonBoatModel, type ProceduralTexturePack } from './proceduralAssets';
import { getBoatPose, WATER_HEIGHT_GLSL, waterHeightAt } from './waterSurface';

const SPOTS = [
  { x: 0, z: 28.3 },
  { x: -168.2, z: 118.2 },
  { x: -133.7, z: -165.6 },
  { x: 169.7, z: 47 },
  { x: 31, z: -90 },
];
const TIMES = Array.from({ length: 120 }, (_, i) => i * 0.73);
const YAWS = [0, 0.9, Math.PI / 2, Math.PI, -2.2];
const still = { speed: 0, turnTilt: 0 };

test('the shader and the boat read the same water height', () => {
  // The GLSL expression only uses syntax that is also valid JavaScript.
  const shaderHeight = new Function('wp', 'uTime', 'sin', `return ${WATER_HEIGHT_GLSL};`);
  for (const p of SPOTS) {
    for (const t of TIMES) {
      const diff = Math.abs(shaderHeight(p, t, Math.sin) - waterHeightAt(p.x, p.z, t));
      assert.ok(diff < 1e-3, `differs by ${diff}`);
    }
  }
});

test('the waterline stays between the keel and the deck at any speed', () => {
  // Model heights from buildAmazonBoatModel.
  const keel = -0.37;
  const deck = 0.85;
  for (const p of SPOTS) {
    for (const t of TIMES) {
      for (const yaw of YAWS) {
        for (const speed of [-10, 0, 15, 28, 45]) {
          const { y } = getBoatPose({ ...p, yaw, speed, turnTilt: 0 }, t);
          const water = waterHeightAt(p.x, p.z, t);
          assert.ok(y + keel < water - 0.3, `floats above the water at ${t}s`);
          assert.ok(y + deck > water + 0.5, `sinks at ${t}s`);
        }
      }
    }
  }
});

test('a resting boat bobs gently and never jumps between frames', () => {
  const dt = 1 / 60;
  const heights: number[] = [];
  let prev = getBoatPose({ x: 0, z: 28.3, yaw: 0, ...still }, 0);
  for (let t = dt; t < 20; t += dt) {
    const pose = getBoatPose({ x: 0, z: 28.3, yaw: 0, ...still }, t);
    assert.ok(Math.abs(pose.y - prev.y) < 0.02);
    assert.ok(Math.abs(pose.pitch) < 0.09 && Math.abs(pose.roll) < 0.09);
    heights.push(pose.y);
    prev = pose;
  }
  assert.ok(Math.max(...heights) - Math.min(...heights) > 0.1, 'the boat looks frozen');
});

test('speed lifts the bow, on the hull axis, at every heading', () => {
  const texture = new THREE.Texture() as THREE.CanvasTexture;
  const textures: ProceduralTexturePack = {
    woodPlanks: texture,
    islandGrass: texture,
    carvedStone: texture,
    thatchRoof: texture,
    dispose: () => {},
  };
  const { group } = buildAmazonBoatModel(textures);
  for (const yaw of YAWS) {
    const rest = getBoatPose({ x: 5, z: 60, yaw, ...still }, 3);
    const fast = getBoatPose({ x: 5, z: 60, yaw, speed: 28, turnTilt: 0 }, 3);
    assert.ok(fast.pitch < rest.pitch - 0.05);

    group.rotation.set(-0.1, yaw, 0);
    const bow = new THREE.Vector3(0, 0, 3).applyEuler(group.rotation);
    const side = new THREE.Vector3(1.3, 0, 0).applyEuler(group.rotation);
    assert.ok(bow.y > 0.25, `the bow does not rise at yaw ${yaw}`);
    assert.ok(Math.abs(side.y) < 1e-9, `pitch leaks into roll at yaw ${yaw}`);
  }
});

test('the hull leans with the slope of the water', () => {
  for (const p of SPOTS) {
    for (const t of TIMES) {
      for (const yaw of YAWS) {
        const pose = getBoatPose({ ...p, yaw, ...still }, t);
        const slope =
          waterHeightAt(p.x + Math.sin(yaw) * 2.4, p.z + Math.cos(yaw) * 2.4, t) -
          waterHeightAt(p.x - Math.sin(yaw) * 2.4, p.z - Math.cos(yaw) * 2.4, t);
        // Negative pitch lifts the bow; the light chop accounts for the tolerance.
        assert.ok(Math.abs(-Math.tan(pose.pitch) * 4.8 - slope) < 0.08);
      }
    }
  }
});
