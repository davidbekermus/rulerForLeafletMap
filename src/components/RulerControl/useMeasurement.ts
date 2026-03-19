/**
 * useMeasurement.ts
 *
 * Custom hook that owns the entire distance measurement session.
 * This is the "feature logic" file — all Leaflet event handling, layer
 * creation, and cleanup live here so RulerControl.tsx stays pure UI.
 *
 * ⚠ IMPORTANT: This hook calls useMap() from react-leaflet internally.
 *   It must be used inside a component that is a descendant of <MapContainer>.
 *   Using it outside that context will throw a react-leaflet context error.
 *
 * ⚠ CALLBACK STABILITY: onMeasure, onClear, and onExit are listed in the
 *   session effect's dependency array. If the parent passes plain arrow
 *   functions (not wrapped in useCallback), those references change on every
 *   render and the measurement session restarts. Always pass stable callbacks.
 */

import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Unit, MeasureResult } from './RulerControl.types';
import { formatDistance } from './utils/formatDistance';
import { midpoint, makeEndpointLabel } from './utils/leafletFactories';

// Each click places a dot on the map. A dot can be shared by two adjacent
// segments (the end of one segment is the start of the next). refCount tracks
// how many segments are currently referencing this dot so we only remove it
// from the map when the last segment that owns it is deleted.
// ---------------------------------------------------------------------------
interface DotEntry {
  layer: L.CircleMarker;
  refCount: number;
}

export interface UseMeasurementParams {
  /** Whether measuring mode is currently active. */
  active: boolean;
  /** Unit system for distance display. */
  unit: Unit;
  /** CSS colour applied to dots, lines, and the preview. */
  lineColor: string;
  /**
   * Fired after each segment is committed (second click onward).
   * ⚠ Wrap in useCallback — see file header note on callback stability.
   */
  onMeasure?: (result: MeasureResult) => void;
  /**
   * Fired when the user deletes an individual segment via the × badge button.
   * ⚠ Wrap in useCallback — see file header note on callback stability.
   */
  onClear?: () => void;
  /**
   * Fired when the user double-clicks the map to exit measuring mode.
   * The component passes () => setActive(false) here.
   * ⚠ Wrap in useCallback — see file header note on callback stability.
   */
  onExit?: () => void;
}

export interface UseMeasurementReturn {
  /**
   * Ref attached to the button container div in RulerControl.tsx.
   * The hook uses it to call L.DomEvent.disableClickPropagation so button
   * clicks don't fall through to the Leaflet map below.
   */
  controlRef: React.RefObject<HTMLDivElement | null>;
}

export function useMeasurement({
  active,
  unit,
  lineColor,
  onMeasure,
  onClear,
  onExit,
}: UseMeasurementParams): UseMeasurementReturn {
  const map = useMap();

  // allLayersRef — master list of every Leaflet layer this hook has added to
  //   the map. Used only in the unmount cleanup to remove everything at once.
  const allLayersRef = useRef<L.Layer[]>([]);

  // controlRef — returned to the component so it can attach it to its root div.
  //   The one-time effect below uses it to block click propagation.
  const controlRef = useRef<HTMLDivElement>(null);

  // hoverTipRef — the shared L.Tooltip instance reused across all segments.
  //   Created fresh each time a measurement session starts (active → true).
  const hoverTipRef = useRef<L.Tooltip | null>(null);

  // ── One-time setup ──────────────────────────────────────────────────────
  // Prevents clicks on the button control from registering as map clicks.
  // Must run after the component mounts so controlRef.current is available.
  useEffect(() => {
    if (controlRef.current) L.DomEvent.disableClickPropagation(controlRef.current);
  }, []);

  // ── Measurement session ─────────────────────────────────────────────────
  // This effect runs whenever `active` flips to true. It registers Leaflet
  // event handlers and returns a cleanup function that removes them when
  // active flips back to false (or when any dep changes).
  //
  // Session model:
  //   • Each click places a dot and, if it is not the first click, draws a
  //     segment from the previous dot to the new one.
  //   • Each segment is independent: it owns its own visual layers (polyline,
  //     hit area, badge) and can be deleted individually via its × button.
  //   • Dots are shared: the end dot of segment N is the start dot of
  //     segment N+1. refCount ensures a dot stays on the map as long as at
  //     least one segment references it.
  useEffect(() => {
    if (!active) return;

    // prevEntry tracks the last placed dot so each new click can form a segment.
    let prevEntry: DotEntry | null = null;

    // Rubber-band preview — a dashed line + distance badge that follows the
    // cursor after the first click, before the user commits the second point.
    let previewLine: L.Polyline | null = null;
    let previewTip: L.Marker | null = null;

    map.doubleClickZoom.disable();
    map.getContainer().style.cursor = 'crosshair';

    // Shared tooltip for all segments' hover state (one instance, repositioned).
    hoverTipRef.current = L.tooltip({ className: 'ruler-line-tooltip', sticky: false });

    function removePreview() {
      if (previewLine) { map.removeLayer(previewLine); previewLine = null; }
      if (previewTip)  { previewTip.remove(); previewTip = null; }
    }

    // ── Mouse move: update rubber-band preview when straching─────────
    function handleMouseMove(e: L.LeafletMouseEvent) {
      if (!prevEntry) return; // no first point yet — nothing to preview

      const from = prevEntry.layer.getLatLng();
      const to   = e.latlng;
      const dist = from.distanceTo(to);

      // Reuse the existing previewLine layer instead of removing/recreating it
      // on every mouse move — avoids unnecessary DOM churn.
      if (!previewLine) {
        previewLine = L.polyline([from, to], {
          color: lineColor,
          weight: 3.5,
          opacity: 0.7,
          dashArray: '8 6',
          interactive: false,
        }).addTo(map);
      } else {
        previewLine.setLatLngs([from, to]);
      }

      // Same reuse pattern for the live distance badge.
      if (!previewTip) {
        previewTip = L.marker(to, {
          icon: L.divIcon({
            className: 'ruler-badge',
            html: `<span class="ruler-badge-content"><span class="ruler-badge-text">${formatDistance(dist, unit)}</span></span>`,
            iconSize: [0, 0],
          }),
          interactive: false,
          zIndexOffset: 1000,
        }).addTo(map);
      } else {
        previewTip.setLatLng(to);
        const el = previewTip.getElement();
        if (el) {
          const textEl = el.querySelector('.ruler-badge-text');
          if (textEl) textEl.textContent = formatDistance(dist, unit);
        }
      }
    }

    map.on('mousemove', handleMouseMove);

    // ── Click: place a dot and (after the first) commit a segment ─────────
    function handleClick(e: L.LeafletMouseEvent) {
      const currentPt = e.latlng;

      removePreview();

      // Place a dot at the clicked location.
      const dotLayer = L.circleMarker(currentPt, {
        radius: 7,
        color: '#fff',
        fillColor: lineColor,
        fillOpacity: 1,
        weight: 2.5,
        interactive: false,
      }).addTo(map);
      allLayersRef.current.push(dotLayer);
      const currentEntry: DotEntry = { layer: dotLayer, refCount: 0 };

      if (prevEntry !== null) {
        // ── Build one independent segment ──────────────────────────────────
        const segStart = prevEntry;
        const segEnd   = currentEntry;
        const segPts: [L.LatLng, L.LatLng] = [
          segStart.layer.getLatLng(),
          segEnd.layer.getLatLng(),
        ];

        // Both endpoint dots now belong to this segment.
        segStart.refCount++;
        segEnd.refCount++;

        // segLayers holds all layers that belong exclusively to THIS segment
        // (i.e. NOT the shared dots). When this segment is deleted, only these
        // layers are removed; the dots are released via releaseDot().
        const segLayers: L.Layer[] = [];

        function addSeg<T extends L.Layer>(layer: T): T {
          allLayersRef.current.push(layer);
          segLayers.push(layer);
          return layer;
        }

        // Decrements a dot's ref count and removes it from the map if nothing
        // else is holding a reference to it.
        function releaseDot(entry: DotEntry) {
          entry.refCount--;
          if (entry.refCount <= 0) {
            map.removeLayer(entry.layer);
            allLayersRef.current = allLayersRef.current.filter(l => l !== entry.layer);
          }
        }

        // Visible dashed polyline.
        addSeg(
          L.polyline(segPts, {
            color: lineColor,
            weight: 3.5,
            opacity: 0.95,
            dashArray: '8 6',
            interactive: false,
          }).addTo(map)
        );

        // Invisible wide polyline used as the hover hit area.
        // 20px weight makes it easy to hover even thin lines.
        const hitPoly = addSeg(
          L.polyline(segPts, {
            color: lineColor,
            weight: 20,
            opacity: 0,
            interactive: true,
          }).addTo(map)
        );

        let labelA: L.Marker | null = null;
        let labelB: L.Marker | null = null;

        const tip = hoverTipRef.current!;

        // Show A/B endpoint labels when the user hovers this segment.
        hitPoly.on('mouseover', () => {
          labelA = makeEndpointLabel(segPts[0], 'A').addTo(map);
          labelB = makeEndpointLabel(segPts[1], 'B').addTo(map);
        });

        // Update tooltip content with live distance-to-A and distance-to-B.
        hitPoly.on('mousemove', (ev: L.LeafletMouseEvent) => {
          const toA = ev.latlng.distanceTo(segPts[0]);
          const toB = ev.latlng.distanceTo(segPts[1]);
          tip
            .setLatLng(ev.latlng)
            .setContent(
              `<div class="ruler-tt-row">` +
                `<span class="ruler-tt-label"><span class="ruler-tt-dot ruler-tt-dot--a">A</span> To A</span>` +
                `<span class="ruler-tt-value">${formatDistance(toA, unit)}</span>` +
              `</div>` +
              `<div class="ruler-tt-row">` +
                `<span class="ruler-tt-label"><span class="ruler-tt-dot ruler-tt-dot--b">B</span> To B</span>` +
                `<span class="ruler-tt-value">${formatDistance(toB, unit)}</span>` +
              `</div>`
            )
            .addTo(map);
        });

        hitPoly.on('mouseout', () => {
          tip.remove();
          if (labelA) { map.removeLayer(labelA); labelA = null; }
          if (labelB) { map.removeLayer(labelB); labelB = null; }
        });

        // Permanent distance badge at segment midpoint, includes × delete button.
        const segDist = segPts[0].distanceTo(segPts[1]);
        const mid = midpoint(segPts[0], segPts[1]);
        const badge = addSeg(
          L.marker(mid, {
            icon: L.divIcon({
              className: 'ruler-badge',
              html:
                `<span class="ruler-badge-content">` +
                  `<span class="ruler-badge-text">${formatDistance(segDist, unit)}</span>` +
                  `<button class="ruler-badge-delete" title="Delete this line">×</button>` +
                `</span>`,
              iconSize: [0, 0],
            }),
            interactive: true,
          }).addTo(map)
        );

        // Delete handler: removes only this segment's layers and releases its
        // dot references. Adjacent segments keep their shared dots if still
        // holding a reference.
        badge.on('click', (ev: L.LeafletMouseEvent) => {
          L.DomEvent.stopPropagation(ev.originalEvent);
          tip.remove();
          if (labelA) { map.removeLayer(labelA); labelA = null; }
          if (labelB) { map.removeLayer(labelB); labelB = null; }
          releaseDot(segStart);
          releaseDot(segEnd);
          segLayers.forEach(l => {
            map.removeLayer(l);
            allLayersRef.current = allLayersRef.current.filter(x => x !== l);
          });
          segLayers.length = 0;
          onClear?.();
        });

        onMeasure?.({
          start: segPts[0],
          end: segPts[1],
          distance: segDist,
          distanceDisplay: formatDistance(segDist, unit),
        });
      }

      prevEntry = currentEntry;
    }

    // ── Click debounce ─────────────────────────────────────────────────────
    // Leaflet fires both 'click' and 'dblclick' when the user double-clicks.
    // Without debouncing, the first click of a double-click would place a
    // point before the dblclick handler exits measuring mode — leaving an
    // orphan dot. The 220ms delay lets dblclick cancel the pending click.
    let clickTimer: ReturnType<typeof setTimeout> | null = null;

    const originalHandleClick = handleClick;
    function handleClickDebounced(e: L.LeafletMouseEvent) {
      if (clickTimer) clearTimeout(clickTimer);
      clickTimer = setTimeout(() => {
        clickTimer = null;
        originalHandleClick(e);
      }, 220);
    }

    function handleDblClick() {
      if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
      onExit?.(); // tells the component to flip active → false
    }

    map.on('click', handleClickDebounced);
    map.on('dblclick', handleDblClick);

    // ── Session cleanup ────────────────────────────────────────────────────
    // Runs when active becomes false OR when a dep (unit, lineColor, etc.)
    // changes. Re-attaches handlers with the fresh values.
    return () => {
      if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
      map.off('mousemove', handleMouseMove);
      map.off('click', handleClickDebounced);
      map.off('dblclick', handleDblClick);
      removePreview();
      map.doubleClickZoom.enable();
      map.getContainer().style.cursor = '';
      hoverTipRef.current?.remove();
    };
  }, [map, active, unit, lineColor, onMeasure, onClear, onExit]);

  // ── Unmount cleanup ──────────────────────────────────────────────────────
  // Removes every layer this hook ever added to the map when the component
  // unmounts entirely (e.g. navigating away). Runs independently from the
  // session effect so committed segments survive mode toggles.
  useEffect(() => () => {
    hoverTipRef.current?.remove();
    allLayersRef.current.forEach(l => map.removeLayer(l));
    map.doubleClickZoom.enable();
    map.getContainer().style.cursor = '';
  }, [map]);

  return { controlRef };
}
