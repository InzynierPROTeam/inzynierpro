import type React from 'react'
import { cx } from 'tailwind-variants'

const digits = Array.from({ length: 10 }, (_, digit) => digit)

type OdometerProps = { value: number; entered: boolean }

export const Odometer: React.FC<OdometerProps> = ({ value, entered }) => {
  const columns = String(value).split('').map(Number)

  return (
    <span className="inline-flex tabular-nums">
      {columns.map((digit, index) => (
        <span
          key={columns.length - index}
          className={cx(
            'inline-block h-[1lh] overflow-hidden',
            index < columns.length - 1 &&
              'ease-out-strong transition-[width] duration-700 motion-reduce:transition-none',
            index < columns.length - 1 && (entered ? 'w-[1ch]' : 'w-0'),
          )}
        >
          <span
            className="ease-out-strong flex flex-col transition-transform motion-reduce:transition-none"
            style={{
              transform: `translateY(${entered ? -digit * 10 : 0}%)`,
              transitionDuration: `${700 + index * 90}ms`,
            }}
          >
            {digits.map(shown => (
              <span key={shown}>{shown}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  )
}
