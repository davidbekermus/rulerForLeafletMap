# RulerControl

A React component that adds an interactive distance-measurement tool to a [react-leaflet](https://react-leaflet.js.org/) map.

## Features

- Click to place points and draw measured segments on the map
- Rubber-band preview line follows the cursor between clicks
- Distance badge displayed at each segment's midpoint (with a × delete button)
- Hover tooltip shows distance-to-A and distance-to-B from the cursor
- A / B endpoint labels appear on hover
- Double-click to exit measuring mode
- Supports metric, imperial, and nautical unit systems
- Themed via MUI — adapts to light/dark palette automatically

---

## File structure

```
RulerControl/
├── RulerControl.tsx          # Component entry point (UI only)
├── RulerControl.types.ts     # Exported TypeScript types
├── RulerControl.styles.tsx   # MUI styled components + Leaflet GlobalStyles
├── useMeasurement.ts         # Hook — all Leaflet event handling & layer management
└── utils/
    ├── formatDistance.ts     # Converts raw metres → human-readable string
    └── leafletFactories.ts   # Helper factories for Leaflet layers
```

---

## Requirements

| Peer dependency    | Version |
|--------------------|---------|
| react              | ≥ 18    |
| react-leaflet      | ≥ 4     |
| leaflet            | ≥ 1.9   |
| @mui/material      | ≥ 5     |

`<RulerControl>` **must** be rendered inside a `<MapContainer>` — it calls `useMap()` internally via `useMeasurement`.

---

## Usage

```tsx
import { MapContainer, TileLayer } from 'react-leaflet';
import { useCallback } from 'react';
import RulerControl from './components/RulerControl/RulerControl';
import type { MeasureResult } from './components/RulerControl/RulerControl.types';

export default function App() {
  const handleMeasure = useCallback((result: MeasureResult) => {
    console.log(result.distanceDisplay); // e.g. "1.23 km"
  }, []);

  const handleClear = useCallback(() => {
    console.log('segment deleted');
  }, []);

  return (
    <MapContainer center={[51.505, -0.09]} zoom={13} style={{ height: '100vh' }}>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <RulerControl
        position="topright"
        unit="metric"
        lineColor="#2563eb"
        onMeasure={handleMeasure}
        onClear={handleClear}
      />
    </MapContainer>
  );
}
```

---

## Props

| Prop        | Type                                              | Default      | Description |
|-------------|---------------------------------------------------|--------------|-------------|
| `position`  | `'topright' \| 'topleft' \| 'bottomright' \| 'bottomleft'` | `'topright'` | Corner of the map where the button is placed. |
| `unit`      | `'metric' \| 'imperial' \| 'nautical'`            | `'metric'`   | Unit system for displayed distances. |
| `lineColor` | `string` (CSS color)                              | `'#2563eb'`  | Color applied to dots, lines, and the active button. |
| `onMeasure` | `(result: MeasureResult) => void`                 | —            | Called each time a segment is committed. |
| `onClear`   | `() => void`                                      | —            | Called when a segment is deleted via its × badge button. |

### `MeasureResult`

```ts
interface MeasureResult {
  start: L.LatLng;          // First click point
  end: L.LatLng;            // Second click point
  distance: number;         // Raw distance in metres (Haversine)
  distanceDisplay: string;  // Formatted string, e.g. "1.23 km", "0.66 mi"
}
```

> **Callback stability warning** — `onMeasure`, `onClear`, and any internally used `onExit` are listed in the measurement session's effect dependency array. Pass plain arrow functions and they will restart the session on every parent render. Always wrap them in `useCallback`.

---

## Unit systems

| `unit`      | Short distances      | Long distances  |
|-------------|----------------------|-----------------|
| `metric`    | meters (m)           | kilometres (km) |
| `imperial`  | feet (ft)            | miles (mi)      |
| `nautical`  | nautical miles (nm)  | nautical miles (nm) |

---

## Interaction model

| Action                  | Effect |
|-------------------------|--------|
| Click ruler button      | Enter measuring mode (crosshair cursor) |
| Click on map (1st)      | Place start point |
| Click on map (2nd+)     | Place next point, commit segment, emit `onMeasure` |
| Move mouse after 1st pt | Show rubber-band preview line + live distance badge |
| Hover a committed line  | Show A/B labels and tooltip with distance to each endpoint |
| Click × on badge        | Delete that segment, emit `onClear` |
| Double-click on map     | Exit measuring mode (committed segments remain) |
| Click ✕ button          | Exit measuring mode (committed segments remain) |
| Click ruler button again| Exit measuring mode (committed segments remain) |
| Component unmounts      | All layers removed from the map |

---

## Architecture notes

### Why `.tsx` for the styles file?

`RulerControl.styles.tsx` exports `RulerLeafletGlobalStyles`, a function that returns JSX (`<GlobalStyles />`). TypeScript requires the `.tsx` extension for any file that contains JSX.

### Two styling contexts

The component renders elements in two separate DOM environments:

**React DOM** (`RulerControlRoot`, `RulerIconButton`, `RulerStopButton`) — MUI `styled()` works normally here. Styles are attached via generated class names on React elements.

**Leaflet DOM** (badges, endpoint labels, hover tooltip) — Leaflet creates these as raw HTML strings injected into its own overlay pane, outside React's virtual DOM. `styled()` cannot reach them. `RulerLeafletGlobalStyles` uses MUI `<GlobalStyles>` to inject a `<style>` tag into `document.head`, keeping all styles co-located in one file while giving full theme access via `(theme) => ({...})`.

### Dot reference counting

Each click places a `CircleMarker` dot. Adjacent segments share their endpoint dots. A `refCount` field on each `DotEntry` tracks how many segments hold that dot. When a segment is deleted, both its endpoint dots are released; a dot is only removed from the map when its `refCount` reaches zero. This prevents orphan or missing dots when individual segments are deleted.

### Click debounce

Leaflet fires both `click` and `dblclick` for a double-click. Without debouncing, the first click of a double-click would place a point before the `dblclick` handler exits measuring mode, leaving an orphan dot. A 220 ms timer on the click handler lets `dblclick` cancel the pending click.
