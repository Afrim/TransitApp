import { useEffect, useRef, useState } from 'react'
import { AD_DURATION } from '../CONFIG'

// ── Ad type definitions ───────────────────────────────────────────────────────

interface ImageAd {
  id: string
  type: 'image'
  src: string
  durationMs?: number
}

interface TextAd {
  id: string
  type: 'text'
  title: string
  subtitle?: string
  bgColor?: string
  accentColor?: string
  durationMs?: number
}

type Ad = ImageAd | TextAd

interface AdsConfig {
  ads: Ad[]
}

// ── Component ─────────────────────────────────────────────────────────────────

export function AdDisplay() {
  const [ads, setAds] = useState<Ad[]>([])
  const [adIndex, setAdIndex] = useState(0)
  const [visible, setVisible] = useState(true)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    fetch('/ads.config.json')
      .then((r) => r.json())
      .then((cfg: AdsConfig) => setAds(cfg.ads))
      .catch(() => {
        // Fallback ad if config fails to load
        setAds([
          {
            id: 'fallback',
            type: 'text',
            title: 'Autonomous Shuttle',
            subtitle: 'Safe · Clean · Connected',
            bgColor: '#0f172a',
            accentColor: '#22d3ee',
          },
        ])
      })
  }, [])

  useEffect(() => {
    if (ads.length === 0) return

    const current = ads[adIndex]
    const duration = current.durationMs ?? AD_DURATION

    timerRef.current = setTimeout(() => {
      // Fade out
      setVisible(false)
      setTimeout(() => {
        setAdIndex((i) => (i + 1) % ads.length)
        setVisible(true)
      }, 400)
    }, duration)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [ads, adIndex])

  if (ads.length === 0) {
    return <div className="w-full h-full bg-shuttle-bg" />
  }

  const ad = ads[adIndex]

  return (
    <div
      className="w-full h-full transition-opacity duration-400"
      style={{ opacity: visible ? 1 : 0 }}
    >
      {ad.type === 'image' ? (
        <ImageAdView ad={ad} />
      ) : (
        <TextAdView ad={ad} />
      )}
    </div>
  )
}

// ── Sub-views ─────────────────────────────────────────────────────────────────

function ImageAdView({ ad }: { ad: ImageAd }) {
  return (
    <div className="w-full h-full relative">
      <img
        src={ad.src}
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
      />
    </div>
  )
}

function TextAdView({ ad }: { ad: TextAd }) {
  const bg = ad.bgColor ?? '#0f172a'
  const accent = ad.accentColor ?? '#22d3ee'

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-6 px-16"
      style={{ background: bg }}
    >
      {/* Accent line */}
      <div
        className="w-24 h-1 rounded-full"
        style={{ background: accent }}
      />
      <h1
        className="text-6xl font-bold text-center leading-tight"
        style={{ color: '#f8fafc' }}
      >
        {ad.title}
      </h1>
      {ad.subtitle && (
        <p
          className="text-2xl font-medium text-center"
          style={{ color: accent }}
        >
          {ad.subtitle}
        </p>
      )}
      {/* Accent line bottom */}
      <div
        className="w-24 h-1 rounded-full"
        style={{ background: accent }}
      />
    </div>
  )
}
