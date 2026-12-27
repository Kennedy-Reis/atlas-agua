import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { MUNICIPALITIES, WORLD_FOREST_CENTERS } from '../data/worldData';
import type { MunicipalityId } from '../types/game';
import { buildForestPeninsulasAndWildlife } from './forestExplorerAssets';
import { getIslandHeightAt, type ProceduralTexturePack } from './proceduralAssets';
import { CREEK_WIDTH, getCreekCourse } from './terrainDrape';

const IDS = Object.keys(MUNICIPALITIES) as MunicipalityId[];
const MAX_ANKLE_CLEARANCE = 0.25;

// The real scene builder runs without a renderer; only the textures need stubs.
const texture = new THREE.Texture() as THREE.CanvasTexture;
const textures: ProceduralTexturePack = {
  woodPlanks: texture,
  islandGrass: texture,
  carvedStone: texture,
  thatchRoof: texture,
  dispose: () => {},
};
const scene = new THREE.Scene();
buildForestPeninsulasAndWildlife(scene, textures);
scene.updateMatrixWorld(true);

function meshNamed(name: string): THREE.Mesh {
  const mesh = scene.getObjectByName(name);
  assert.ok(mesh instanceof THREE.Mesh, `${name} is missing from the scene`);
  return mesh;
}

function worldVertices(mesh: THREE.Mesh): THREE.Vector3[] {
  const pos = mesh.geometry.getAttribute('position');
  return Array.from({ length: pos.count }, (_, i) =>
    new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld),
  );
}

/** Vertices plus triangle centers, so the surface between vertices counts too. */
function surfacePoints(mesh: THREE.Mesh): THREE.Vector3[] {
  const vertices = worldVertices(mesh);
  const index = mesh.geometry.getIndex();
  assert.ok(index, 'expected an indexed ribbon');
  const centers: THREE.Vector3[] = [];
  for (let i = 0; i < index.count; i += 3) {
    centers.push(
      new THREE.Vector3()
        .add(vertices[index.getX(i)])
        .add(vertices[index.getX(i + 1)])
        .add(vertices[index.getX(i + 2)])
        .divideScalar(3),
    );
  }
  return [...vertices, ...centers];
}

test('the creek stays between the ground and the ankle in every municipality', () => {
  for (const id of IDS) {
    for (const p of surfacePoints(meshNamed(`creek_${id}`))) {
      const clearance = p.y - getIslandHeightAt(p.x, p.z).height;
      assert.ok(
        clearance > 0 && clearance < MAX_ANKLE_CLEARANCE,
        `${id}: ${clearance.toFixed(3)} above the terrain at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`,
      );
    }
  }
});

test('the creek is not hidden under the rendered ground or the clearing', () => {
  const down = new THREE.Vector3(0, -1, 0);
  const ray = new THREE.Raycaster();
  for (const id of IDS) {
    const ground = [meshNamed(`forest_ground_${id}`), meshNamed(`clearing_${id}`)];
    let hits = 0;
    for (const p of surfacePoints(meshNamed(`creek_${id}`))) {
      ray.set(new THREE.Vector3(p.x, 20, p.z), down);
      const hit = ray.intersectObjects(ground, false)[0];
      if (!hit) continue;
      hits++;
      assert.ok(p.y > hit.point.y, `${id}: covered at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    }
    assert.ok(hits > 0, `${id}: no ground found under the creek`);
  }
});

test('the creek runs across the trail in every municipality', () => {
  for (const id of IDS) {
    const { center, length } = getCreekCourse(id);
    const [fx, fz] = WORLD_FOREST_CENTERS[id];
    const [px, pz] = MUNICIPALITIES[id].islandCenter;
    const trailLen = Math.hypot(fx - px, fz - pz);
    const trail = { x: (fx - px) / trailLen, z: (fz - pz) / trailLen };
    let alongTrail = 0;
    let acrossTrail = 0;
    for (const v of worldVertices(meshNamed(`creek_${id}`))) {
      const dx = v.x - center.x;
      const dz = v.z - center.z;
      alongTrail = Math.max(alongTrail, Math.abs(dx * trail.x + dz * trail.z));
      acrossTrail = Math.max(acrossTrail, Math.abs(dx * trail.z - dz * trail.x));
    }
    assert.ok(Math.abs(alongTrail - CREEK_WIDTH / 2) < 0.01, `${id}: width ${alongTrail}`);
    assert.ok(Math.abs(acrossTrail - length / 2) < 0.01, `${id}: length ${acrossTrail}`);
  }
});

test('creek water does not write depth over the character', () => {
  for (const id of IDS) {
    const material = meshNamed(`creek_${id}`).material as THREE.Material;
    assert.equal(material.depthWrite, false, id);
    assert.equal(material.transparent, true, id);
  }
});
