/**
 * leafletFactories.ts
 *
 * Small factory functions that create Leaflet layer instances used by the
 * measurement feature. Grouped here because they share a single dependency
 * (Leaflet) and are all "build me a layer" helpers with no side effects.
 */

import L from 'leaflet';

/**
 * Returns the geographic midpoint between two LatLng coordinates.
 * Used to position the distance badge at the centre of each segment.
 *
 * Simple arithmetic mean of lat/lng — accurate enough for the short
 * distances typically measured on a map UI.
 */
export function midpoint(a: L.LatLng, b: L.LatLng): L.LatLng {
  return L.latLng((a.lat + b.lat) / 2, (a.lng + b.lng) / 2);
}

/**
 * Creates a Leaflet Marker that renders an "A" or "B" endpoint label.
 *
 * Uses L.divIcon so the label is a raw HTML element injected into Leaflet's
 * overlay pane. The CSS classes 'ruler-endpoint-label' and 'ruler-label-a' /
 * 'ruler-label-b' are injected globally by RulerLeafletGlobalStyles in
 * RulerControl.styles.tsx — see that file for the visual styling.
 *
 * The marker is non-interactive (pointer-events handled by the parent
 * polyline hit area) and has a zIndexOffset so it renders above the lines.
 *
 * @param latlng - Geographic position of the endpoint
 * @param letter - 'A' (start) or 'B' (end) — determines CSS class and text
 */
export function makeEndpointLabel(latlng: L.LatLng, letter: string): L.Marker {
  return L.marker(latlng, {
    icon: L.divIcon({
      className: 'ruler-endpoint-label',
      html: `<span class="ruler-label-${letter.toLowerCase()}">${letter}</span>`,
      // iconSize [0,0] means Leaflet uses the element's natural size for
      // positioning rather than a fixed anchor box — the CSS transform in
      // .ruler-label-a/.ruler-label-b handles the visual offset instead.
      iconSize: [0, 0],
    }),
    interactive: false,
    zIndexOffset: 500,
  });
}
