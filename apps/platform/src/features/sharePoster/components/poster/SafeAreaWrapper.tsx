import { SHARE_POSTER_HEIGHT, SHARE_POSTER_WIDTH } from '@inzpro/utils/poster'
import { posterClassNames } from '@inzpro/utils/poster-styles'
import type React from 'react'
import { cx } from 'tailwind-variants'

type SafeAreaWrapperProps = {
  children: React.ReactNode
  className?: string
}

export const SafeAreaWrapper: React.FC<SafeAreaWrapperProps> = ({ children, className }) => (
  <div
    className={cx(posterClassNames.safeArea, className)}
    style={{ width: SHARE_POSTER_WIDTH, height: SHARE_POSTER_HEIGHT }}
  >
    {children}
  </div>
)
