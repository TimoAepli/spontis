import * as L from 'leaflet';

/**
 * Grundkarte für alle Karten der App: OpenStreetMap-Kacheln (gratis, ohne API-Schlüssel).
 * Die Farben werden per CSS gedämpft (siehe .leaflet-tile-pane in styles.scss),
 * damit sich die blauen und orangen spontis-Pins gut abheben.
 */
export function addBaseTiles(map: L.Map): L.TileLayer {
  return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap',
  }).addTo(map);
}
