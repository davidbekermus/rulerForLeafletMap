/**
 * formatDistance.ts
 *
 * Pure utility: converts a raw metre value into a human-readable distance
 * string for the given unit system.
 */

import type { Unit } from '../RulerControl.types';

/**
 * Converts metres to a display string appropriate for the chosen unit system.
 *
 * | unit      | below threshold         | at/above threshold    |
 * |-----------|-------------------------|-----------------------|
 * | metric    | "421 m"  (rounded)      | "1.23 km" (2 dp)      |
 * | imperial  | "1,382 ft" (rounded)    | "0.26 mi" (2 dp)      |
 * | nautical  | always  "0.23 nm" (2 dp)|                       |
 *
 * @param meters - Distance in metres as returned by L.LatLng.distanceTo()
 * @param unit   - The unit system to format for
 * @returns      - Formatted string including unit suffix
 */
export function formatDistance(meters: number, unit: Unit): string {
  if (unit === 'imperial') {
    const ft = meters * 3.28084;
    return ft >= 5280 ? `${(ft / 5280).toFixed(2)} mi` : `${Math.round(ft)} ft`;
  }
  if (unit === 'nautical') return `${(meters / 1852).toFixed(2)} nm`;
  // metric (default)
  return meters >= 1000
    ? `${(meters / 1000).toFixed(2)} km`
    : `${Math.round(meters)} m`;
}
