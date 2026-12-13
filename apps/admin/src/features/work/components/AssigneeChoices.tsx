import type { WorkAssigneesResponse } from '@inzpro/api-contracts/modules/work-items/responses'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { listWorkAssigneesQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { ChoiceComboboxResults, SelectedChoice } from '~admin/components/ChoiceCombobox'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { choicesRequest, selectedChoiceRequest } from '~admin/lib/choice-requests'

const assigneeChoices = ({ data, meta }: WorkAssigneesResponse) => ({
  data: data.map(assignee => ({ value: assignee.id, label: assignee.name })),
  meta,
})

const assigneeLabel = ({ data }: WorkAssigneesResponse) => data[0]?.name

type AssigneeChoicesProps = { children?: React.ReactNode }

export const AssigneeChoices: React.FC<AssigneeChoicesProps> = ({ children }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <ChoiceComboboxResults
      options={request => ({
        ...listWorkAssigneesQueryOptions(apiHttpClient, session.user.id, choicesRequest(request)),
        select: assigneeChoices,
      })}
    >
      {children}
    </ChoiceComboboxResults>
  )
}

type AssigneeLabelProps = { assigneeId: UserId }

export const AssigneeLabel: React.FC<AssigneeLabelProps> = ({ assigneeId }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SelectedChoice
      options={{
        ...listWorkAssigneesQueryOptions(
          apiHttpClient,
          session.user.id,
          selectedChoiceRequest(assigneeId),
        ),
        select: assigneeLabel,
      }}
    />
  )
}
