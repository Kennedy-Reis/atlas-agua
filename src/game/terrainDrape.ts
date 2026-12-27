import * as THREE from 'three';
import { MUNICIPALITIES, WORLD_FOREST_CENTERS } from '../data/worldData';
import type { MunicipalityId } from '../types/game';
import { getIslandHeightAt } from './proceduralAssets';
import { MUNICIPALITY_BIOMES } from './survivalLogic';

export const CREEK_WIDTH = 3.4;
/** Above the clearing disc and trail patches, still below the ankle. */
export const CREEK_CLEARANCE = 0.12;
export const CLEARING_CLEARANCE = 0.06;

/**
 * Sets every vertex of a flat XZ geometry to the terrain height plus a small
 * clearance. The mesh must be placed at (originX, 0, originZ), unrotated.
 */
function drapeOnTerrain(
  geo: THREE.BufferGeometry,
  originX: number,
  originZ: number,
  clearance: number,
): THREE.BufferGeometry {
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const ground = getIslandHeightAt(originX + pos.getX(i), originZ + pos.getZ(i)).height;
    pos.setY(i, ground + clearance);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export interface CreekCourse {
  center: { x: number; z: number };
  /** Unit vector of the flow, perpendicular to the port-forest trail. */
  flow: { x: number; z: number };
  length: number;
}

export function getCreekCourse(id: MunicipalityId): CreekCourse {
  const [fx, fz] = WORLD_FOREST_CENTERS[id];
  const [px, pz] = MUNICIPALITIES[id].islandCenter;
  const len = Math.max(0.01, Math.hypot(fx - px, fz - pz));
  const ux = (fx - px) / len;
  const uz = (fz - pz) / len;
  return {
    center: { x: fx + ux * 2.5, z: fz + uz * 2.5 },
    flow: { x: -uz, z: ux },
    length: MUNICIPALITY_BIOMES[id].forestRadius * 1.55,
  };
}

/** Creek ribbon following the terrain, relative to the course center. */
export function buildCreekGeometry({ center, flow, length }: CreekCourse): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(CREEK_WIDTH, length, 4, Math.ceil(length));
  geo.rotateX(-Math.PI / 2);
  // The long side is now the local Z axis; turn it to the flow direction.
  geo.rotateY(Math.atan2(flow.x, flow.z));
  return drapeOnTerrain(geo, center.x, center.z, CREEK_CLEARANCE);
}

/** Clearing disc following the terrain, relative to its center. */
export function buildClearingGeometry(x: number, z: number, radius: number): THREE.BufferGeometry {
  const geo = new THREE.RingGeometry(0, radius, 24, 5);
  geo.rotateX(-Math.PI / 2);
  return drapeOnTerrain(geo, x, z, CLEARING_CLEARANCE);
}
