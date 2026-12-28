import {
  AmbientLight, BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, Fog, Mesh,
  MeshLambertMaterial, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, UniformsLib,
  UniformsUtils, type Material,
} from 'three';
import {
  BLOCKS_BEYOND, BLOCKS_INLAND, BLOCKS_WATERFRONT, BOUNDARY_Z, CUSTOMS_HOUSE, GATE_POSTS,
  GROUND, PLAZA, WATER_Y, centerOf, type Rect,
} from '../layout.ts';
import {MeshBuilder, facing} from '../meshBuilder.ts';
import {
  ASPHALT, BRICK, COBBLE, GOLD, HORIZON, IRON, MOSAIC_BLUE, PAVEMENT, QUAY, SKY_BOTTOM, SKY_TOP,
  WHITE, lightened,
} from '../palette.ts';
import {paintMarketMasses} from './market.ts';
import {SignLabel, signBoard} from './signs.ts';
import {houseSteps} from './streets.ts';
import {paintDome, paintPortico, paintTheatreMasses} from './theatre.ts';

/** The "Alta" level of the Godot scene, the only one here. */
export const VIEW_DISTANCE = 240;

/**
 * What never unloads: ground, river, light, the gates on the chunk boundary and
 * a plain version of each chunk for when it is closed.
 */
export class BaseWorld {
  readonly signs: SignLabel[] = [];
  private readonly river = riverMaterial();
  private readonly backdrops: readonly Mesh[];

  constructor(private readonly scene: Scene) {
    scene.fog = new Fog(HORIZON, VIEW_DISTANCE * 0.45, VIEW_DISTANCE);
    addLight(scene);
    scene.add(sky(), ground(), housesBeyond());
    scene.add(floorPlane('River', [-350, 39, 700, 340], WATER_Y, this.river));
    scene.add(floorPlane('Plaza', PLAZA, 0.04, wavePaving()));
    this.addGates();
    this.backdrops = [waterfrontBackdrop(), inlandBackdrop()];
    scene.add(...this.backdrops);
  }

  /** The plain version stands in for a chunk that is not ready. */
  showBackdrop(chunk: number, shown: boolean): void {
    this.backdrops[chunk].visible = shown;
  }

  animate(seconds: number): void {
    this.river.uniforms.time.value = seconds;
  }

  /** Arches over both streets and a strip on the floor mark the chunk boundary. */
  private addGates(): void {
    const builder = new MeshBuilder();
    for (let i = 0; i < GATE_POSTS.length; i += 2) {
      const [west, east] = [GATE_POSTS[i][0], GATE_POSTS[i + 1][0]];
      const width = east - west;
      for (const x of [west, east]) {
        builder.box([x, 0, BOUNDARY_Z], [0.4, 5.4, 0.4], IRON);
        builder.prism([x, 5.4, BOUNDARY_Z], 0.3, 0, 0.6, 4, GOLD, Math.PI / 4);
      }
      const tiles = Math.round(width);
      for (let tile = 0; tile < tiles; tile++) {
        const x = west + (tile * width) / tiles;
        paintFloor(builder, [x, BOUNDARY_Z - 0.5, 1, 1], tile % 2 === 0 ? WHITE : MOSAIC_BLUE, 0.05);
      }
      for (const turn of [0, 2]) {
        const text = turn === 0 ? 'CENTRO HISTÓRICO' : 'ORLA DO RIO NEGRO';
        const z = BOUNDARY_Z + (turn === 0 ? 0.1 : -0.1);
        const frame = facing([(west + east) / 2, 4.8, z], turn);
        this.signs.push(signBoard(builder, frame, text, [width - 0.3, 0.95], 0.44));
      }
    }
    this.scene.add(builder.mesh('Gates'), ...this.signs);
  }
}

/**
 * Godot's light energy 1 lights a facing surface with its full colour. Three.js
 * divides diffuse light by pi, so the same look needs the energy times pi.
 */
function addLight(scene: Scene): void {
  const sun = new DirectionalLight(0xfff0d6, 0.9 * Math.PI);
  const [pitch, yaw] = [(48 * Math.PI) / 180, (32 * Math.PI) / 180];
  sun.position.set(
    Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw),
  );
  scene.add(sun, new AmbientLight(0xd5e2ec, 0.85 * Math.PI));
}

/** One triangle over the whole screen, coloured by the direction of the view. */
function sky(): Mesh {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 1, 3, -1, 1, -1, 3, 1], 3));
  const material = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      top: {value: new Color(SKY_TOP)},
      horizon: {value: new Color(HORIZON)},
      bottom: {value: new Color(SKY_BOTTOM)},
    },
    vertexShader: /* glsl */ `
      varying vec3 direction;
      void main() {
        vec4 eye = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
        direction = (inverse(viewMatrix) * vec4(eye.xyz / eye.w, 0.0)).xyz;
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 top;
      uniform vec3 horizon;
      uniform vec3 bottom;
      varying vec3 direction;
      void main() {
        float height = asin(clamp(normalize(direction).y, -1.0, 1.0)) / 1.5707963;
        vec3 far = height > 0.0 ? top : bottom;
        float curve = height > 0.0 ? 6.667 : 50.0;
        gl_FragColor = vec4(mix(horizon, far, 1.0 - pow(1.0 - abs(height), curve)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'Sky';
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

function paintFloor(builder: MeshBuilder, [x, z, width, depth]: Rect, color: number, y = 0.03): void {
  const [east, south] = [x + width, z + depth];
  builder.quad([x, y, south], [east, y, south], [east, y, z], [x, y, z], color);
}

function ground(): Mesh {
  const builder = new MeshBuilder();
  const [x, z] = centerOf(GROUND);
  // Goes past the limits, under the houses and trees that close the view.
  builder.box([x, -4, z - 15], [GROUND[2] + 60, 4, GROUND[3] + 30], PAVEMENT);
  paintFloor(builder, [-78, 3, 156, 6], COBBLE);
  paintFloor(builder, [-78, -33, 156, 6], COBBLE);
  paintFloor(builder, [-78, -63, 156, 6], ASPHALT);
  paintFloor(builder, [23.4, -63, 7.2, 93], ASPHALT);
  paintFloor(builder, [-4, -63, 6, 93], COBBLE);
  paintFloor(builder, [-78, 30, 156, 7], lightened(COBBLE, 0.12));
  // Edge of the quay.
  builder.box([0, 0, 39.75], [50, 0.12, 0.5], QUAY);
  for (const start of [-24, 14, 38]) {
    for (let i = 0; i < 8; i++) {
      builder.box([start - 8 + i * 1.5, 0, 39.75], [0.18, 0.75, 0.18], IRON);
    }
  }
  return builder.mesh('Ground');
}

function paintPlainBlocks(builder: MeshBuilder, blocks: readonly Rect[]): void {
  for (const rect of blocks) {
    for (const step of houseSteps(builder, rect, false)) step();
  }
}

/** Plain houses past the limits, so that every street leads somewhere. */
function housesBeyond(): Mesh {
  const builder = new MeshBuilder();
  paintPlainBlocks(builder, BLOCKS_BEYOND);
  return builder.mesh('HousesBeyond');
}

function waterfrontBackdrop(): Mesh {
  const builder = new MeshBuilder();
  paintMarketMasses(builder);
  paintPlainBlocks(builder, BLOCKS_WATERFRONT);
  const [x, z] = centerOf(CUSTOMS_HOUSE);
  builder.box([x, 0, z], [CUSTOMS_HOUSE[2], 9.5, CUSTOMS_HOUSE[3]], BRICK);
  return builder.mesh('BackdropWaterfront');
}

function inlandBackdrop(): Mesh {
  const builder = new MeshBuilder();
  paintTheatreMasses(builder);
  paintDome(builder, 5, 16);
  paintPortico(builder);
  paintPlainBlocks(builder, BLOCKS_INLAND);
  return builder.mesh('BackdropInland');
}

function floorPlane(name: string, rect: Rect, y: number, material: Material): Mesh {
  const mesh = new Mesh(new PlaneGeometry(rect[2], rect[3]).rotateX(-Math.PI / 2), material);
  const [x, z] = centerOf(rect);
  mesh.position.set(x, y, z);
  mesh.name = name;
  return mesh;
}

/** Dark, tea-coloured water of the Rio Negro with slow glints. */
function riverMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    fog: true,
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        time: {value: 0},
        deep: {value: new Color().setRGB(0.075, 0.06, 0.05, SRGBColorSpace)},
        shine: {value: new Color().setRGB(0.42, 0.45, 0.44, SRGBColorSpace)},
      },
    ]),
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      varying vec3 place;
      void main() {
        place = (modelMatrix * vec4(position, 1.0)).xyz;
        vec4 mvPosition = viewMatrix * vec4(place, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <fog_pars_fragment>
      uniform float time;
      uniform vec3 deep;
      uniform vec3 shine;
      varying vec3 place;
      void main() {
        vec2 p = place.xz;
        float slow = sin(p.x * 0.35 + time * 0.5) + sin(p.y * 0.6 - time * 0.7 + sin(p.x * 0.2));
        float fine = sin(p.x * 1.7 + p.y * 2.3 + time * 1.4 + slow) * sin(p.y * 3.1 - time * 1.1);
        vec3 toEye = normalize(cameraPosition - place);
        float grazing = pow(1.0 - clamp(toEye.y, 0.0, 1.0), 3.0);
        // Glints fade with distance so that they never flicker.
        float near = 1.0 - smoothstep(8.0, 45.0, distance(cameraPosition, place));
        float patches = smoothstep(0.1, 1.2, sin(p.x * 0.23 + time * 0.2) + sin(p.y * 0.31 + p.x * 0.11));
        float glint = smoothstep(0.55, 0.95, fine) * 0.3 * near * patches;
        gl_FragColor = vec4(mix(deep, shine, clamp(grazing * 0.75 + slow * 0.02 + glint, 0.0, 1.0)), 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

/** Black and white waves of the Largo de São Sebastião paving, lit like the rest. */
function wavePaving(): MeshLambertMaterial {
  const material = new MeshLambertMaterial();
  const light = new Color().setRGB(0.86, 0.83, 0.76, SRGBColorSpace);
  const dark = new Color().setRGB(0.16, 0.15, 0.15, SRGBColorSpace);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lightStone = {value: light};
    shader.uniforms.darkStone = {value: dark};
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec2 place;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        place = (modelMatrix * vec4(position, 1.0)).xz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `varying vec2 place;
        uniform vec3 lightStone;
        uniform vec3 darkStone;
        void main() {`)
      .replace('#include <color_fragment>', `
        float phase = place.y * 1.6 + sin(place.x * 0.9) * 1.5;
        float blur = max(fwidth(phase), 0.02);
        float stripes = smoothstep(-blur, blur, sin(phase));
        // Far away the stripes are thinner than a pixel: use their average.
        stripes = mix(stripes, 0.5, smoothstep(0.8, 2.2, blur));
        diffuseColor.rgb = mix(darkStone, lightStone, stripes);`);
  };
  return material;
}
