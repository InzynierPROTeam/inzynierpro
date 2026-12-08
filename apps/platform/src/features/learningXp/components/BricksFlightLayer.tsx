import { constVoid } from 'effect/Function'
import { BrickWall } from 'lucide-react'
import type React from 'react'
import { useEffect, useLayoutEffect, useRef } from 'react'

import { useBricksFlight } from '../hooks/useBricksFlight'
import { type BricksFlight, bricksFlightStore } from '../stores'
import {
  brickFlightDuration,
  brickFlightEasing,
  brickFlightKeyframes,
  brickLaunchDelay,
  bricksTargetPulse,
  bricksTargetPulseOptions,
} from '../utils/bricks-flight'
import { findBricksTarget } from '../utils/bricks-target'

export const BricksFlightLayer = () => {
  const { flights } = useBricksFlight()

  useEffect(() => bricksFlightStore.clear, [])

  return flights.map(flight => (
    <FlyingBricks
      key={flight.id}
      flight={flight}
    />
  ))
}

type FlyingBricksProps = { flight: BricksFlight }

const FlyingBricks: React.FC<FlyingBricksProps> = ({ flight }) => {
  const layerRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const bricks = Array.from(layerRef.current?.children ?? [])

    const animations = bricks.map((brick, index) =>
      brick.animate(brickFlightKeyframes(flight.from, flight.to, index), {
        duration: brickFlightDuration,
        delay: brickLaunchDelay(index),
        easing: brickFlightEasing,
        fill: 'both',
      }),
    )

    animations.forEach((animation, index) => {
      animation.finished.then(() => {
        if (index === 0) {
          findBricksTarget()?.animate(bricksTargetPulse, bricksTargetPulseOptions)
        }

        bricksFlightStore.land(flight.id, index)
      }, constVoid)
    })

    return () => animations.forEach(animation => animation.cancel())
  }, [flight])

  return (
    <div
      ref={layerRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {flight.shares.map((_, index) => (
        <BrickWall
          key={index}
          className="text-primary absolute top-0 left-0 size-5 opacity-0 drop-shadow-sm"
        />
      ))}
    </div>
  )
}
