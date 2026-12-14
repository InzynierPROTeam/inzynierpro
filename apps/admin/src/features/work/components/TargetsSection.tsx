import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { knowledgeCheckRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { listWorkTargetsQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link } from '@tanstack/react-router'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useWorkPage } from '../hooks/useWorkPage'
import { detailRoute, label } from '../utils'
import { FixQuestion } from './FixQuestion'
import { QuestionPreview } from './QuestionPreview'

export const TargetsSection = () => (
  <section
    aria-labelledby="work-targets"
    className="app-layout-section gap-4 has-[>header:only-child]:hidden"
  >
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="work-targets"
          className="scroll-mt-24"
        >
          {m['work.targets']()}
        </SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <SuspenseQueryWrapper fallback={<TargetsSkeleton />}>
      <TargetsContent />
    </SuspenseQueryWrapper>
  </section>
)

const TargetsContent = () => {
  const params = detailRoute.useParams()
  const targetId = detailRoute.useSearch({ select: search => search.targetId })
  const { session } = staffRouteApi.useRouteContext()
  const { page, changePage } = useWorkPage('targetPage')

  return (
    <SuspenseQuery
      options={listWorkTargetsQueryOptions(apiHttpClient, session.user.id, {
        params,
        query: { page, targetId },
      })}
      isDataEmpty={result => !targetId && result.meta.total === 0}
      noDataFallback={null}
    >
      {({ data, meta }) => (
        <>
          {targetId && (
            <Link
              className="w-fit text-sm underline underline-offset-4"
              to="/work/$id"
              params={params}
              search={previous => ({ ...previous, targetPage: undefined, targetId: undefined })}
              hash="work-targets"
            >
              {m['work.allQuestions']()}
            </Link>
          )}
          {data.map(target => (
            <div
              key={target.targetId}
              id={'question-' + target.targetId}
              className="flex min-w-0 scroll-mt-24 flex-col gap-2"
            >
              <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span>{label(target.type)}</span>
                <span className="font-mono break-all">{target.targetId}</span>
              </div>
              {hasPermission(session, contentEditPermission) &&
                target.type !== knowledgeCheckRevision && <FixQuestion target={target} />}
              {(target.questionText || target.oralBody) && (
                <QuestionPreview
                  oralBody={target.oralBody}
                  questionText={target.questionText}
                  answers={target.answers}
                  solution={target.solution}
                />
              )}
            </div>
          ))}
          <PageControls
            meta={meta}
            onPageChange={changePage}
          />
        </>
      )}
    </SuspenseQuery>
  )
}

const TargetsSkeleton = () => (
  <div className="flex flex-col gap-2">
    <Skeleton className="h-4 w-72 max-w-full" />
    <Skeleton className="h-14 w-full rounded-2xl" />
  </div>
)
