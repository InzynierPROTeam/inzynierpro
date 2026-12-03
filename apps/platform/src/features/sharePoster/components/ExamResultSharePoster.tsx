import type { ExamResultPosterContent } from '@inzpro/utils/poster'
import { posterClassNames } from '@inzpro/utils/poster-styles'
import type React from 'react'

import { ExamResultBody } from './poster/ExamResultBody'
import { Footer } from './poster/Footer'
import { Header } from './poster/Header'
import { SafeAreaWrapper } from './poster/SafeAreaWrapper'

type ExamResultSharePosterProps = {
  content: ExamResultPosterContent
  examSessionName: string
}

export const ExamResultSharePoster: React.FC<ExamResultSharePosterProps> = props => (
  <SafeAreaWrapper className={posterClassNames.layout}>
    <Header />
    <ExamResultBody {...props} />
    <Footer />
  </SafeAreaWrapper>
)
