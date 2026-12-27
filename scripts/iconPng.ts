import { deflateSync } from 'node:zlib';

/** PNG icons written to dist/ at build time, so no binary file lives in the repository. */
export const PNG_ICONS = [
  { fileName: 'icons/icon-192.png', size: 192 },
  { fileName: 'icons/icon-512.png', size: 512 },
  // iOS ignores SVG touch icons.
  { fileName: 'icons/apple-touch-icon.png', size: 180 },
];

type Rgb = [number, number, number];
type Point = [number, number];

interface Shape {
  fill: Rgb | null;
  stroke: Rgb | null;
  halfStroke: number;
  /** Distance to the outline in SVG units, negative inside. */
  distance: (x: number, y: number) => number;
}

function parseColor(value: string | undefined): Rgb | null {
  if (value === undefined || value === 'none') return null;
  if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`Unsupported icon color: ${value}`);
  const n = parseInt(value.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

function parsePoints(value: string): Point[] {
  return value
    .trim()
    .split(/\s+/)
    .map((pair) => pair.split(',').map(Number) as Point);
}

function segmentDistance(x: number, y: number, [ax, ay]: Point, [bx, by]: Point): number {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

function openPath(points: Point[]): Shape['distance'] {
  return (x, y) => {
    let nearest = Infinity;
    for (let i = 1; i < points.length; i++) {
      nearest = Math.min(nearest, segmentDistance(x, y, points[i - 1], points[i]));
    }
    return nearest;
  };
}

function closedPath(points: Point[]): Shape['distance'] {
  const outline = openPath([...points, points[0]]);
  return (x, y) => {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    }
    return inside ? -outline(x, y) : outline(x, y);
  };
}

function shapeDistance(tag: string, attrs: Record<string, string>): Shape['distance'] {
  switch (tag) {
    case 'rect': {
      const [x, y, w, h] = [attrs.x, attrs.y, attrs.width, attrs.height].map(Number);
      return closedPath([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
    }
    case 'circle': {
      const [cx, cy, r] = [attrs.cx, attrs.cy, attrs.r].map(Number);
      return (x, y) => Math.hypot(x - cx, y - cy) - r;
    }
    case 'polygon':
      return closedPath(parsePoints(attrs.points));
    case 'polyline':
      return openPath(parsePoints(attrs.points));
    default:
      throw new Error(`Unsupported icon element: <${tag}>`);
  }
}

/** Reads the small SVG subset used by the game icon; anything else is an error. */
function parseIcon(svg: string): { viewSize: number; shapes: Shape[] } {
  let viewSize = 0;
  const shapes: Shape[] = [];
  for (const [, tag, rawAttrs] of svg.matchAll(/<([a-zA-Z]+)([^>]*)>/g)) {
    const attrs: Record<string, string> = {};
    for (const [, name, value] of rawAttrs.matchAll(/([\w-]+)="([^"]*)"/g)) attrs[name] = value;
    if (tag === 'svg') {
      viewSize = Number(attrs.viewBox.split(' ')[2]);
      continue;
    }
    shapes.push({
      fill: parseColor(attrs.fill),
      stroke: parseColor(attrs.stroke),
      halfStroke: Number(attrs['stroke-width'] ?? 0) / 2,
      distance: shapeDistance(tag, attrs),
    });
  }
  if (!(viewSize > 0) || shapes.length === 0) throw new Error('Icon SVG is empty or has no viewBox');
  return { viewSize, shapes };
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** Renders the icon SVG as an opaque square RGB PNG. */
export function renderIconPng(svg: string, size: number): Buffer {
  const { viewSize, shapes } = parseIcon(svg);
  const pixelsPerUnit = size / viewSize;
  const rowLength = 1 + size * 3;
  // Each row starts with filter byte 0 (none), already set by alloc.
  const rows = Buffer.alloc(rowLength * size);

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const x = (col + 0.5) / pixelsPerUnit;
      const y = (row + 0.5) / pixelsPerUnit;
      const pixel: Rgb = [0, 0, 0];
      const paint = (color: Rgb, distance: number) => {
        // One-pixel ramp across the edge smooths the outline.
        const alpha = Math.max(0, Math.min(1, 0.5 - distance * pixelsPerUnit));
        for (let i = 0; i < 3; i++) pixel[i] += (color[i] - pixel[i]) * alpha;
      };
      for (const shape of shapes) {
        const distance = shape.distance(x, y);
        if (shape.fill) paint(shape.fill, distance);
        if (shape.stroke) paint(shape.stroke, Math.abs(distance) - shape.halfStroke);
      }
      const offset = row * rowLength + 1 + col * 3;
      for (let i = 0; i < 3; i++) rows[offset + i] = Math.round(pixel[i]);
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bits per channel
  header[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(rows)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}
