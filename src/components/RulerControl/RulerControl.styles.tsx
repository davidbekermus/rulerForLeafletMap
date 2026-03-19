/**
 * This file has two distinct sections because the feature renders in two
 * separate DOM environments:
 * 
 * ├─────────────────────────────────────────────────────────────────────┤
 * │  SECTION B — Leaflet DOM (MUI GlobalStyles)                         │
 * │  Distance badges, A/B endpoint labels, and hover tooltips are       │
 * │  created by Leaflet via L.divIcon / L.tooltip as raw HTML strings.  │
 * │  They are injected directly into Leaflet's own overlay pane —       │
 * │  completely outside React's virtual DOM. MUI styled() cannot reach  │
 * │  them. GlobalStyles is used instead to inject their CSS into        │
 * │  document.head so the class names in the HTML strings are styled.   │
 * │                                                                     │
 * │  GlobalStyles accepts `styles` as a FUNCTION — (theme) => ({...})  │
 * │  — which gives the same theme access as styled() does.              │
 * └─────────────────────────────────────────────────────────────────────┘
 *
 * WHY .tsx EXTENSION?
 * This file exports a JSX-returning function (RulerLeafletGlobalStyles).
 * TypeScript requires .tsx for any file containing JSX.
 */

import { styled } from '@mui/material/styles';
import GlobalStyles from '@mui/material/GlobalStyles';
import type { Position } from './RulerControl.types';

// =============================================================================
// SECTION A — React DOM elements
// =============================================================================

/**
 * Outer wrapper for the button control, positioned absolutely over the map.
 *
 * WHY $mapPosition (the $ prefix)?
 * MUI's styled() forwards all props to the underlying DOM element by default.
 * Passing `mapPosition="topright"` would render <div mapPosition="topright">
 * in the HTML — an invalid attribute that React warns about in the console.
 * Emotion treats any prop whose name starts with $ as a "transient prop":
 * available to the style function, stripped before the DOM render.
 */
export const RulerControlRoot = styled('div')<{ $mapPosition: Position }>(
  ({ theme, $mapPosition }) => {
    const positions: Record<Position, object> = {
      topright:    { top: theme.spacing(10),   right: theme.spacing(1.25) },
      topleft:     { top: theme.spacing(10),   left:  theme.spacing(1.25) },
      bottomright: { bottom: theme.spacing(3.75), right: theme.spacing(1.25) },
      bottomleft:  { bottom: theme.spacing(3.75), left:  theme.spacing(1.25) },
    };

    return {
      position: 'absolute',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      gap: theme.spacing(0.5),       // 4px gap between the two buttons
      ...positions[$mapPosition],
    };
  }
);

/**
 * The ruler toggle button — switches measuring mode on and off.
 *
 * $isActive is a transient prop ($ prefix) that switches the button between
 * its two visual states. Using a prop-driven style function means there is
 * exactly one place (here) that defines both states — no className toggling,
 * no separate CSS classes.
 */
export const RulerIconButton = styled('button')<{ $isActive?: boolean }>(
  ({ theme, $isActive }) => ({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: theme.spacing(4.25),
    height: theme.spacing(4.25),
    background: $isActive
      ? theme.palette.primary.main
      : theme.palette.background.paper,
    border: `2px solid ${$isActive
      ? theme.palette.primary.dark
      : 'rgba(0,0,0,0.2)'}`,
    borderRadius: theme.shape.borderRadius,  // matches Leaflet controls
    cursor: 'pointer',
    padding: theme.spacing(0.75),
    color: $isActive
      ? theme.palette.primary.contrastText
      : theme.palette.text.secondary,
    transition: 'background 0.15s, color 0.15s, border-color 0.15s',

    // Emotion nested selector — styles the SVG icon child element.
    '& svg': {
      width: theme.spacing(2.25),
      height: theme.spacing(2.25),
      display: 'block',
    },

    // Emotion pseudo-class — returns a different object per active state
    // so the hover colour matches the button's current mode.
    '&:hover': $isActive
      ? {
          background: theme.palette.primary.dark,
          borderColor: theme.palette.ruler.primaryDarker,
        }
      : {
          background: theme.palette.ruler.buttonHoverBg,
          borderColor: 'rgba(0,0,0,0.4)',
          color: theme.palette.text.primary,
        },
  })
);

/**
 * The "stop measuring" button — shown while active, exits mode but keeps lines.
 * Fixed styles only (no state-driven props).
 */
export const RulerStopButton = styled('button')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: theme.spacing(4.25),
  height: theme.spacing(4.25),
  background: theme.palette.background.paper,
  border: `2px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  cursor: 'pointer',
  padding: theme.spacing(0.75),             
  fontSize: 14,
  fontWeight: 600,
  lineHeight: 1,
  color: theme.palette.text.disabled,
  transition: 'background 0.15s, color 0.15s, border-color 0.15s',
  '&:hover': {
    color: theme.palette.error.main,
    borderColor: theme.palette.error.light,
    background: theme.palette.ruler.stopHoverBg,
  },
}));

// =============================================================================
// SECTION B — Leaflet DOM elements
//
// HOW LEAFLET RENDERS THESE ELEMENTS
// ────────────────────────────────────
// When the user places or hovers a segment, useMeasurement.ts calls Leaflet
// APIs like L.marker({ icon: L.divIcon({ html: '...' }) }) and L.tooltip().
// Leaflet injects those HTML strings as real DOM nodes directly into its own
// overlay pane (<div class="leaflet-pane leaflet-overlay-pane">), which is a
// sibling of the React root — never touched by React's reconciler.
//
// WHY MUI styled() CANNOT STYLE THEM
// ────────────────────────────────────
// styled() generates a CSS class name and applies it to a React element via
// its className prop. Leaflet's divIcon elements are not React elements —
// there is no props system to attach a generated class name to. The only
// way to style them is via plain class names already embedded in Leaflet's
// HTML template strings (e.g. "ruler-badge-content").
//
// WHY MUI GlobalStyles IS THE RIGHT SOLUTION
// ────────────────────────────────────────────
// <GlobalStyles> (backed by Emotion) injects a <style> tag into document.head
// at runtime — exactly like importing a .css file, but written in TypeScript
// and living in this file. All Leaflet-side styles stay co-located with
// the React-side styles.
//
// Key behaviours:
//   • Theme access: `styles` accepts a FUNCTION — (theme) => ({...}) — giving
//     the same palette / spacing access as styled() style functions do.
//     This is how theme colours flow into Leaflet-rendered elements.
//   • Deduplication: Emotion only injects the <style> tag once even if
//     <RulerLeafletGlobalStyles> is rendered by multiple mounted instances.
//   • Collision-safe: every class name is prefixed with "ruler-".
//   • Flat selectors only: GlobalStyles does not support nested selectors
//     the way styled() does. Every rule must be a top-level key with the
//     full selector string (including pseudo-classes and pseudo-elements).
//     This is fine here — all rules are naturally flat.
//
// USAGE IN THE COMPONENT
// ────────────────────────
// <RulerLeafletGlobalStyles /> is rendered once at the top of RulerControl's
// JSX. That single render injects all the styles below into document.head.
// =============================================================================

export function RulerLeafletGlobalStyles() {
  return (
    <GlobalStyles
      styles={(theme) => ({
        // ── Distance badge ────────────────────────────────────────────────
        // L.divIcon creates a <div class="ruler-badge"> container. Leaflet
        // applies its own background/border to divIcon wrappers by default;
        // we override them to transparent so only our pill is visible.
        '.ruler-badge': {
          background: 'transparent !important',
          border: 'none !important',
          overflow: 'visible !important',
        },

        // The visible pill positioned at the midpoint of each segment.
        // position:absolute + transform centres it over the Leaflet anchor point.
        '.ruler-badge-content': {
          display: 'inline-flex',
          alignItems: 'center',
          gap: theme.spacing(0.5),                  
          position: 'absolute',
          transform: `translate(-50%, calc(-50% - ${theme.spacing(2.25)}))`,
          background: theme.palette.background.paper,
          border: `1.5px solid ${theme.palette.divider}`,
          borderRadius: theme.spacing(2.5),
          padding: `${theme.spacing(0.25)} ${theme.spacing(0.5)} ${theme.spacing(0.25)} ${theme.spacing(1)}`,
          fontSize: 11,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          boxShadow: '0 1px 5px rgba(0,0,0,0.18)',
          whiteSpace: 'nowrap',
          cursor: 'default',
        },

        // The distance text inside the badge pill.
        '.ruler-badge-text': {
          fontWeight: 600,
          color: theme.palette.text.primary,
        },

        // The × delete button inside the badge pill.
        '.ruler-badge-delete': {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: theme.spacing(2),
          height: theme.spacing(2),
          border: 'none',
          borderRadius: '50%',
          background: 'transparent',
          color: theme.palette.ruler.mutedText,
          fontSize: 12,
          lineHeight: 1,
          cursor: 'pointer',
          padding: 0,
          transition: 'background 0.1s, color 0.1s',
        },

        // Pseudo-class written as a top-level key (GlobalStyles is flat-only).
        '.ruler-badge-delete:hover': {
          background: theme.palette.ruler.deleteHoverBg,
          color: theme.palette.error.main,
        },

        // ── A / B endpoint labels ─────────────────────────────────────────
        '.ruler-endpoint-label': {
          background: 'transparent !important',
          border: 'none !important',
          overflow: 'visible !important',
        },

        // Shared layout for both circle labels.
        // Multi-selector as a single key — valid in GlobalStyles.
        '.ruler-label-a, .ruler-label-b': {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'absolute',
          transform: 'translate(-50%, -160%)',      // floats above the endpoint dot
          width: theme.spacing(2.5),
          height: theme.spacing(2.5),
          borderRadius: '50%',
          fontSize: 11,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: 700,
          color: theme.palette.common.white,
          boxShadow: '0 1px 4px rgba(0,0,0,0.35)',
          pointerEvents: 'none',
        },

        '.ruler-label-a': { background: theme.palette.success.main }, // green — start
        '.ruler-label-b': { background: theme.palette.error.main },   // red   — end

        // ── Hover tooltip ─────────────────────────────────────────────────
        // Rendered by L.tooltip({ className: 'ruler-line-tooltip' }).
        '.ruler-line-tooltip': {
          background: theme.palette.ruler.tooltipBg,
          border: 'none !important',
          borderRadius: theme.spacing(1),  // twice the base border-radius
          padding: `${theme.spacing(0.875)} ${theme.spacing(1.5)}`,
          boxShadow: '0 3px 10px rgba(0,0,0,0.3)',
          pointerEvents: 'none',
        },

        // Hides the white drop-shadow arrow Leaflet adds via ::before.
        // Pseudo-element as a top-level key — valid in GlobalStyles.
        '.ruler-line-tooltip::before': {
          display: 'none !important',
        },

        // ── Tooltip content ───────────────────────────────────────────────
        '.ruler-tt-row': {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: theme.spacing(2),  
          lineHeight: 1.6,
        },

        '.ruler-tt-label': {
          display: 'flex',
          alignItems: 'center',
          gap: theme.spacing(0.625),              
          fontSize: 11,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          color: theme.palette.ruler.mutedText,
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
        },

        // Small coloured dot (A or B) inside the tooltip row label.
        '.ruler-tt-dot': {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: theme.spacing(1.875),
          height: theme.spacing(1.875),
          borderRadius: '50%',
          fontSize: 9,
          fontWeight: 700,
          color: theme.palette.common.white,
          flexShrink: 0,
        },

        '.ruler-tt-dot--a': { background: theme.palette.success.main },
        '.ruler-tt-dot--b': { background: theme.palette.error.main },

        // The formatted distance value on the right side of each row.
        '.ruler-tt-value': {
          fontSize: 13,
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontWeight: 600,
          color: theme.palette.ruler.tooltipValueText,
        },
      })}
    />
  );
}
