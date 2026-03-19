import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

// Leaflet CSS must be imported before any map component renders
import 'leaflet/dist/leaflet.css';

import App from './App';
import theme from './theme';

/**
 * ThemeProvider makes `theme` available to every component in the tree via
 * MUI's React context. Components access it through:
 *   - The `theme` argument in styled() style functions
 *   - The useTheme() hook
 *   - The `sx` prop
 *
 * CssBaseline applies a consistent CSS reset (box-sizing, margin removal,
 * font defaults) scoped to the theme — equivalent to normalize.css but
 * respects the theme's typography settings.
 */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </StrictMode>
);
