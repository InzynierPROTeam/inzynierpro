import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { getOralRevisionQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { RichText } from '@inzpro/ui/components/rich-text'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { newKnowledgeCheckRoute } from '../utils/routes'

type KnowledgeCheckBasisProps = { revisionId: OralRevisionId }

export const KnowledgeCheckBasis: React.FC<KnowledgeCheckBasisProps> = ({ revisionId }) => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = newKnowledgeCheckRoute.useParams()

  return (
    <SuspenseQuery
      options={getOralRevisionQueryOptions(apiHttpClient, session.user.id, {
        params: { questionId, revisionId },
      })}
      isDataEmpty={() => false}
    >
      {({ body, answer }) => (
        <div className="flex w-full max-w-3xl min-w-0 flex-col gap-4 rounded-2xl border p-4 [overflow-wrap:anywhere]">
          <div className="flex min-w-0 flex-col gap-2">
            <span className="text-muted-foreground text-xs font-medium">{m['content.body']()}</span>
            <RichText
              content={body.content}
              assets={body.assets}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <span className="text-muted-foreground text-xs font-medium">
              {m['oralContent.answer']()}
            </span>
            <RichText
              content={answer.content}
              assets={answer.assets}
            />
          </div>
        </div>
      )}
    </SuspenseQuery>
  )
}

export const KnowledgeCheckBasisSkeleton = () => (
  <div className="flex w-full max-w-3xl min-w-0 flex-col gap-4 rounded-2xl border p-4">
    {['body', 'answer'].map(row => (
      <div
        key={row}
        className="flex min-w-0 flex-col gap-2"
      >
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    ))}
  </div>
)
