import type { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { getPosterHashtags, getStreakPosterContent } from '@inzpro/utils/poster'
import { posterClassNames } from '@inzpro/utils/poster-styles'
import type React from 'react'
import { useState } from 'react'

import { Hashtags } from './Hashtags'
import { Typography } from './Typography'

type StreakBodyProps = {
  streak: StreakLength
}

export const StreakBody: React.FC<StreakBodyProps> = ({ streak }) => {
  const [content] = useState(() => getStreakPosterContent({ streak }))

  return (
    <div className={posterClassNames.streakBody}>
      <Hashtags hashtags={getPosterHashtags()} />
      <Typography className={posterClassNames.streakValue}>{streak}</Typography>
      <Typography
        size="xl"
        className={posterClassNames.streakSubtitle}
      >
        {content.subtitle}
      </Typography>
      <Typography
        size="xs"
        color="primary-foreground-soft"
        className={posterClassNames.streakDescription}
      >
        {content.description}
      </Typography>
    </div>
  )
}
