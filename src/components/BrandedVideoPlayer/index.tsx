'use client'

import { Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export function BrandedVideoPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const playerRef = useRef<HTMLDivElement>(null)
  const [isMuted, setIsMuted] = useState(true)
  const [shouldLoad, setShouldLoad] = useState(false)

  useEffect(() => {
    const player = playerRef.current
    if (!player) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setShouldLoad(true)
      },
      { rootMargin: '200px' },
    )

    observer.observe(player)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const player = playerRef.current
    const video = videoRef.current
    if (!player || !video || !shouldLoad) return

    // Autoplay is only permitted while muted.
    video.muted = true

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          void video.play().catch(() => undefined)
        } else {
          video.pause()
        }
      },
      { threshold: 0.3 },
    )

    observer.observe(player)
    return () => observer.disconnect()
  }, [shouldLoad])

  function toggleMute() {
    const video = videoRef.current
    if (!video) return

    video.muted = !video.muted
    setIsMuted(video.muted)

    // Unmuting a video the observer paused should also resume it.
    if (!video.muted && video.paused) void video.play().catch(() => undefined)
  }

  return (
    <div className="relative" ref={playerRef}>
      <video
        aria-label="Attica Gold Company advertisement"
        className="block aspect-video w-full object-cover"
        loop
        muted
        playsInline
        preload="none"
        ref={videoRef}
      >
        {shouldLoad ? <source src="/attica_kannada.mp4" type="video/mp4" /> : null}
        Your browser does not support embedded video.
      </video>

      <button
        aria-label={isMuted ? 'Unmute advertisement' : 'Mute advertisement'}
        className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full border border-[#ffd276] bg-[#f4b83f] text-[#7a2b0c] shadow-lg transition hover:bg-[#ffd276] sm:bottom-4 sm:right-4"
        onClick={toggleMute}
        type="button"
      >
        {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </button>
    </div>
  )
}
