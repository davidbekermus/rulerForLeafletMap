import { useCallback, useState } from 'react';
import {
  RulerControlRoot,
  RulerIconButton,
  RulerStopButton,
  RulerLeafletGlobalStyles,
} from './RulerControl.styles';
import { useMeasurement } from './useMeasurement';
import type { RulerControlProps } from './RulerControl.types';

export default function RulerControl({
  position = 'topright',
  unit = 'metric',
  lineColor = '#2563eb',
  onMeasure,
  onClear,
}: RulerControlProps) {
  const [active, setActive] = useState(false);

  // Stable reference for the dblclick exit callback.
  // useCallback prevents the measurement session from restarting on every
  // render — see the callback stability note in useMeasurement.ts.
  const handleExit = useCallback(() => setActive(false), []);

  // controlRef is returned by the hook and attached to the root div below.
  // The hook uses it to block Leaflet from receiving clicks on the buttons.
  const { controlRef } = useMeasurement({
    active,
    unit,
    lineColor,
    onMeasure,
    onClear,
    onExit: handleExit,
  });

  return (
    <>
      {/*
        RulerLeafletGlobalStyles injects CSS for Leaflet-rendered elements
        (badges, endpoint labels, hover tooltip) into document.head.
        See RulerControl.styles.tsx — Section B — for a full explanation of
        why GlobalStyles is needed here instead of styled().
      */}
      <RulerLeafletGlobalStyles />

      {/*
        $mapPosition is a transient prop ($ prefix) — it drives the
        position CSS inside the styled component but is never forwarded
        to the actual DOM element. See RulerControl.styles.tsx for details.
      */}
      <RulerControlRoot ref={controlRef} $mapPosition={position}>

        {/* Toggle button — activates/deactivates measuring mode */}
        <RulerIconButton
          $isActive={active}
          onClick={() => setActive(a => !a)}
          title={active ? 'Stop measuring' : 'Measure distance'}
        >
          {/* Ruler / tape-measure icon (inline SVG, no icon library needed) */}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21.3 8.7 8.7 21.3c-1 1-2.5 1-3.4 0l-2.6-2.6c-1-1-1-2.5 0-3.4L15.3 2.7c1-1 2.5-1 3.4 0l2.6 2.6c1 1 1 2.5 0 3.4Z" />
            <path d="m7.5 10.5 2 2" />
            <path d="m10.5 7.5 2 2" />
            <path d="m13.5 4.5 2 2" />
            <path d="m4.5 13.5 2 2" />
          </svg>
        </RulerIconButton>

        {/*
          Stop button — only visible while measuring.
          Exits measuring mode but keeps all committed lines on the map.
          (Double-clicking the map also exits via the onExit callback above.)
        */}
        {active && (
          <RulerStopButton
            onClick={() => setActive(false)}
            title="Stop measuring (keeps lines)"
          >
            ✕
          </RulerStopButton>
        )}

      </RulerControlRoot>
    </>
  );
}
