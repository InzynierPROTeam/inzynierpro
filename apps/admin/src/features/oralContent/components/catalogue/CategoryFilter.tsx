import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { ComboboxItem } from '@inzpro/ui/components/combobox'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import { m } from '~admin/paraglide/messages.js'

import { oralQuestionsRoute } from '../../utils/routes'
import { CategoryChoices } from '../CategoryChoices'
import { CategoryLabel } from '../CategoryLabel'

export const CategoryFilter = () => {
  const categoryId = oralQuestionsRoute.useSearch({ select: search => search.categoryId })
  const navigate = oralQuestionsRoute.useNavigate()
  const title = m['oralContent.category']()
  const allLabel = joinWithDivider([title, m['content.filterAll']()], ' · ')

  const changeCategory = (value: string | null) =>
    void navigate({
      search: previous => ({
        ...previous,
        categoryId: value ? Schema.decodeSync(OralQuestionCategoryId)(value) : undefined,
        page: undefined,
      }),
      replace: true,
    })

  return (
    <ChoiceCombobox
      value={categoryId ?? ''}
      onValueChange={changeCategory}
    >
      <ChoiceComboboxTrigger
        aria-label={title}
        className="max-w-full min-w-0"
      >
        {categoryId ? (
          <CategoryLabel categoryId={categoryId} />
        ) : (
          <span className="truncate">{allLabel}</span>
        )}
      </ChoiceComboboxTrigger>
      <ChoiceComboboxContent searchLabel={m['oralContent.searchCategory']()}>
        <CategoryChoices>
          <ComboboxItem value="">{allLabel}</ComboboxItem>
        </CategoryChoices>
      </ChoiceComboboxContent>
    </ChoiceCombobox>
  )
}
