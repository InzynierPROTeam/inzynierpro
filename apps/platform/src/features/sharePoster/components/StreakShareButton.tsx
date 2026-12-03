import type { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { SHARE_POSTER_FILENAMES, sharePosterDialogCopy } from '@inzpro/utils/poster'
import type React from 'react'

import { SharePosterDialog } from './SharePosterDialog'
import { StreakSharePoster } from './StreakSharePoster'

type StreakShareButtonProps = {
  streak: StreakLength
}

export const StreakShareButton: React.FC<StreakShareButtonProps> = ({ streak }) => (
  <SharePosterDialog
    copy={sharePosterDialogCopy.streak}
    filename={SHARE_POSTER_FILENAMES.streak}
    triggerVariant="ghost"
    poster={<StreakSharePoster streak={streak} />}
  />
)
