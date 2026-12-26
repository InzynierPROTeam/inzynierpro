import type { ListDocumentsRes } from '@inzpro/api-client/modules/admin-sources'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  getDocumentQueryOptions,
  listDocumentsQueryOptions,
} from '@inzpro/queries/modules/admin-sources/queries'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import { ChoiceComboboxResults, SelectedChoice } from '~admin/components/ChoiceCombobox'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { choicesRequest } from '~admin/lib/choice-requests'

const documentChoices = ({ data, meta }: ListDocumentsRes) => ({
  data: data.map(document => ({
    value: document.id,
    label: document.abbreviation,
    description: document.title,
  })),
  meta,
})

export const DocumentChoices = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <ChoiceComboboxResults
      options={request => ({
        ...listDocumentsQueryOptions(apiHttpClient, session.user.id, choicesRequest(request)),
        select: documentChoices,
      })}
    />
  )
}

type DocumentLabelProps = { documentId: string }

export const DocumentLabel = ({ documentId }: DocumentLabelProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SelectedChoice
      options={{
        ...getDocumentQueryOptions(apiHttpClient, session.user.id, {
          params: { documentId: Schema.decodeSync(ReferenceDocumentId)(documentId) },
        }),
        select: document => joinWithDivider([document.abbreviation, document.title], ' · '),
      }}
    />
  )
}
