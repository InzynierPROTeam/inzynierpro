import { ProcessStagePayload } from '@inzpro/api-contracts/modules/admin-process/requests'
import type { ManagedProcess } from '@inzpro/api-contracts/modules/admin-process/responses'
import { getChamberProcessQueryOptions } from '@inzpro/queries/modules/admin-process/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { getRouteApi } from '@tanstack/react-router'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useEditProcessStageMutation } from '../hooks/useEditProcessStageMutation'
import { StageForm } from './StageForm'

const route = getRouteApi(
  '/_authenticated/_staff/chamber-process/$generalChamberId_/stages/$stageId',
)

export const StageSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { stageId, ...params } = route.useParams()
  const edit = useEditProcessStageMutation()

  return (
    <section className="app-layout-section max-w-3xl gap-6">
      <BackLink fallback={{ to: '/chamber-process/$generalChamberId', params }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['process.editStage']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-96 w-full" />}>
        <SuspenseQuery
          options={{
            ...getChamberProcessQueryOptions(apiHttpClient, session.user.id, { params }),
            select: (data: ManagedProcess) => data.stages.find(({ id }) => id === stageId),
          }}
          isDataEmpty={stage => !stage}
          noDataFallback={<EmptyMessage title={m['records.notFound']()} />}
        >
          {stage =>
            stage && (
              <StageForm
                key={stage.id}
                stage={stage}
                pending={edit.isPending}
                save={async entry =>
                  edit.mutateAsync({
                    params: { stageId },
                    payload: Schema.decodeSync(ProcessStagePayload)(entry),
                  })
                }
              />
            )
          }
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
