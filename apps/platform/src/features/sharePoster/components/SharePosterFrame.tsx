import { SHARE_POSTER_HEIGHT, SHARE_POSTER_WIDTH } from '@inzpro/utils/poster'
import type React from 'react'

type SharePosterFrameProps = {
  children: React.ReactNode
  previewWidth: number
  ref: React.Ref<HTMLDivElement>
}

export const SharePosterFrame: React.FC<SharePosterFrameProps> = ({
  children,
  previewWidth,
  ref,
}) => {
  const scale = previewWidth / SHARE_POSTER_WIDTH
  const previewHeight = Math.round(SHARE_POSTER_HEIGHT * scale)

  return (
    <div
      className="relative overflow-hidden rounded-3xl"
      style={{ width: previewWidth, height: previewHeight }}
    >
      <div
        style={{
          width: SHARE_POSTER_WIDTH,
          height: SHARE_POSTER_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        <div
          ref={ref}
          style={{ width: SHARE_POSTER_WIDTH, height: SHARE_POSTER_HEIGHT }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
