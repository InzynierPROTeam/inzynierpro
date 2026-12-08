import type { OralStudySessionSummary } from '@inzpro/api-contracts/modules/oral-study/responses'
import { oralSelfAssessmentValues } from '@inzpro/domain/modules/oral-study/oral-study-session'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { ItemGroup } from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { CircleSlash } from 'lucide-react'
import type React from 'react'
import { cx } from 'tailwind-variants'
import { SessionResultRow } from '~platform/features/learningSession/components/SessionResultRow'
import { BricksAmount } from '~platform/features/learningXp/components/BricksAmount'

import { selfAssessmentLevels } from '../utils'

const resultRowsClassName = 'gap-5 @xl/oral-result:flex-row @xl/oral-result:*:flex-1'

type OralSessionResultCardProps = { summary: OralStudySessionSummary }

export const OralSessionResultCard: React.FC<OralSessionResultCardProps> = ({ summary }) => {
  const { result, progress } = summary

  return (
    <Card className="@container/oral-result">
      <CardHeader>
        <CardTitle>
          <h2>Twoja samoocena</h2>
        </CardTitle>
        <CardDescription className="line-clamp-2">
          {summary.category?.name ?? 'Wszystkie kategorie'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <p className="font-medium">
          Zdobyte cegiełki: <BricksAmount amount={result.earnedXp} />
        </p>
        <ItemGroup className={resultRowsClassName}>
          {oralSelfAssessmentValues.map(value => {
            const { Icon, iconClassName, label } = selfAssessmentLevels[value]

            return (
              <SessionResultRow
                key={value}
                icon={<Icon />}
                iconClassName={iconClassName}
                label={label}
                value={`${result[value]} z ${progress.total}`}
              />
            )
          })}
          {progress.skipped > 0 && (
            <SessionResultRow
              icon={<CircleSlash />}
              label="Wycofane pytania"
              value={`${progress.skipped} z ${progress.total}`}
            />
          )}
        </ItemGroup>
      </CardContent>
    </Card>
  )
}

export const OralSessionResultCardSkeleton = () => (
  <Card className="@container/oral-result">
    <CardHeader>
      <TextSkeleton
        size="base"
        className="w-36"
      />
      <TextSkeleton
        size="sm"
        className="max-w-80"
      />
    </CardHeader>
    <CardContent className="flex flex-col gap-6">
      <TextSkeleton
        size="base"
        className="w-44"
      />
      <div className={cx('flex flex-col', resultRowsClassName)}>
        {oralSelfAssessmentValues.map(value => (
          <div
            key={value}
            className="flex items-center gap-3.5"
          >
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="flex flex-col gap-1">
              <TextSkeleton
                size="sm"
                className="w-16"
              />
              <TextSkeleton
                size="base"
                className="w-12"
              />
            </div>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
)
