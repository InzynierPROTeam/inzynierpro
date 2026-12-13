import {
  openWorkItemFilterValues,
  questionStateFilterValues,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { ComboboxItem } from '@inzpro/ui/components/combobox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import { m } from '~admin/paraglide/messages.js'

import { questionsRouteApi } from '../utils/routes'
import { WrittenQuestionsSearch } from '../validation'
import { ContentPathChoices, ContentPathLabel } from './ContentPathChoices'
import { DocumentChoices, DocumentLabel } from './DocumentChoices'

const stateFilterNames = {
  draft: m['content.filterWithDraft'],
  verified: m['content.filterVerified'],
  published: m['content.statePublished'],
  withdrawn: m['content.stateWithdrawn'],
}

const workItemFilterNames = {
  with: m['content.filterWithWorkItems'],
  without: m['content.filterWithoutWorkItems'],
}

const useCatalogueFilter = (name: 'state' | 'openWorkItems' | 'documentId' | 'pathId') => {
  const search = questionsRouteApi.useSearch()
  const navigate = questionsRouteApi.useNavigate()

  const changeFilter = (value: string | null) =>
    void navigate({
      search: previous =>
        Schema.decodeSync(WrittenQuestionsSearch)({
          ...previous,
          [name]: value || undefined,
          page: undefined,
        }),
      replace: true,
    })

  return { search, changeFilter }
}

const allLabel = (title: string) => joinWithDivider([title, m['content.filterAll']()], ' · ')

type CatalogueFilterProps = {
  name: 'state' | 'openWorkItems'
  title: string
  children: React.ReactNode
}

const CatalogueFilter: React.FC<CatalogueFilterProps> = ({ name, title, children }) => {
  const { search, changeFilter } = useCatalogueFilter(name)

  return (
    <Select
      value={search[name] ?? ''}
      onValueChange={changeFilter}
    >
      <SelectTrigger
        aria-label={title}
        className="max-w-full min-w-0"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="">{allLabel(title)}</SelectItem>
        {children}
      </SelectContent>
    </Select>
  )
}

const DocumentFilter = () => {
  const { search, changeFilter } = useCatalogueFilter('documentId')
  const title = m['content.document']()

  return (
    <ChoiceCombobox
      value={search.documentId ?? ''}
      onValueChange={changeFilter}
    >
      <ChoiceComboboxTrigger
        aria-label={title}
        className="max-w-full min-w-0"
      >
        {search.documentId ? (
          <DocumentLabel documentId={search.documentId} />
        ) : (
          <span className="truncate">{allLabel(title)}</span>
        )}
      </ChoiceComboboxTrigger>
      <ChoiceComboboxContent searchLabel={m['common.searchDocument']()}>
        <DocumentChoices>
          <ComboboxItem value="">{allLabel(title)}</ComboboxItem>
        </DocumentChoices>
      </ChoiceComboboxContent>
    </ChoiceCombobox>
  )
}

const PathFilter = () => {
  const { search, changeFilter } = useCatalogueFilter('pathId')
  const title = m['content.path']()

  return (
    <ChoiceCombobox
      value={search.pathId ?? ''}
      onValueChange={changeFilter}
    >
      <ChoiceComboboxTrigger
        aria-label={title}
        className="max-w-full min-w-0"
      >
        {search.pathId ? (
          <ContentPathLabel pathId={search.pathId} />
        ) : (
          <span className="truncate">{allLabel(title)}</span>
        )}
      </ChoiceComboboxTrigger>
      <ChoiceComboboxContent searchLabel={m['common.searchPath']()}>
        <ContentPathChoices>
          <ComboboxItem value="">{allLabel(title)}</ComboboxItem>
        </ContentPathChoices>
      </ChoiceComboboxContent>
    </ChoiceCombobox>
  )
}

export const CatalogueFilters = () => (
  <div className="flex min-w-0 flex-wrap gap-2">
    <CatalogueFilter
      name="state"
      title={m['content.state']()}
    >
      {questionStateFilterValues.map(value => (
        <SelectItem
          key={value}
          value={value}
        >
          {stateFilterNames[value]()}
        </SelectItem>
      ))}
    </CatalogueFilter>
    <CatalogueFilter
      name="openWorkItems"
      title={m['content.workItems']()}
    >
      {openWorkItemFilterValues.map(value => (
        <SelectItem
          key={value}
          value={value}
        >
          {workItemFilterNames[value]()}
        </SelectItem>
      ))}
    </CatalogueFilter>
    <DocumentFilter />
    <PathFilter />
  </div>
)
