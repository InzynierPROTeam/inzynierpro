import type { OpenOralDraftError } from '@inzpro/api-client/modules/oral-content'
import type { OpenWrittenDraftError } from '@inzpro/api-client/modules/written-content'
import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import type { WorkTarget } from '@inzpro/api-contracts/modules/work-items/responses'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { questionFixWorkKindValues } from '@inzpro/domain/modules/work-items/work-item'
import { getWorkItemQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { Button } from '@inzpro/ui/components/button'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { toast } from '@inzpro/ui/components/toast'
import { useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { useOpenOralDraftMutation } from '~admin/features/content/hooks/useOpenOralDraftMutation'
import { useOpenWrittenDraftMutation } from '~admin/features/content/hooks/useOpenWrittenDraftMutation'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useInvalidateWork } from '../hooks/useInvalidateWork'
import { detailRoute, isActiveWorkStatus } from '../utils'

type FixQuestionProps = { target: WorkTarget }

export const FixQuestion = ({ target }: FixQuestionProps) => {
  const params = detailRoute.useParams()
  const { session } = staffRouteApi.useRouteContext()

  const invalidateWork = useInvalidateWork()
  const navigate = useNavigate()
  const written = useOpenWrittenDraftMutation()
  const oral = useOpenOralDraftMutation()

  const fix = async () => {
    const query = { workItemId: params.id }

    if (target.type === writtenQuestionRevision) {
      const { questionId } = await written.mutateAsync({
        params: { questionId: WrittenQuestionId.make(target.targetId) },
        query,
      })

      await invalidateWork()
      await navigate({ to: '/content/written-questions/$questionId', params: { questionId } })
    } else if (target.type === oralQuestionRevision) {
      const { questionId } = await oral.mutateAsync({
        params: { questionId: OralQuestionId.make(target.targetId) },
        query,
      })

      await invalidateWork()
      await navigate({ to: '/content/oral-questions/$questionId', params: { questionId } })
    }
  }

  const fixOrReload = () =>
    fix().catch((error: OpenWrittenDraftError | OpenOralDraftError) => {
      void invalidateWork()
      throw error
    })

  const openDraft = () =>
    void toast.promise(fixOrReload(), {
      loading: { title: m['content.creating']() },
      success: { title: m['content.created']() },
      error: (error: OpenWrittenDraftError | OpenOralDraftError) => ({
        title: Schema.is(WorkConflict)(error) ? m['work.error']() : m['content.createFailed'](),
      }),
    })

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-9 w-36" />}>
      <SuspenseQuery
        options={getWorkItemQueryOptions(apiHttpClient, session.user.id, { params })}
        isDataEmpty={item =>
          !questionFixWorkKindValues.some(kind => kind === item.kind) ||
          !isActiveWorkStatus(item.status)
        }
        noDataFallback={null}
      >
        {() => (
          <Button
            className="w-fit"
            variant="outline"
            disabled={written.isPending || oral.isPending}
            onClick={openDraft}
          >
            {m['work.fixQuestion']()}
          </Button>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
