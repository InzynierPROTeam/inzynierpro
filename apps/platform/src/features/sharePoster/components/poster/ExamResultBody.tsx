import { getPosterHashtags, type ExamResultPosterContent } from '@inzpro/utils/poster'
import { posterClassNames } from '@inzpro/utils/poster-styles'
import { joinWithDivider } from '@inzpro/utils/string'
import { Option } from 'effect'
import type React from 'react'

import { Hashtags } from './Hashtags'
import { Typography } from './Typography'

type ExamResultBodyProps = {
  content: ExamResultPosterContent
  examSessionName: string
}

export const ExamResultBody: React.FC<ExamResultBodyProps> = ({ content, examSessionName }) => (
  <div className={posterClassNames.examResultBody}>
    <Hashtags hashtags={getPosterHashtags(examSessionName)} />
    {Option.match(content.result, {
      onNone: () => null,
      onSome: result => (
        <Typography
          size="xl"
          className={posterClassNames.examResultStatus}
        >
          Wynik: {result}
        </Typography>
      ),
    })}
    <Typography className={posterClassNames.examResultValue}>{content.percentage}</Typography>
    <Typography
      size="sm"
      className={posterClassNames.examResultCorrectAnswers}
    >
      {content.correctAnswers}/{content.totalQuestions} poprawnych odpowiedzi
    </Typography>
    <Typography
      size="2xs"
      color="primary-foreground-soft"
      className={posterClassNames.examResultPath}
    >
      {joinWithDivider([content.pathName, content.pathDetails])}
    </Typography>
    <Typography
      size="xs"
      color="primary-foreground-soft"
      className={posterClassNames.examResultDescription}
    >
      {content.description}
    </Typography>
  </div>
)
