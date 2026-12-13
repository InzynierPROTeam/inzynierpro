import type { ContentDocumentsResponse } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { listContentDocumentsQueryOptions } from '@inzpro/queries/modules/content-catalogue/queries'
import { ChoiceComboboxResults, SelectedChoice } from '~admin/components/ChoiceCombobox'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { choicesRequest, selectedChoiceRequest } from '~admin/lib/choice-requests'

const documentChoices = ({ data, meta }: ContentDocumentsResponse) => ({
  data: data.map(document => ({
    value: document.id,
    label: document.abbreviation,
    description: document.title,
  })),
  meta,
})

const documentLabel = ({ data }: ContentDocumentsResponse) => data[0]?.abbreviation

type DocumentChoicesProps = { children?: React.ReactNode }

export const DocumentChoices: React.FC<DocumentChoicesProps> = ({ children }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <ChoiceComboboxResults
      options={request => ({
        ...listContentDocumentsQueryOptions(
          apiHttpClient,
          session.user.id,
          choicesRequest(request),
        ),
        select: documentChoices,
      })}
    >
      {children}
    </ChoiceComboboxResults>
  )
}

type DocumentLabelProps = { documentId: ReferenceDocumentId }

export const DocumentLabel: React.FC<DocumentLabelProps> = ({ documentId }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SelectedChoice
      options={{
        ...listContentDocumentsQueryOptions(
          apiHttpClient,
          session.user.id,
          selectedChoiceRequest(documentId),
        ),
        select: documentLabel,
      }}
    />
  )
}
