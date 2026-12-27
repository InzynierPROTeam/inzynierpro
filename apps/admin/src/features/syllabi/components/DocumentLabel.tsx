import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { getDocumentQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import { SelectedChoice } from '~admin/components/ChoiceCombobox'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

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
