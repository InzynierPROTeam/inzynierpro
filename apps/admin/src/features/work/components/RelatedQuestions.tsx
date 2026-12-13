import type { CatalogueQuestion } from '@inzpro/api-contracts/modules/work-items/responses'
import { Combobox, ComboboxChip } from '@inzpro/ui/components/combobox'
import { useDebouncedSearch } from '~admin/hooks/useDebouncedSearch'
import { m } from '~admin/paraglide/messages.js'

import { QuestionSearch, questionOptions } from './QuestionSearch'

type RelatedQuestionsProps = {
  id: string
  value: CatalogueQuestion[]
  onValueChange: (questions: CatalogueQuestion[]) => void
}

export const RelatedQuestions: React.FC<RelatedQuestionsProps> = ({ id, value, onValueChange }) => {
  const { query, onQueryChange, waiting } = useDebouncedSearch()

  return (
    <Combobox<CatalogueQuestion, true>
      {...questionOptions}
      query={query}
      onQueryChange={onQueryChange}
      multiple
      value={value}
      onValueChange={onValueChange}
    >
      <QuestionSearch
        id={id}
        query={query}
        waiting={waiting}
      >
        {value.map(question => (
          <ComboboxChip
            key={question.id}
            value={question}
            removeLabel={m['work.remove']() + ' ' + question.name}
          >
            <span className="truncate">{question.name}</span>
          </ComboboxChip>
        ))}
      </QuestionSearch>
    </Combobox>
  )
}
