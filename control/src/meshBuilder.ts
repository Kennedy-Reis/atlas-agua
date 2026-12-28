import {
  BufferGeometry, Color, Float32BufferAttribute, Matrix4, Mesh, MeshLambertMaterial, Vector3,
} from 'three';
import type {Point} from './layout.ts';

/** One material for every painted mesh, so that a whole building is one draw call. */
export const PAINT = new MeshLambertMaterial({vertexColors: true});

export function at(x: number, y: number, z: number): Matrix4 {
  return new Matrix4().makeTranslation(x, y, z);
}

/** Frame whose +z points out of a wall. quarterTurns: 0 south, 1 east, 2 north, 3 west. */
export function facing([x, y, z]: Point, quarterTurns: number): Matrix4 {
  return new Matrix4().makeRotationY((quarterTurns * Math.PI) / 2).setPosition(x, y, z);
}

const linear = new Map<number, readonly [number, number, number]>();

function linearOf(color: number): readonly [number, number, number] {
  let channels = linear.get(color);
  if (channels === undefined) {
    const {r, g, b} = new Color(color);
    channels = [r, g, b];
    linear.set(color, channels);
  }
  return channels;
}

const p = new Vector3();
const q = new Vector3();
const r = new Vector3();
const edge = new Vector3();
const normal = new Vector3();

/** Counterclockwise from above, starting at +x. */
function spoke(angle: number): readonly [number, number] {
  return [Math.cos(angle), -Math.sin(angle)];
}

/**
 * Collects painted primitives and turns them into one mesh with vertex colours.
 * Same primitives and segment counts as godot/src/world/mesh_builder.gd.
 * `frame` moves and turns everything added after it is set.
 */
export class MeshBuilder {
  frame = new Matrix4();
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];

  /** Corners counterclockwise when seen from outside. */
  triangle(a: Point, b: Point, c: Point, color: number): void {
    p.set(...a).applyMatrix4(this.frame);
    q.set(...b).applyMatrix4(this.frame);
    r.set(...c).applyMatrix4(this.frame);
    normal.subVectors(q, p).cross(edge.subVectors(r, p)).normalize();
    this.positions.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
    const [red, green, blue] = linearOf(color);
    for (let i = 0; i < 3; i++) {
      this.normals.push(normal.x, normal.y, normal.z);
      this.colors.push(red, green, blue);
    }
  }

  quad(a: Point, b: Point, c: Point, d: Point, color: number): void {
    this.triangle(a, b, c, color);
    this.triangle(a, c, d, color);
  }

  /** Box standing on `base`, the centre of its lower face. The underside is left out. */
  box([bx, by, bz]: Point, [width, height, depth]: Point, color: number, underside = false): void {
    const [w, e] = [bx - width / 2, bx + width / 2];
    const [n, s] = [bz - depth / 2, bz + depth / 2];
    const top = by + height;
    this.quad([w, by, s], [e, by, s], [e, top, s], [w, top, s], color);
    this.quad([e, by, s], [e, by, n], [e, top, n], [e, top, s], color);
    this.quad([e, by, n], [w, by, n], [w, top, n], [e, top, n], color);
    this.quad([w, by, n], [w, by, s], [w, top, s], [w, top, n], color);
    this.quad([w, top, s], [e, top, s], [e, top, n], [w, top, n], color);
    if (underside) {
      this.quad([w, by, n], [e, by, n], [e, by, s], [w, by, s], color);
    }
  }

  /** Column, cone or tapered tower standing on `base`. */
  prism(
    [x, y, z]: Point, bottom: number, top: number, height: number, sides: number, color: number,
    turn = 0,
  ): void {
    const up = y + height;
    const apex: Point = [x, up, z];
    for (let i = 0; i < sides; i++) {
      const [ax, az] = spoke(turn + (Math.PI * 2 * i) / sides);
      const [bx, bz] = spoke(turn + (Math.PI * 2 * (i + 1)) / sides);
      const a: Point = [x + ax * bottom, y, z + az * bottom];
      const b: Point = [x + bx * bottom, y, z + bz * bottom];
      if (top > 0.001) {
        const c: Point = [x + bx * top, up, z + bz * top];
        const d: Point = [x + ax * top, up, z + az * top];
        this.quad(a, b, c, d, color);
        this.triangle(apex, d, c, color);
      } else {
        this.triangle(a, b, apex, color);
      }
    }
  }

  /** Triangular roof standing on `base`, with the ridge along z, or along x. */
  gable(base: Point, [width, height, depth]: Point, color: number, ridgeAlongX = false): void {
    const held = this.frame;
    this.frame = held.clone().multiply(facing(base, ridgeAlongX ? 1 : 0));
    const x = (ridgeAlongX ? depth : width) / 2;
    const z = (ridgeAlongX ? width : depth) / 2;
    const front: Point = [0, height, z];
    const back: Point = [0, height, -z];
    this.triangle([-x, 0, z], [x, 0, z], front, color);
    this.triangle([x, 0, -z], [-x, 0, -z], back, color);
    this.quad([x, 0, z], [x, 0, -z], back, front, color);
    this.quad([-x, 0, -z], [-x, 0, z], front, back, color);
    this.frame = held;
  }

  /** Flat panel on a wall facing +z; `base` is the middle of its lower edge. */
  panel([x, y, z]: Point, width: number, height: number, color: number): void {
    const [left, right] = [x - width / 2, x + width / 2];
    this.quad([left, y, z], [right, y, z], [right, y + height, z], [left, y + height, z], color);
  }

  /** Half disc on a wall facing +z, coloured in wedges. */
  fan(center: Point, radius: number, colors: readonly number[], steps = 8): void {
    for (let i = 0; i < steps; i++) {
      this.wedge(center, radius, (Math.PI * i) / steps, (Math.PI * (i + 1)) / steps,
        colors[Math.floor((i * colors.length) / steps)]);
    }
  }

  /** Disc on a wall facing +z. */
  disc(center: Point, radius: number, color: number, steps = 14): void {
    for (let i = 0; i < steps; i++) {
      this.wedge(center, radius, (Math.PI * 2 * i) / steps, (Math.PI * 2 * (i + 1)) / steps, color);
    }
  }

  /** Window or door with a round top and a painted frame around it. */
  arch(
    [x, y, z]: Point, width: number, height: number, trim: number, inside: number, border = 0.18,
  ): void {
    const straight = height - width / 2;
    this.panel([x, y, z], width + border * 2, straight, trim);
    this.fan([x, y + straight, z], width / 2 + border, [trim]);
    this.panel([x, y, z + 0.03], width, straight, inside);
    this.fan([x, y + straight, z + 0.03], width / 2, [inside]);
  }

  /** Dome of revolution; `colorAt` receives ring and segment. */
  dome(
    [x, y, z]: Point, radius: number, height: number, rings: number, segments: number,
    colorAt: (ring: number, segment: number) => number,
  ): void {
    const corner = (ring: number, segment: number): Point => {
      const [sx, sz] = spoke((Math.PI * 2 * segment) / segments);
      const lift = (Math.PI / 2) * (ring / rings);
      const reach = radius * Math.cos(lift);
      return [x + sx * reach, y + Math.sin(lift) * height, z + sz * reach];
    };
    for (let ring = 0; ring < rings; ring++) {
      for (let segment = 0; segment < segments; segment++) {
        this.quad(
          corner(ring, segment), corner(ring, segment + 1),
          corner(ring + 1, segment + 1), corner(ring + 1, segment), colorAt(ring, segment),
        );
      }
    }
  }

  geometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    geometry.computeBoundingSphere();
    return geometry;
  }

  mesh(name: string): Mesh {
    const mesh = new Mesh(this.geometry(), PAINT);
    mesh.name = name;
    return mesh;
  }

  private wedge(
    [x, y, z]: Point, radius: number, from: number, to: number, color: number,
  ): void {
    this.triangle(
      [x, y, z],
      [x + Math.cos(from) * radius, y + Math.sin(from) * radius, z],
      [x + Math.cos(to) * radius, y + Math.sin(to) * radius, z],
      color,
    );
  }
}
