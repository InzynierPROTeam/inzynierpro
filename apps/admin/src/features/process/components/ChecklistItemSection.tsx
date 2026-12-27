import { ChecklistItemPayload } from '@inzpro/api-contracts/modules/admin-process/requests'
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

import { useEditChecklistItemMutation } from '../hooks/useEditChecklistItemMutation'
import { ChecklistItemForm } from './ChecklistItemForm'

const route = getRouteApi('/_authenticated/_staff/chamber-process/$generalChamberId_/items/$itemId')

export const ChecklistItemSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { itemId, ...params } = route.useParams()
  const edit = useEditChecklistItemMutation()

  return (
    <section className="app-layout-section max-w-3xl gap-6">
      <BackLink fallback={{ to: '/chamber-process/$generalChamberId', params }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['process.editItem']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-96 w-full" />}>
        <SuspenseQuery
          options={{
            ...getChamberProcessQueryOptions(apiHttpClient, session.user.id, { params }),
            select: (data: ManagedProcess) => ({
              item: data.checklistItems.find(({ id }) => id === itemId),
              stages: data.stages,
            }),
          }}
          isDataEmpty={({ item }) => !item}
          noDataFallback={<EmptyMessage title={m['records.notFound']()} />}
        >
          {({ item, stages }) =>
            item && (
              <ChecklistItemForm
                key={item.id}
                item={item}
                stages={stages}
                pending={edit.isPending}
                save={async entry =>
                  edit.mutateAsync({
                    params: { itemId },
                    payload: Schema.decodeSync(ChecklistItemPayload)(entry),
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
