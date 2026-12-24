import type { BufferGeometry } from 'three'
import type { LineString, Point } from 'geojson'
import { eiffel } from './eiffel'
import { coventry, westminster } from './landmarks'

/** Landmarks built in code. Each replaces the plain blocks within `clear` metres of `replaces`; `tint` is how strongly the holder's colour shows. */
export interface Landmark { at: [number, number]; make: () => BufferGeometry; tint: number; clear: number; replaces: Point | LineString }
export const MODELS: Record<string, Landmark> = {
  eiffel: { at: [2.29448, 48.85837], make: eiffel, tint: 0.5, clear: 70, replaces: { type: 'Point', coordinates: [2.29448, 48.85837] } },
  westminster: { at: [-0.12497, 51.49958], make: westminster, tint: 0.24, clear: 42, replaces: { type: 'LineString', coordinates: [[-0.1246, 51.5007], [-0.12535, 51.4985]] } },
  coventry: { at: [-1.50765, 52.40802], make: coventry, tint: 0.16, clear: 55, replaces: { type: 'Point', coordinates: [-1.50765, 52.40815] } },
}
