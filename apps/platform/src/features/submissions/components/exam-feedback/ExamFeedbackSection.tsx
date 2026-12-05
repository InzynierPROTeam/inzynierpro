import { examFeedbackQueryOptions } from '@inzpro/queries/modules/submissions/queries'
import { buttonVariants } from '@inzpro/ui/components/button'
import { Card, CardContent } from '@inzpro/ui/components/card'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link } from '@tanstack/react-router'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { examFeedbackPartOf, examFeedbackRouteApi, examPartLabels } from '../../utils'
import { ExamFeedbackSurvey } from './ExamFeedbackSurvey'

export const ExamFeedbackSection = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()
  const { egzamin } = examFeedbackRouteApi.useSearch()

  return (
    <section className="app-layout-section @container gap-8">
      <div className="flex flex-col gap-3">
        <BackLink fallback={{ to: '/start' }} />
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle render={<h1 />}>Ankieta po egzaminie</SectionHeaderTitle>
            <SectionHeaderDescription>
              Powiedz nam, jak poszedł Ci egzamin i jak pomogła Ci platforma. Każde pytanie możesz
              pominąć, a odpowiedzi zapisują się na bieżąco.
            </SectionHeaderDescription>
          </SectionHeaderContent>
        </SectionHeader>
      </div>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-96" />}>
        <SuspenseQuery
          options={examFeedbackQueryOptions(apiHttpClient, session.user.id, {
            params: { qualificationPathId: selectedPath.id },
          })}
          isDataEmpty={data => data.parts.length === 0}
        >
          {({ parts }) => {
            const feedback = examFeedbackPartOf(parts, egzamin)

            return (
              feedback !== undefined && (
                <div className="flex flex-col gap-6">
                  {parts.length > 1 && (
                    <nav
                      aria-label="Część egzaminu"
                      className="flex flex-wrap gap-2"
                    >
                      {parts.map(part => {
                        const isCurrent = part.examPart === feedback.examPart
                        const variant = isCurrent ? 'primary' : 'outline'

                        return (
                          <Link
                            key={part.examPart}
                            to="/ankieta-po-egzaminie"
                            search={{ egzamin: part.examPart }}
                            aria-current={isCurrent ? 'true' : undefined}
                            className={buttonVariants({ size: 'sm', variant })}
                          >
                            {examPartLabels[part.examPart]}
                          </Link>
                        )
                      })}
                    </nav>
                  )}
                  <Card>
                    <CardContent>
                      <p className="text-muted-foreground mb-6 text-sm">
                        {examPartLabels[feedback.examPart]}, {feedback.examSession.name}
                      </p>
                      <ExamFeedbackSurvey
                        key={`${feedback.examSession.id}-${feedback.examPart}`}
                        feedback={feedback}
                      />
                    </CardContent>
                  </Card>
                </div>
              )
            )
          }}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
