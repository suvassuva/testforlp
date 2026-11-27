'use client'

import { useEffect, useRef, useState } from 'react'

const FRAME = 48
const IDLE_FRAMES = 12
const RUN_FRAMES = 6
const DISPLAY_SIZE = 56
const SCALE = DISPLAY_SIZE / FRAME
const TRACK_HEIGHT = 56
const DODGE_RADIUS = 70
const RUN_DURATION_MS = 450
const RANDOM_RUN_MIN_MS = 2500
const RANDOM_RUN_MAX_MS = 6000
const JUMP_DURATION_MS = 350
const JUMP_HEIGHT = 22
const JUMP_NUDGE = 26
const JUMP_COOLDOWN_MS = 500

export function SidebarCat() {
  const trackRef = useRef<HTMLDivElement>(null)
  const [trackWidth, setTrackWidth] = useState(0)
  const [x, setX] = useState(0)
  const [running, setRunning] = useState(false)
  const [facingLeft, setFacingLeft] = useState(false)
  const [jumping, setJumping] = useState(false)
  const runTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wanderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const jumpTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastJumpAtRef = useRef(0)
  const xRef = useRef(0)

  useEffect(() => {
    xRef.current = x
  }, [x])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0
      setTrackWidth(width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const moveTo = (targetX: number) => {
    if (!trackWidth) return
    const clamped = Math.max(0, Math.min(trackWidth - DISPLAY_SIZE, targetX))
    setFacingLeft(clamped < xRef.current)
    setRunning(true)
    setX(clamped)
    if (runTimeoutRef.current) clearTimeout(runTimeoutRef.current)
    runTimeoutRef.current = setTimeout(() => setRunning(false), RUN_DURATION_MS)
  }

  const randomSpot = () => Math.random() * Math.max(0, trackWidth - DISPLAY_SIZE)

  // idle wandering: while not hovered, occasionally run to a random spot
  useEffect(() => {
    if (!trackWidth) return

    function scheduleWander() {
      const delay = RANDOM_RUN_MIN_MS + Math.random() * (RANDOM_RUN_MAX_MS - RANDOM_RUN_MIN_MS)
      wanderTimerRef.current = setTimeout(() => {
        moveTo(randomSpot())
        scheduleWander()
      }, delay)
    }

    scheduleWander()
    return () => {
      if (wanderTimerRef.current) clearTimeout(wanderTimerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- moveTo/randomSpot are stable per trackWidth
  }, [trackWidth])

  useEffect(
    () => () => {
      if (runTimeoutRef.current) clearTimeout(runTimeoutRef.current)
      if (wanderTimerRef.current) clearTimeout(wanderTimerRef.current)
      if (jumpTimeoutRef.current) clearTimeout(jumpTimeoutRef.current)
    },
    [],
  )

  function triggerJump(nudgeDirection: 1 | -1) {
    const now = Date.now()
    if (now - lastJumpAtRef.current < JUMP_COOLDOWN_MS) return
    lastJumpAtRef.current = now

    if (trackWidth) {
      const nudged = xRef.current + nudgeDirection * JUMP_NUDGE
      const clamped = Math.max(0, Math.min(trackWidth - DISPLAY_SIZE, nudged))
      setFacingLeft(clamped < xRef.current)
      setX(clamped)
    }

    setJumping(true)
    if (jumpTimeoutRef.current) clearTimeout(jumpTimeoutRef.current)
    jumpTimeoutRef.current = setTimeout(() => setJumping(false), JUMP_DURATION_MS)
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!trackWidth) return
    const rect = event.currentTarget.getBoundingClientRect()
    const pointerX = event.clientX - rect.left
    const pointerY = event.clientY - rect.top
    const catCenter = xRef.current + DISPLAY_SIZE / 2
    const distance = pointerX - catCenter

    // cursor directly over the cat's mid-body height: startle jump instead of fleeing
    const stomachTop = TRACK_HEIGHT * 0.35
    const stomachBottom = TRACK_HEIGHT * 0.75
    const isOverCat = Math.abs(distance) < DISPLAY_SIZE / 2
    const isAtStomachLevel = pointerY >= stomachTop && pointerY <= stomachBottom

    if (isOverCat && isAtStomachLevel) {
      const nudgeDirection = distance >= 0 ? -1 : 1
      triggerJump(nudgeDirection)
      return
    }

    if (Math.abs(distance) > DODGE_RADIUS) return

    // flee in the direction opposite the cursor, as far as the track allows
    const fleeDirection = distance >= 0 ? -1 : 1
    const target = fleeDirection > 0 ? trackWidth - DISPLAY_SIZE : 0
    moveTo(target)
  }

  return (
    <div className="px-9 py-4">
      <div
        className="relative w-full overflow-hidden"
        onPointerMove={handlePointerMove}
        ref={trackRef}
        style={{ height: TRACK_HEIGHT }}
      >
        <div
          className={`absolute top-0 transition-transform ${
            jumping ? 'duration-150 ease-out' : 'duration-300 ease-out'
          }`}
          style={{
            height: DISPLAY_SIZE,
            transform: `translateX(${x}px) translateY(${jumping ? -JUMP_HEIGHT : 0}px) scaleX(${facingLeft ? -1 : 1})`,
            width: DISPLAY_SIZE,
          }}
        >
          <div
            className="absolute left-0 top-0 transition-opacity duration-150"
            style={{
              animation: `attica-cat-idle 2.4s steps(${IDLE_FRAMES}) infinite`,
              backgroundImage: "url('/cat/OrangeTabby-Idle.png')",
              backgroundSize: `${FRAME * IDLE_FRAMES}px ${FRAME}px`,
              height: FRAME,
              imageRendering: 'pixelated',
              opacity: running ? 0 : 1,
              transform: `scale(${SCALE})`,
              transformOrigin: 'top left',
              width: FRAME,
            }}
          />
          <div
            className="absolute left-0 top-0 transition-opacity duration-150"
            style={{
              animation: `attica-cat-run 0.5s steps(${RUN_FRAMES}) infinite`,
              backgroundImage: "url('/cat/OrangeTabby-Run.png')",
              backgroundSize: `${FRAME * RUN_FRAMES}px ${FRAME}px`,
              height: FRAME,
              imageRendering: 'pixelated',
              opacity: running ? 1 : 0,
              transform: `scale(${SCALE})`,
              transformOrigin: 'top left',
              width: FRAME,
            }}
          />
        </div>
      </div>
      <hr className="border-t border-[#e6eaef]" />
      <style>{`
        @keyframes attica-cat-idle {
          from { background-position: 0 0; }
          to { background-position: -${FRAME * IDLE_FRAMES}px 0; }
        }
        @keyframes attica-cat-run {
          from { background-position: 0 0; }
          to { background-position: -${FRAME * RUN_FRAMES}px 0; }
        }
      `}</style>
    </div>
  )
}
