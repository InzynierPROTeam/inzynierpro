import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { ComboboxItem } from '@inzpro/ui/components/combobox'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import { DocumentChoices, DocumentLabel } from '~admin/features/content/components/DocumentChoices'
import { m } from '~admin/paraglide/messages.js'

import { questionsRouteApi } from '../utils/routes'

export const DocumentFilter = () => {
  const documentId = questionsRouteApi.useSearch({ select: search => search.documentId })
  const navigate = questionsRouteApi.useNavigate()
  const title = m['content.document']()
  const allLabel = joinWithDivider([title, m['content.filterAll']()], ' · ')

  const changeDocument = (value: string | null) =>
    void navigate({
      search: previous => ({
        ...previous,
        documentId: value ? Schema.decodeSync(ReferenceDocumentId)(value) : undefined,
        page: undefined,
      }),
      replace: true,
    })

  return (
    <ChoiceCombobox
      value={documentId ?? ''}
      onValueChange={changeDocument}
    >
      <ChoiceComboboxTrigger
        aria-label={title}
        className="max-w-full min-w-0"
      >
        {documentId ? (
          <DocumentLabel documentId={documentId} />
        ) : (
          <span className="truncate">{allLabel}</span>
        )}
      </ChoiceComboboxTrigger>
      <ChoiceComboboxContent searchLabel={m['common.searchDocument']()}>
        <DocumentChoices>
          <ComboboxItem value="">{allLabel}</ComboboxItem>
        </DocumentChoices>
      </ChoiceComboboxContent>
    </ChoiceCombobox>
  )
}
