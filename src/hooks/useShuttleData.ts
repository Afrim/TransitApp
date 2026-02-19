import { useEffect, useRef, useState } from 'react'
import {
  ROUTE,
  SIMULATION_SPEED_MULTIPLIER,
  APPROACH_RADIUS_M,
  DOOR_OPEN_DELAY_MS,
  DWELL_TIME_MS,
  SHUTTLE_SPEED_KMH,
  LOOP_ROUTE,
} from '../CONFIG'

// ── Types ─────────────────────────────────────────────────────────────────────

export type ShuttleStatus = 'IN_TRANSIT' | 'APPROACHING' | 'AT_STOP' | 'DOOR_OPEN'

export interface UpcomingStop {
  id: string
  name: string
  etaSeconds: number
}

export interface ShuttleState {
  position: [number, number]       // [lng, lat]
  status: ShuttleStatus
  currentStopIndex: number | null  // index of the stop we are currently at
  nextStopIndex: number            // index of the next stop we're heading to
  completedSegmentIndex: number    // how many legs of the route are fully done
  upcomingStops: UpcomingStop[]    // next N stops with ETAs
}

// ── Haversine distance (metres) ───────────────────────────────────────────────

function haversineM(
  [lng1, lat1]: [number, number],
  [lng2, lat2]: [number, number],
): number {
  const R = 6_371_000
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

// ── Linear interpolation between two coords ───────────────────────────────────

function lerp(
  a: [number, number],
  b: [number, number],
  t: number,
): [number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

// ── Simulation state (mutable ref, not React state) ───────────────────────────

interface SimState {
  segmentIndex: number       // which leg: from stops[segmentIndex] → stops[segmentIndex+1]
  segmentProgress: number    // 0..1 along current leg
  dwellRemaining: number     // ms remaining at current stop (0 = not dwelling)
  doorOpenAt: number | null  // timestamp when door opened (epoch ms)
  phase: 'TRANSIT' | 'DWELL'
}

const STOPS = ROUTE.stops
const SPEED_MS = (SHUTTLE_SPEED_KMH * 1000) / 3600 // m/s
const EFFECTIVE_SPEED = SPEED_MS * SIMULATION_SPEED_MULTIPLIER

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useShuttleData(): ShuttleState {
  const simRef = useRef<SimState>({
    segmentIndex: 0,
    segmentProgress: 0,
    dwellRemaining: 0,
    doorOpenAt: null,
    phase: 'TRANSIT',
  })
  const lastTsRef = useRef<number | null>(null)
  const rafRef = useRef<number>(0)

  const [state, setState] = useState<ShuttleState>(() =>
    buildState(simRef.current, STOPS[0].coords),
  )

  useEffect(() => {
    function tick(ts: number) {
      const dt = lastTsRef.current == null ? 0 : ts - lastTsRef.current
      lastTsRef.current = ts

      const sim = simRef.current
      const totalSegs = STOPS.length - 1

      if (sim.phase === 'DWELL') {
        sim.dwellRemaining -= dt

        if (sim.dwellRemaining <= 0) {
          // Leave stop — advance to next segment
          sim.phase = 'TRANSIT'
          sim.dwellRemaining = 0
          sim.doorOpenAt = null
          sim.segmentProgress = 0

          if (sim.segmentIndex < totalSegs - 1) {
            sim.segmentIndex++
          } else if (LOOP_ROUTE) {
            sim.segmentIndex = 0
          }
        }

        const stopPos = STOPS[sim.segmentIndex + 1]?.coords ?? STOPS[sim.segmentIndex].coords
        setState(buildState(sim, stopPos))
      } else {
        // TRANSIT
        const fromStop = STOPS[sim.segmentIndex]
        const toStop = STOPS[sim.segmentIndex + 1]

        const segLenM = haversineM(fromStop.coords, toStop.coords)
        const progressPerMs = EFFECTIVE_SPEED / 1000 / segLenM
        sim.segmentProgress = Math.min(1, sim.segmentProgress + progressPerMs * dt)

        const pos = lerp(fromStop.coords, toStop.coords, sim.segmentProgress)
        const distToNext = haversineM(pos, toStop.coords)

        if (sim.segmentProgress >= 1) {
          // Arrived at stop
          sim.phase = 'DWELL'
          sim.dwellRemaining = DWELL_TIME_MS
          sim.doorOpenAt = ts + DOOR_OPEN_DELAY_MS
          setState(buildState(sim, toStop.coords))
        } else {
          setState(buildState(sim, pos, distToNext))
        }
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  return state
}

// ── Derive ShuttleState from simulation state ─────────────────────────────────

function buildState(
  sim: SimState,
  position: [number, number],
  distToNext?: number,
): ShuttleState {
  const totalSegs = STOPS.length - 1

  if (sim.phase === 'DWELL') {
    const atIndex = sim.segmentIndex + 1 <= totalSegs ? sim.segmentIndex + 1 : 0
    const isDoorOpen =
      sim.doorOpenAt != null && performance.now() + performance.timeOrigin > sim.doorOpenAt

    const upcomingStops = buildUpcoming(atIndex + 1)

    return {
      position,
      status: isDoorOpen ? 'DOOR_OPEN' : 'AT_STOP',
      currentStopIndex: atIndex,
      nextStopIndex: (atIndex + 1) % STOPS.length,
      completedSegmentIndex: sim.segmentIndex,
      upcomingStops,
    }
  }

  // IN TRANSIT
  const nextIdx = sim.segmentIndex + 1
  const distM = distToNext ?? 0
  const etaSeconds = distM / EFFECTIVE_SPEED

  const isApproaching = distM < APPROACH_RADIUS_M

  const upcomingStops = buildUpcoming(nextIdx, distM)

  return {
    position,
    status: isApproaching ? 'APPROACHING' : 'IN_TRANSIT',
    currentStopIndex: null,
    nextStopIndex: nextIdx,
    completedSegmentIndex: sim.segmentIndex - 1,
    upcomingStops,
  }
}

function buildUpcoming(fromIndex: number, distToFirstM?: number): UpcomingStop[] {
  const result: UpcomingStop[] = []
  let accDist = distToFirstM ?? 0

  for (let i = fromIndex; i < STOPS.length && result.length < 5; i++) {
    if (i > fromIndex) {
      accDist += haversineM(STOPS[i - 1].coords, STOPS[i].coords)
    }
    const etaSeconds = Math.round(accDist / EFFECTIVE_SPEED)
    result.push({ id: STOPS[i].id, name: STOPS[i].name, etaSeconds })
  }

  return result
}
