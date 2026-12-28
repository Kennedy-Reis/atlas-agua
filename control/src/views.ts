import type {Spot} from './layout.ts';

export interface View {
  readonly spot: Spot;
  readonly heading: number;
  readonly pitch: number;
}

/** The views of godot/tests/capture_views.gd, opened with ?vista=nome. */
export const VIEWS: Readonly<Record<string, View>> = {
  mercado: {spot: [-20, 37.5], heading: Math.PI, pitch: -0.12},
  feirante: {spot: [-13.6, 31.5], heading: Math.PI, pitch: -0.3},
  feira: {spot: [11.5, 30], heading: Math.PI, pitch: -0.25},
  porto: {spot: [27, 36], heading: 0, pitch: -0.25},
  barco: {spot: [24, 53], heading: 0.5, pitch: -0.2},
  avenida: {spot: [27, 20], heading: Math.PI, pitch: -0.1},
  portal: {spot: [27, 2], heading: Math.PI, pitch: -0.12},
  teatro: {spot: [27, -58], heading: Math.PI, pitch: -0.05},
  largo: {spot: [18, -66], heading: Math.PI - 0.6, pitch: -0.35},
  rua: {spot: [-1, -20], heading: Math.PI, pitch: -0.15},
};
