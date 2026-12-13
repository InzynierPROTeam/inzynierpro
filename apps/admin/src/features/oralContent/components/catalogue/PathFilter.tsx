import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { ComboboxItem } from '@inzpro/ui/components/combobox'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import {
  ContentPathChoices,
  ContentPathLabel,
} from '~admin/features/content/components/ContentPathChoices'
import { m } from '~admin/paraglide/messages.js'

import { oralQuestionsRoute } from '../../utils/routes'

export const PathFilter = () => {
  const pathId = oralQuestionsRoute.useSearch({ select: search => search.pathId })
  const navigate = oralQuestionsRoute.useNavigate()
  const title = m['content.path']()
  const allLabel = joinWithDivider([title, m['content.filterAll']()], ' · ')

  const changePath = (value: string | null) =>
    void navigate({
      search: previous => ({
        ...previous,
        pathId: value ? Schema.decodeSync(QualificationPathId)(value) : undefined,
        page: undefined,
      }),
      replace: true,
    })

  return (
    <ChoiceCombobox
      value={pathId ?? ''}
      onValueChange={changePath}
    >
      <ChoiceComboboxTrigger
        aria-label={title}
        className="max-w-full min-w-0"
      >
        {pathId ? (
          <ContentPathLabel pathId={pathId} />
        ) : (
          <span className="truncate">{allLabel}</span>
        )}
      </ChoiceComboboxTrigger>
      <ChoiceComboboxContent searchLabel={m['common.searchPath']()}>
        <ContentPathChoices>
          <ComboboxItem value="">{allLabel}</ComboboxItem>
        </ContentPathChoices>
      </ChoiceComboboxContent>
    </ChoiceCombobox>
  )
}
