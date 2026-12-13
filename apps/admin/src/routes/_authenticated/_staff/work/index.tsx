import {
  listWorkItemsQueryOptions,
  listWorkAssigneesQueryOptions,
  listWorkPathsQueryOptions,
} from '@inzpro/queries/modules/work-items/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { QueuePage } from '~admin/features/work/QueuePage'
import { chosenAssigneeId, workRequest, QueueSearch } from '~admin/features/work/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { selectedChoiceRequest } from '~admin/lib/choice-requests'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/work/')({
  validateSearch: Schema.toStandardSchemaV1(QueueSearch),
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, session }, deps }) => {
    void queryClient
      .query(listWorkItemsQueryOptions(apiHttpClient, session.user.id, workRequest(deps)))
      .catch(constVoid)

    const assigneeId = chosenAssigneeId(deps.assignee)

    if (assigneeId) {
      void queryClient
        .query(
          listWorkAssigneesQueryOptions(
            apiHttpClient,
            session.user.id,
            selectedChoiceRequest(assigneeId),
          ),
        )
        .catch(constVoid)
    }

    if (deps.pathId) {
      void queryClient
        .query(
          listWorkPathsQueryOptions(
            apiHttpClient,
            session.user.id,
            selectedChoiceRequest(deps.pathId),
          ),
        )
        .catch(constVoid)
    }
  },
  head: () => ({ meta: seo({ title: m['work.title']() }) }),
  component: QueuePage,
  staticData: { backLabel: m['work.title'] },
})
