// ─────────────────────────────────────────────────────────────────────────────
// CONFIG.ts — All tunable parameters for the Shuttle Display App
// ─────────────────────────────────────────────────────────────────────────────

// ── Display timings ───────────────────────────────────────────────────────────
export const INFO_DURATION = 30_000   // ms info screen stays visible
export const AD_DURATION = 10_000     // ms ad screen stays visible
export const TRANSITION_DURATION = 600 // ms fade transition between screens

// ── Map settings ─────────────────────────────────────────────────────────────
export const MAP_TILE_URL =
  'https://{a-c}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png'
export const MAP_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
export const MAP_INITIAL_ZOOM = 14
export const MAP_FOLLOW_ZOOM = 14     // zoom level when following shuttle
export const MAP_EASE_DURATION = 1000 // ms for map pan animation

// ── Shuttle simulation ────────────────────────────────────────────────────────
export const SIMULATION_SPEED_MULTIPLIER = 8 // multiples of real speed for demo
export const LOOP_ROUTE = true               // restart from beginning after final stop

// ── Stop proximity triggers ───────────────────────────────────────────────────
export const APPROACH_RADIUS_M = 120 // metres → triggers "APPROACHING" status
export const DOOR_OPEN_DELAY_MS = 2_000  // ms after "AT_STOP" before "DOOR_OPEN"
export const DWELL_TIME_MS = 12_000      // ms shuttle pauses at each stop

// ── Route definition ──────────────────────────────────────────────────────────
export interface Stop {
  id: string
  name: string
  coords: [number, number] // [lng, lat]
}

export interface Route {
  name: string
  lineNumber: string
  stops: Stop[]
}

export const ROUTE: Route = {
  name: 'City Express',
  lineNumber: 'CE-1',
  stops: [
    { id: 's1', name: 'Central Station',  coords: [24.9384, 60.1699] },
    { id: 's2', name: 'Kamppi',           coords: [24.9309, 60.1687] },
    { id: 's3', name: 'Ruoholahti',       coords: [24.9152, 60.1638] },
    { id: 's4', name: 'Lauttasaari',      coords: [24.8893, 60.1598] },
    { id: 's5', name: 'Koivusaari',       coords: [24.8699, 60.1561] },
    { id: 's6', name: 'Keilaniemi',       coords: [24.8298, 60.1770] },
    { id: 's7', name: 'Tapiola Terminal', coords: [24.8057, 60.1757] },
  ],
}

// Speed used for ETA calculation (km/h) — should match simulation
export const SHUTTLE_SPEED_KMH = 30

// ── Upcoming stops to show in StopList ────────────────────────────────────────
export const UPCOMING_STOPS_COUNT = 4

// ── Kiosk mode ────────────────────────────────────────────────────────────────
// Controlled via VITE_KIOSK environment variable.
// .env.development sets VITE_KIOSK=false → kiosk off during `npm run dev`
// .env.production  sets VITE_KIOSK=true  → kiosk on for production builds
// Override locally (git-ignored): echo "VITE_KIOSK=true" > .env.development.local
export const KIOSK_MODE: boolean = import.meta.env.VITE_KIOSK !== 'false'
