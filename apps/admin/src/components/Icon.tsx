import type { SVGProps } from 'react'
import sprite from '~admin/assets/icons/sprite.svg?url'
import type { IconName } from '~admin/types/icons'

type IconProps = SVGProps<SVGSVGElement> & {
  name: IconName
}

export function Icon({ name, ...props }: IconProps) {
  return (
    <svg {...props}>
      {/* oxlint-disable shadcn/no-raw-colors -- Safari needs local gradient and clip-path definitions for the external SVG sprite. */}
      <defs>
        <linearGradient
          id="paint0_linear_2220_2"
          x1="-2.5186"
          y1="-0.574903"
          x2="522.616"
          y2="520.612"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#297EFF" />
          <stop
            offset="1"
            stopColor="#615FFF"
          />
        </linearGradient>
        <clipPath id="clip0_2220_2">
          <rect
            width="512"
            height="512"
            rx="80"
            fill="white"
          />
        </clipPath>
      </defs>
      {/* oxlint-enable shadcn/no-raw-colors */}
      <use href={`${sprite}#${name}`} />
    </svg>
  )
}
