
import type L from 'leaflet';

// ---------------------------------------------------------------------------
// Primitive unions// ---------------------------------------------------------------------------

/**
 * - 'metric'    → meters (m) below 1 km, kilometres (km) at or above 1 km
 * - 'imperial'  → feet (ft) below 1 mile, miles (mi) at or above 1 mile
 * - 'nautical'  → nautical miles (nm) always
 */
export type Unit = 'metric' | 'imperial' | 'nautical';

/**
 * The corner of the Leaflet map where the ruler button control is placed.
 * Mirrors Leaflet's own ControlPosition type, restricted to the four corners
 * this component supports.
 */
export type Position = 'topright' | 'topleft' | 'bottomright' | 'bottomleft';

// ---------------------------------------------------------------------------
// Data shapes
// ---------------------------------------------------------------------------

/**
 * Payload emitted by `onMeasure` after each segment is placed.
 *
 * @property start           - Leaflet LatLng of the segment's first click point
 * @property end             - Leaflet LatLng of the segment's second click point
 * @property distance        - Raw distance in metres (Haversine via L.LatLng.distanceTo)
 * @property distanceDisplay - Human-readable string already formatted for `unit`
 *                             e.g. "1.23 km", "0.66 mi", "4,521 ft", "0.67 nm"
 */
export interface MeasureResult {
  start: L.LatLng;
  end: L.LatLng;
  distance: number;
  distanceDisplay: string;
}

// ---------------------------------------------------------------------------
// Component props
// ---------------------------------------------------------------------------

/**
 * Public props accepted by <RulerControl />.
 *
 * @property position  - Which map corner to place the toggle button in.
 *                       Defaults to 'topright'.
 * @property unit      - Distance unit system. Defaults to 'metric'.
 * @property lineColor - CSS colour for dots, lines, and the active button.
 *                       Defaults to '#2563eb' (blue-600).
 * @property onMeasure - Optional callback fired every time the user places a
 *                       segment (second click onward). Receives a MeasureResult.
 *                       ⚠ Wrap in useCallback — an unstable reference restarts
 *                       the entire measurement session on every parent render.
 * @property onClear   - Optional callback fired when the user deletes a segment
 *                       via the × badge button.
 *                       ⚠ Same stability warning as onMeasure.
 */
export interface RulerControlProps {
  position?: Position;
  unit?: Unit;
  lineColor?: string;
  onMeasure?: (result: MeasureResult) => void;
  onClear?: () => void;
}
