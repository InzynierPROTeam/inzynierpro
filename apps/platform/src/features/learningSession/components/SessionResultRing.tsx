import { type Percent, maxPercent } from '@inzpro/domain/common/percent'
import type React from 'react'
import { cx } from 'tailwind-variants'

import { useEntered } from '../hooks/useEntered'
import { Odometer } from './Odometer'

type SessionResultRingLabelInput = {
  percent: Percent
  correct: number
  total: number
  answered: number
}

export const sessionResultRingLabel = ({
  percent,
  correct,
  total,
  answered,
}: SessionResultRingLabelInput) =>
  `Wynik ${percent}%: ${correct} poprawnych z ${total} pytań, odpowiedziano na ${answered}`

type SessionResultRingProps = {
  label: string
  percent: Percent
  children: React.ReactNode
}

export const SessionResultRing: React.FC<SessionResultRingProps> = ({
  label,
  percent,
  children,
}) => {
  const entered = useEntered()

  return (
    <div
      role="img"
      aria-label={label}
      className="relative grid size-48 shrink-0 place-items-center self-center"
    >
      <svg
        viewBox="0 0 120 120"
        className="absolute inset-0 -rotate-90"
        aria-hidden
      >
        <RingCircle
          className="stroke-muted-foreground/15"
          dashOffset={0}
        />
        {children}
      </svg>
      <div
        className="flex flex-col items-center"
        aria-hidden
      >
        <span className="flex items-baseline text-4xl font-bold">
          <Odometer
            value={percent}
            entered={entered}
          />
          <span className="text-2xl">%</span>
        </span>
        <span className="text-muted-foreground text-sm">poprawnych</span>
      </div>
    </div>
  )
}

type SessionResultRingArcProps = { className: string; value: number; total: number }

export const SessionResultRingArc: React.FC<SessionResultRingArcProps> = ({
  className,
  value,
  total,
}) => {
  const entered = useEntered()
  const share = total > 0 ? value / total : 0

  return (
    <RingCircle
      className={cx(
        'ease-out-strong transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none',
        className,
      )}
      dashOffset={entered ? maxPercent - share * maxPercent : maxPercent}
    />
  )
}

type RingCircleProps = { className: string; dashOffset: number }

const RingCircle: React.FC<RingCircleProps> = ({ className, dashOffset }) => (
  <circle
    cx="60"
    cy="60"
    r="52"
    fill="none"
    strokeWidth="12"
    pathLength={maxPercent}
    strokeDasharray="100 100"
    strokeDashoffset={dashOffset}
    className={className}
  />
)
