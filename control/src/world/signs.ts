import {
  CanvasTexture, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial,
  PlaneGeometry, SRGBColorSpace,
} from 'three';
import {at, type MeshBuilder} from '../meshBuilder.ts';
import {GOLD, SIGN_GREEN, SIGN_TEXT} from '../palette.ts';

const FONT_SIZE = 64;
/** Height of a capital letter at FONT_SIZE, in canvas pixels. */
const CAPITAL = 46;
const LINE_HEIGHT = 74;
const EDGE = 6;
const FONT = `500 ${FONT_SIZE}px "Open Sans", system-ui, sans-serif`;

const ruler = document.createElement('canvas').getContext('2d')!;

/** Width of the widest line in metres. */
export function textWidth(text: string, letterHeight: number): number {
  ruler.font = FONT;
  const widest = Math.max(...text.split('\n').map((line) => ruler.measureText(line).width));
  return (widest * letterHeight) / CAPITAL;
}

/** Painted text on a wall: a canvas texture on a plane, one draw call per sign. */
export class SignLabel extends Mesh<PlaneGeometry, MeshBasicMaterial> {
  constructor(frame: Matrix4, text: string, letterHeight: number, color = SIGN_TEXT) {
    const lines = text.split('\n');
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil((textWidth(text, 1) * CAPITAL) + EDGE * 2);
    canvas.height = lines.length * LINE_HEIGHT + EDGE * 2;
    const pen = canvas.getContext('2d')!;
    pen.font = FONT;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
    lines.forEach((line, i) => {
      pen.fillText(line, canvas.width / 2, EDGE + LINE_HEIGHT * (i + 0.5));
    });
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.anisotropy = 4;
    const scale = letterHeight / CAPITAL;
    super(
      new PlaneGeometry(canvas.width * scale, canvas.height * scale),
      new MeshBasicMaterial({map: texture, transparent: true, depthWrite: false}),
    );
    this.name = `Sign ${lines.join(' ')}`;
    this.applyMatrix4(frame);
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
  }
}

/**
 * Board painted into `builder` plus its text, on a wall facing +z of `frame`.
 * The letters shrink when the widest line does not fit.
 */
export function signBoard(
  builder: MeshBuilder, frame: Matrix4, text: string, [width, height]: readonly [number, number],
  letterHeight: number, color = SIGN_GREEN,
): SignLabel {
  const held = builder.frame;
  builder.frame = frame;
  builder.box([0, -height / 2, 0], [width, height, 0.12], GOLD, true);
  builder.panel([0, -height / 2 + 0.07, 0.07], width - 0.14, height - 0.14, color);
  builder.frame = held;
  const fitted = letterHeight * Math.min(1, (width - 0.4) / textWidth(text, letterHeight));
  return new SignLabel(frame.clone().multiply(at(0, 0, 0.1)), text, fitted);
}
