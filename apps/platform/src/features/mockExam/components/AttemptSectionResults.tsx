import type { MockExamResult } from '@inzpro/api-contracts/modules/mock-exams/responses'
import { ratioToPercent } from '@inzpro/domain/common/percent'
import { calculateCompletionRatio } from '@inzpro/domain/common/progress'
import { Progress, ProgressLabel } from '@inzpro/ui/components/progress'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import type React from 'react'

type AttemptSectionResultsProps = { result: MockExamResult }

export const AttemptSectionResults: React.FC<AttemptSectionResultsProps> = ({ result }) => (
  <section
    className="flex flex-col gap-6"
    aria-labelledby="exam-section-results"
  >
    <h3
      id="exam-section-results"
      className="font-medium"
    >
      Wyniki poszczególnych części
    </h3>
    <div className="flex flex-wrap gap-x-8 gap-y-5">
      {result.sections.map(section => (
        <Progress
          key={section.position}
          variant="primary"
          size="sm"
          className="grow basis-64 content-between items-center gap-x-3 *:data-[slot=progress-track]:w-auto *:data-[slot=progress-track]:flex-1"
          value={ratioToPercent(calculateCompletionRatio(section.correct, section.questionCount))}
          aria-label={`Wynik części ${section.name}`}
        >
          <ProgressLabel className="basis-full">{section.name}</ProgressLabel>
          <span className="text-muted-foreground order-last text-xs tabular-nums">
            {section.correct} / {section.questionCount}
          </span>
        </Progress>
      ))}
    </div>
  </section>
)

export const AttemptSectionResultsSkeleton = () => (
  <div className="flex flex-col gap-6">
    <TextSkeleton
      size="base"
      className="w-56"
    />
    <div className="flex flex-wrap gap-x-8 gap-y-5">
      {[0, 1].map(section => (
        <div
          key={section}
          className="flex grow basis-64 flex-col gap-2"
        >
          <TextSkeleton
            size="sm"
            className="w-36"
          />
          <div className="flex items-center gap-3">
            <Skeleton className="h-2 flex-1 rounded-full" />
            <TextSkeleton
              size="xs"
              className="w-8"
            />
          </div>
        </div>
      ))}
    </div>
  </div>
)
