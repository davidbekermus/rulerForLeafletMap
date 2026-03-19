import { createTheme } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    /**
     * Custom colour tokens specific to the RulerControl feature.
     * Grouped under `ruler` to avoid polluting the top-level palette namespace
     * and to make it obvious where each token is consumed.
     */
    ruler: {
      /** Inactive button hover background — slightly off-white grey. */
      buttonHoverBg: string;
      /** Muted slate — tooltip row labels, delete button resting colour. */
      mutedText: string;
      /** Dark slate — hover tooltip background. */
      tooltipBg: string;
      /** Near-white — tooltip distance value text on the dark background. */
      tooltipValueText: string;
      /** Very light red — delete badge button hover background. */
      deleteHoverBg: string;
      /** Lightest red — stop button hover background. */
      stopHoverBg: string;
      /** Darkest blue — active button hover border (darker than primary.dark). */
      primaryDarker: string;
    };
  }

  // PaletteOptions is what you pass to createTheme() — same keys but all optional.
  interface PaletteOptions {
    ruler?: Partial<Palette['ruler']>;
  }
}

const theme = createTheme({
  palette: {
    // Primary — the blue used for the active toggle button and Leaflet layers.
    // In the real project this should already be set; the lineColor prop on
    // <RulerControl> should be passed as theme.palette.primary.main so the
    // Leaflet layers (dots, polylines) match the button colour.
    primary: {
      main: '#2563eb',          // blue-600 — active button fill, default lineColor
      dark: '#1d4ed8',          // blue-700 — active button border & hover fill
      contrastText: '#ffffff',  // icon colour on the active button
    },

    // Success — used for the "A" (start) endpoint label and its tooltip dot.
    success: {
      main: '#16a34a',          // green-600
      contrastText: '#ffffff',
    },

    // Error — used for the "B" (end) endpoint label, delete button hover,
    // and stop button hover state.
    error: {
      main: '#e11d48',          // rose-600
      light: '#fda4af',         // rose-300 — stop button hover border
      contrastText: '#ffffff',
    },

    // Text — overriding MUI defaults to match the component's design tokens.
    text: {
      primary: '#1e293b',       // slate-800 — badge distance text, heavy UI text
      secondary: '#555555',     // button icon resting colour
      disabled: '#888888',      // stop button resting text colour
    },

    // Background
    background: {
      paper: '#ffffff',         // button and badge backgrounds
    },

    // Divider — the default border colour for buttons and badges.
    // MUI uses this as rgba(0,0,0,0.12); we tighten it slightly.
    divider: 'rgba(0,0,0,0.15)',

    // ── Custom ruler namespace ────────────────────────────────────────────
    // Colours that don't map cleanly to a standard MUI role.
    ruler: {
      buttonHoverBg:    '#f4f4f4',  // neutral grey — inactive button hover
      mutedText:        '#94a3b8',  // slate-400 — tooltip labels, delete resting
      tooltipBg:        '#1e293b',  // slate-800 — dark tooltip background
      tooltipValueText: '#f8fafc',  // slate-50  — tooltip distance values
      deleteHoverBg:    '#fee2e2',  // red-100   — delete badge hover background
      stopHoverBg:      '#fff1f2',  // rose-50   — stop button hover background
      primaryDarker:    '#1e40af',  // blue-800  — active button deepest hover border
    },
  },
});

export default theme;
