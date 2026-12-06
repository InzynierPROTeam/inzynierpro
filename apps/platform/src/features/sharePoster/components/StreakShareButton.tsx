import type { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { Button } from '@inzpro/ui/components/button'
import { SHARE_POSTER_FILENAMES, sharePosterDialogCopy } from '@inzpro/utils/poster'
import { Share2 } from 'lucide-react'
import type React from 'react'

import { SharePosterDialog } from './SharePosterDialog'
import { StreakSharePoster } from './StreakSharePoster'

type StreakShareButtonProps = {
  streak: StreakLength
  className?: string
}

export const StreakShareButton: React.FC<StreakShareButtonProps> = ({ streak, className }) => (
  <SharePosterDialog
    copy={sharePosterDialogCopy.streak}
    filename={SHARE_POSTER_FILENAMES.streak}
    triggerVariant="ghost"
    triggerClassName={className}
    poster={<StreakSharePoster streak={streak} />}
  />
)

type StreakShareButtonSkeletonProps = { className?: string }

export const StreakShareButtonSkeleton: React.FC<StreakShareButtonSkeletonProps> = ({
  className,
}) => (
  <Button
    variant="ghost"
    size="sm"
    disabled
    className={className}
  >
    <Share2 aria-hidden="true" />
    {sharePosterDialogCopy.streak.triggerLabel}
  </Button>
)
