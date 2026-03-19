import { useTheme } from '@mui/material/styles';
import { MapContainer, TileLayer } from 'react-leaflet';
import RulerControl from './components/RulerControl/RulerControl';
import './App.css';

export default function App() {
  // useTheme() reads the theme injected by ThemeProvider in main.tsx.
  // Passing primary.main as lineColor connects the Leaflet layer colour
  // (dots and polylines — drawn outside React's DOM) to the same blue
  // as the styled button, so both update together when the theme changes.
  const theme = useTheme();

  return (
    <MapContainer center={[51.505, -0.09]} zoom={13} className="map-container">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <RulerControl
        position="topright"
        unit="metric"
        lineColor={theme.palette.primary.main}
      />
    </MapContainer>
  );
}
