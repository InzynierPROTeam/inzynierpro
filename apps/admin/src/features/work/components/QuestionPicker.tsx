import type { CatalogueQuestion } from '@inzpro/api-contracts/modules/work-items/responses'
import { Combobox } from '@inzpro/ui/components/combobox'

import { useQuestionSearch } from '../hooks/useQuestionSearch'
import { QuestionSearch, questionOptions } from './QuestionSearch'

type QuestionPickerProps = { onSelect: (question: CatalogueQuestion) => void }

export const QuestionPicker: React.FC<QuestionPickerProps> = ({ onSelect }) => {
  const { query, onQueryChange, waiting } = useQuestionSearch()

  return (
    <Combobox<CatalogueQuestion>
      {...questionOptions}
      query={query}
      onQueryChange={onQueryChange}
      onValueChange={question => question && onSelect(question)}
    >
      <QuestionSearch
        query={query}
        waiting={waiting}
      />
    </Combobox>
  )
}
