import type { ContentPathsResponse } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { listContentPathsQueryOptions } from '@inzpro/queries/modules/content-catalogue/queries'
import { ChoiceComboboxResults, SelectedChoice } from '~admin/components/ChoiceCombobox'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { choicesRequest, selectedChoiceRequest } from '~admin/lib/choice-requests'

const pathChoices = ({ data, meta }: ContentPathsResponse) => ({
  data: data.map(path => ({ value: path.id, label: path.name })),
  meta,
})

const pathLabel = ({ data }: ContentPathsResponse) => data[0]?.name

type ContentPathChoicesProps = { children?: React.ReactNode }

export const ContentPathChoices: React.FC<ContentPathChoicesProps> = ({ children }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <ChoiceComboboxResults
      options={request => ({
        ...listContentPathsQueryOptions(apiHttpClient, session.user.id, choicesRequest(request)),
        select: pathChoices,
      })}
    >
      {children}
    </ChoiceComboboxResults>
  )
}

type ContentPathLabelProps = { pathId: QualificationPathId }

export const ContentPathLabel: React.FC<ContentPathLabelProps> = ({ pathId }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SelectedChoice
      options={{
        ...listContentPathsQueryOptions(
          apiHttpClient,
          session.user.id,
          selectedChoiceRequest(pathId),
        ),
        select: pathLabel,
      }}
    />
  )
}
