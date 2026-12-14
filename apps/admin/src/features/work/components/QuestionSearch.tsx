import type { CatalogueQuestion } from '@inzpro/api-contracts/modules/work-items/responses'
import { workSearchMaxLength } from '@inzpro/domain/modules/work-items/work-item'
import { ComboboxContent, ComboboxChips, ComboboxChipsInput } from '@inzpro/ui/components/combobox'
import { SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { m } from '~admin/paraglide/messages.js'

import { QuestionResults, QuestionResultsSkeleton } from './QuestionResults'

export const questionOptions = {
  filter: false as const,
  itemToLabel: (question: CatalogueQuestion) => question.name,
  itemToValue: (question: CatalogueQuestion) => question.id,
  isItemEqualToValue: (item: CatalogueQuestion, value: CatalogueQuestion) => item.id === value.id,
}

type QuestionSearchProps = {
  query: string
  waiting: boolean
  id?: string
  children?: React.ReactNode
}

export const QuestionSearch: React.FC<QuestionSearchProps> = ({ query, waiting, id, children }) => {
  return (
    <>
      <ComboboxChips>
        {children}
        <ComboboxChipsInput
          id={id}
          aria-label={id ? undefined : m['work.search']()}
          maxLength={workSearchMaxLength}
          placeholder={m['work.search']()}
        />
      </ComboboxChips>
      <ComboboxContent>
        {waiting ? (
          <QuestionResultsSkeleton />
        ) : (
          <SuspenseQueryWrapper fallback={<QuestionResultsSkeleton />}>
            <QuestionResults
              key={query}
              search={query}
            />
          </SuspenseQueryWrapper>
        )}
      </ComboboxContent>
    </>
  )
}
