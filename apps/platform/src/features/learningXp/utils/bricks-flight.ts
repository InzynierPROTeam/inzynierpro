export type FlightPoint = { readonly x: number; readonly y: number }

const maxFlyingBricks = 5

export const brickShares = (amount: number): ReadonlyArray<number> => {
  const count = Math.min(amount, maxFlyingBricks)

  return Array.from(
    { length: count },
    (_, index) => Math.floor(amount / count) + (index < amount % count ? 1 : 0),
  )
}

export const centerOf = (rect: DOMRect): FlightPoint => ({
  x: rect.left + rect.width / 2,
  y: rect.top + rect.height / 2,
})

export const brickFlightDuration = 720

export const brickFlightEasing = 'cubic-bezier(0.77, 0, 0.175, 1)'

const brickLaunchDelays = [0, 70, 120, 160, 190] as const

export const brickLaunchDelay = (index: number) =>
  brickLaunchDelays[Math.min(index, brickLaunchDelays.length - 1)] ?? 0

const brickFanOffsets = [0, -1, 1, -0.5, 0.5] as const

const fanOffsetOf = (index: number) => brickFanOffsets[index % brickFanOffsets.length] ?? 0

const fanWidth = 56
const launchLift = 96
const climbShare = 0.3
const keyframeCount = 24
const spinDegrees = 24
const scaleRampShare = 0.2
const launchScale = 0.6
const landingScale = 0.5
const fadeInShare = 0.12
const fadeOutShare = 0.1

const lerp = (from: number, to: number, progress: number) => from * (1 - progress) + to * progress

const quadraticPoint = (
  from: FlightPoint,
  control: FlightPoint,
  to: FlightPoint,
  progress: number,
): FlightPoint => ({
  x: lerp(lerp(from.x, control.x, progress), lerp(control.x, to.x, progress), progress),
  y: lerp(lerp(from.y, control.y, progress), lerp(control.y, to.y, progress), progress),
})

const brickScaleAt = (progress: number) => {
  if (progress < scaleRampShare) {
    return lerp(launchScale, 1, progress / scaleRampShare)
  }

  const remaining = 1 - progress

  return remaining < scaleRampShare ? lerp(landingScale, 1, remaining / scaleRampShare) : 1
}

const brickOpacityAt = (progress: number) => {
  if (progress < fadeInShare) {
    return progress / fadeInShare
  }

  const remaining = 1 - progress

  return remaining < fadeOutShare ? remaining / fadeOutShare : 1
}

export const brickFlightKeyframes = (
  from: FlightPoint,
  to: FlightPoint,
  index: number,
): Array<Keyframe> => {
  const fan = fanOffsetOf(index)

  const control = {
    x: from.x + fan * fanWidth,
    y: from.y - launchLift - Math.max(0, from.y - to.y) * climbShare,
  }

  return Array.from({ length: keyframeCount + 1 }, (_, step) => {
    const progress = step / keyframeCount
    const { x, y } = quadraticPoint(from, control, to, progress)

    return {
      opacity: brickOpacityAt(progress),
      transform: `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${lerp(fan * spinDegrees, 0, progress)}deg) scale(${brickScaleAt(progress)})`,
    }
  })
}

export const bricksTargetPulse: Array<Keyframe> = [
  { transform: 'scale(1)' },
  { transform: 'scale(1.12)', offset: 0.35 },
  { transform: 'scale(1)' },
]

export const bricksTargetPulseOptions: KeyframeAnimationOptions = {
  duration: 400,
  easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
}
