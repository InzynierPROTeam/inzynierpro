import type { WorkPathsResponse } from '@inzpro/api-contracts/modules/work-items/responses'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { listWorkPathsQueryOptions } from '@inzpro/queries/modules/work-items/queries'
import { ChoiceComboboxResults, SelectedChoice } from '~admin/components/ChoiceCombobox'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { choicesRequest, selectedChoiceRequest } from '~admin/lib/choice-requests'

const pathChoices = ({ data, meta }: WorkPathsResponse) => ({
  data: data.map(path => ({ value: path.id, label: path.name })),
  meta,
})

const pathLabel = ({ data }: WorkPathsResponse) => data[0]?.name

type WorkPathChoicesProps = { children?: React.ReactNode }

export const WorkPathChoices: React.FC<WorkPathChoicesProps> = ({ children }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <ChoiceComboboxResults
      options={request => ({
        ...listWorkPathsQueryOptions(apiHttpClient, session.user.id, choicesRequest(request)),
        select: pathChoices,
      })}
    >
      {children}
    </ChoiceComboboxResults>
  )
}

type WorkPathLabelProps = { pathId: QualificationPathId }

export const WorkPathLabel: React.FC<WorkPathLabelProps> = ({ pathId }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SelectedChoice
      options={{
        ...listWorkPathsQueryOptions(apiHttpClient, session.user.id, selectedChoiceRequest(pathId)),
        select: pathLabel,
      }}
    />
  )
}
