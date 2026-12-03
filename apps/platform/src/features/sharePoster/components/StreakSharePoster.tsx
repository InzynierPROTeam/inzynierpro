import type { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { posterClassNames } from '@inzpro/utils/poster-styles'
import type React from 'react'

import { Footer } from './poster/Footer'
import { Header } from './poster/Header'
import { SafeAreaWrapper } from './poster/SafeAreaWrapper'
import { StreakBody } from './poster/StreakBody'

type StreakSharePosterProps = {
  streak: StreakLength
}

export const StreakSharePoster: React.FC<StreakSharePosterProps> = ({ streak }) => (
  <SafeAreaWrapper className={posterClassNames.layout}>
    <Header />
    <StreakBody streak={streak} />
    <Footer />
  </SafeAreaWrapper>
)
