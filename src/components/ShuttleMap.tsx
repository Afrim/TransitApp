import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import {
  MAP_TILE_URL,
  MAP_TILE_ATTRIBUTION,
  MAP_INITIAL_ZOOM,
  MAP_EASE_DURATION,
  ROUTE,
} from '../CONFIG'
import type { ShuttleState } from '../hooks/useShuttleData'

interface Props {
  shuttle: ShuttleState
}

// Build GeoJSON for the full route line
const allCoords = ROUTE.stops.map((s) => s.coords)

export function ShuttleMap({ shuttle }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markerRef = useRef<maplibregl.Marker | null>(null)
  const initializedRef = useRef(false)

  // ── Init map once ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || initializedRef.current) return
    initializedRef.current = true

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          'osm-tiles': {
            type: 'raster',
            tiles: [
              MAP_TILE_URL.replace('{a-c}', 'a'),
              MAP_TILE_URL.replace('{a-c}', 'b'),
              MAP_TILE_URL.replace('{a-c}', 'c'),
            ],
            tileSize: 256,
            attribution: MAP_TILE_ATTRIBUTION,
          },
        },
        layers: [{ id: 'osm', type: 'raster', source: 'osm-tiles' }],
      },
      center: shuttle.position,
      zoom: MAP_INITIAL_ZOOM,
      attributionControl: false,
      interactive: false, // passive display — no user interaction
    })

    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right',
    )

    map.on('load', () => {
      // ── Route lines ──────────────────────────────────────────────────────────
      map.addSource('route-completed', {
        type: 'geojson',
        data: buildCompletedLine(shuttle.completedSegmentIndex),
      })
      map.addLayer({
        id: 'route-completed',
        type: 'line',
        source: 'route-completed',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#475569', 'line-width': 4, 'line-opacity': 0.7 },
      })

      map.addSource('route-upcoming', {
        type: 'geojson',
        data: buildUpcomingLine(shuttle.completedSegmentIndex),
      })
      map.addLayer({
        id: 'route-upcoming',
        type: 'line',
        source: 'route-upcoming',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#22d3ee', 'line-width': 4 },
      })

      // ── Stop markers ─────────────────────────────────────────────────────────
      ROUTE.stops.forEach((stop, idx) => {
        const el = createStopDot(idx, shuttle)
        new maplibregl.Marker({ element: el })
          .setLngLat(stop.coords)
          .addTo(map)
      })

      // ── Shuttle marker ───────────────────────────────────────────────────────
      const shuttleEl = createShuttleMarker()
      const marker = new maplibregl.Marker({ element: shuttleEl, anchor: 'center' })
        .setLngLat(shuttle.position)
        .addTo(map)
      markerRef.current = marker
    })

    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
      initializedRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Update map on shuttle state change ───────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return

    // Pan to follow shuttle
    map.easeTo({ center: shuttle.position, duration: MAP_EASE_DURATION, zoom: MAP_INITIAL_ZOOM })

    // Update shuttle marker position
    markerRef.current?.setLngLat(shuttle.position)

    // Update route line colors
    const completedSrc = map.getSource('route-completed') as maplibregl.GeoJSONSource | undefined
    const upcomingSrc = map.getSource('route-upcoming') as maplibregl.GeoJSONSource | undefined
    completedSrc?.setData(buildCompletedLine(shuttle.completedSegmentIndex))
    upcomingSrc?.setData(buildUpcomingLine(shuttle.completedSegmentIndex))

    // Update stop dot colors — re-render each marker
    updateStopMarkers(shuttle)
  }, [shuttle])

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="absolute inset-0" />
    </div>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function buildCompletedLine(completedIdx: number) {
  const coords =
    completedIdx >= 0
      ? allCoords.slice(0, completedIdx + 2) // include endpoint of completed segment
      : []
  return {
    type: 'Feature' as const,
    geometry: { type: 'LineString' as const, coordinates: coords },
    properties: {},
  }
}

function buildUpcomingLine(completedIdx: number) {
  const startIdx = Math.max(0, completedIdx + 1)
  const coords = allCoords.slice(startIdx)
  return {
    type: 'Feature' as const,
    geometry: { type: 'LineString' as const, coordinates: coords },
    properties: {},
  }
}

function createStopDot(idx: number, shuttle: ShuttleState): HTMLElement {
  const el = document.createElement('div')
  el.dataset.stopIdx = String(idx)
  applyStopStyle(el, idx, shuttle)
  return el
}

function applyStopStyle(el: HTMLElement, idx: number, shuttle: ShuttleState) {
  const isCurrent = shuttle.currentStopIndex === idx
  const isNext = shuttle.nextStopIndex === idx
  const isPassed = idx <= shuttle.completedSegmentIndex

  let size = '10px'
  let bg = '#475569'
  let border = '2px solid #64748b'
  let zIndex = '1'

  if (isCurrent) {
    size = '18px'; bg = '#f59e0b'; border = '3px solid #fcd34d'; zIndex = '10'
  } else if (isNext) {
    size = '14px'; bg = '#22d3ee'; border = '2px solid #67e8f9'; zIndex = '5'
  } else if (isPassed) {
    bg = '#334155'; border = '1px solid #475569'
  }

  el.style.cssText = `
    width: ${size};
    height: ${size};
    border-radius: 50%;
    background: ${bg};
    border: ${border};
    cursor: default;
    position: relative;
    z-index: ${zIndex};
    transition: all 0.4s ease;
  `
}

// We store markers by stop index to update them later
const stopMarkerElements = new Map<number, HTMLElement>()

function updateStopMarkers(shuttle: ShuttleState) {
  stopMarkerElements.forEach((el, idx) => {
    applyStopStyle(el, idx, shuttle)
  })
}

function createShuttleMarker(): HTMLElement {
  const wrapper = document.createElement('div')
  wrapper.style.cssText = `
    position: relative;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
  `

  // Pulsing ring
  const ring = document.createElement('div')
  ring.style.cssText = `
    position: absolute;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: rgba(34, 211, 238, 0.2);
    animation: shuttle-pulse 1.5s ease-in-out infinite;
  `

  // Core dot
  const dot = document.createElement('div')
  dot.style.cssText = `
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #22d3ee;
    border: 3px solid #fff;
    position: relative;
    z-index: 1;
    box-shadow: 0 0 12px rgba(34, 211, 238, 0.8);
  `

  // Inject keyframes once
  if (!document.getElementById('shuttle-marker-style')) {
    const style = document.createElement('style')
    style.id = 'shuttle-marker-style'
    style.textContent = `
      @keyframes shuttle-pulse {
        0%, 100% { transform: scale(1); opacity: 0.8; }
        50% { transform: scale(1.6); opacity: 0.2; }
      }
    `
    document.head.appendChild(style)
  }

  wrapper.appendChild(ring)
  wrapper.appendChild(dot)
  return wrapper
}
