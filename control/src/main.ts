import {Scene, WebGLRenderer} from 'three';
import {Crowd, PEOPLE} from './actors/crowd.ts';
import {FollowCamera} from './actors/followCamera.ts';
import {Player} from './actors/player.ts';
import {heightAt, placeName} from './layout.ts';
import {Controls} from './ui/controls.ts';
import {Diagnostics} from './ui/diagnostics.ts';
import './ui/style.css';
import {VIEWS} from './views.ts';
import {BaseWorld} from './world/baseWorld.ts';
import {ChunkStreamer} from './world/chunks.ts';

/** The picture never has more lines than this on its short side, as in Godot. */
const MAX_SHORT_SIDE = 1080;
/** Longer frames come from a hidden tab or from loading. */
const LONGEST_STEP = 0.1;

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (found === null) throw new Error(`Missing element #${id}`);
  return found as T;
}

function start(): void {
  const canvas = element<HTMLCanvasElement>('scene');
  const renderer = new WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  const scene = new Scene();
  const base = new BaseWorld(scene);
  const camera = new FollowCamera();
  const player = new Player(camera);
  const crowd = new Crowd();
  scene.add(player, crowd);
  const streamer = new ChunkStreamer(scene, base, (openChunks) => {
    crowd.setOpenChunks(openChunks, player.spot);
  });

  const options = new URLSearchParams(location.search);
  const view = VIEWS[options.get('vista') ?? ''];
  if (view !== undefined) {
    const [x, z] = view.spot;
    player.teleport([x, heightAt(view.spot), z], view.heading, view.pitch);
  }

  const place = element('place');
  const action = element<HTMLButtonElement>('action');
  const diagnostics = new Diagnostics(element('diagnostics'), renderer);
  const toggleDiagnostics = element<HTMLButtonElement>('toggle-diagnostics');

  const switchDiagnostics = (): void => {
    diagnostics.toggle();
    toggleDiagnostics.setAttribute('aria-pressed', String(diagnostics.isShown));
  };
  const runAction = (): void => {
    if (!player.aboard && !player.canEmbark) return;
    player.setAboard(!player.aboard);
    streamer.setBoatOpen(player.aboard);
  };
  const controls = new Controls(canvas, element('joystick'), {
    onDrag: (dx, dy) => camera.drag(dx, dy),
    onAction: runAction,
    onDiagnostics: switchDiagnostics,
  });
  action.addEventListener('click', runAction);
  toggleDiagnostics.addEventListener('click', switchDiagnostics);
  if (options.has('diagnostico')) switchDiagnostics();

  const fit = (): void => {
    const [width, height] = [window.innerWidth, window.innerHeight];
    const cap = MAX_SHORT_SIDE / Math.max(1, Math.min(width, height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, cap));
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', fit);
  fit();

  const keyHint = window.matchMedia('(any-pointer: coarse)').matches ? '' : ' (E)';
  const updateHud = (): void => {
    const name = placeName(player.spot, player.aboard);
    if (place.textContent !== name) place.textContent = name;
    const text = `${player.aboard ? 'Desembarcar' : 'Embarcar'}${keyHint}`;
    action.hidden = !player.aboard && !player.canEmbark;
    if (action.textContent !== text) action.textContent = text;
  };

  let isReady = false;
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const elapsed = Math.max(0, now - last) / 1000;
    last = now;
    const delta = Math.min(LONGEST_STEP, elapsed);
    streamer.update(player.position.z);
    if (isReady && delta > 0) player.step(delta, controls.direction);
    camera.follow(player.position, player.aboard, delta);
    crowd.step(delta, player.spot, camera.position);
    streamer.updateDetail(camera.position);
    base.animate(now / 1000);
    renderer.render(scene, camera);
    diagnostics.measure(elapsed, streamer, PEOPLE);
    updateHud();
    if (!isReady && !streamer.isBuilding) {
      isReady = true;
      diagnostics.markReady();
      element('loading').remove();
    }
  });
}

try {
  start();
} catch (error) {
  element('loading').textContent = 'Não foi possível abrir a cena 3D neste navegador.';
  throw error;
}
