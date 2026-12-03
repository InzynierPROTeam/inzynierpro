import { toPosterHashtag } from '@inzpro/utils/poster'
import { posterClassNames } from '@inzpro/utils/poster-styles'
import type React from 'react'

import { Typography } from './Typography'

type HashtagsProps = {
  hashtags: ReadonlyArray<string>
}

export const Hashtags: React.FC<HashtagsProps> = ({ hashtags }) => (
  <Typography
    size="3xs"
    className={posterClassNames.hashtags}
  >
    {hashtags.map(toPosterHashtag)}
  </Typography>
)
