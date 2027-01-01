import { Uuid } from '@inzpro/domain/common/id'
import { candidateKinds } from '@inzpro/domain/modules/candidates/candidate'
import {
  priorityValues,
  editorialImportanceValues,
} from '@inzpro/domain/modules/candidates/editorial-filters'
import { difficultyValues } from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { reportBands } from '@inzpro/domain/modules/learning-content/regional-question-link'
import { specializationCodes } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Button } from '@inzpro/ui/components/button'
import { ComboboxItem } from '@inzpro/ui/components/combobox'
import { Input } from '@inzpro/ui/components/input'
import { getRouteApi } from '@tanstack/react-router'
import { Schema } from 'effect'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import { m } from '~admin/paraglide/messages.js'

import { EditorialSearch } from '../utils/editorial-search'
import { CategoryFilter } from './CategoryFilter'
import { DocumentChoices, DocumentLabel } from './DocumentChoices'
import { PathFilter } from './PathFilter'

const route = getRouteApi('/_authenticated/_staff/ai-work')
const flags = [true, false] as const

const options = {
  kind: candidateKinds,
  specialty: specializationCodes,
  importance: editorialImportanceValues,
  popularity: reportBands,
  difficulty: difficultyValues,
  requiresDrawing: flags,
  requiresCalculation: flags,
  requiresExperience: flags,
  hasAnswer: flags,
  priority: priorityValues,
}

const priorityKey = 'priority'

const keys = [
  'kind',
  'specialty',
  'importance',
  'popularity',
  'difficulty',
  'requiresDrawing',
  'requiresCalculation',
  'requiresExperience',
  'hasAnswer',
  priorityKey,
] as const

const translated = [
  ...candidateKinds,
  ...editorialImportanceValues,
  ...reportBands,
  ...priorityValues,
]

const label = (value: string | number | boolean) => {
  if (value === true || value === false) {
    return value ? m['aiWork.yes']() : m['aiWork.no']()
  }

  const key = translated.find(item => item === value)

  return key ? m[`aiWork.${key}`]() : String(value)
}

export const EditorialFiltersPanel = () => {
  const filters = route.useSearch()
  const navigate = route.useNavigate()

  const change = (
    key: keyof typeof EditorialSearch.Type,
    value: string | number | boolean | undefined,
  ) => {
    const next = { ...filters, [key]: value }

    if (value === undefined) {
      delete next[key]
    }

    void navigate({ search: Schema.decodeSync(EditorialSearch)(next), replace: true })
  }

  const changeDocument = (value: string | null) =>
    change('documentId', value ? ReferenceDocumentId.make(value) : undefined)

  const changeSubcategory = (event: React.FocusEvent<HTMLInputElement>) => {
    const value = event.target.value.trim()

    if (!value || Schema.is(Uuid)(value)) {
      change('subcategoryId', value || undefined)
    } else {
      event.target.reportValidity()
    }
  }

  const select = (key: keyof typeof options, selected: string) =>
    change(
      key,
      options[key].find(value => String(value) === selected),
    )

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{m['aiWork.filters']()}</h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void navigate({ search: {}, replace: true })}
        >
          {m['aiWork.clear']()}
        </Button>
      </div>
      <div className="flex min-w-0 flex-wrap gap-2">
        <ChoiceCombobox
          value={filters.documentId ?? ''}
          onValueChange={changeDocument}
        >
          <ChoiceComboboxTrigger
            aria-label={m['content.document']()}
            className="max-w-full min-w-0"
          >
            {filters.documentId ? (
              <DocumentLabel documentId={filters.documentId} />
            ) : (
              m['content.document']()
            )}
          </ChoiceComboboxTrigger>
          <ChoiceComboboxContent searchLabel={m['common.searchDocument']()}>
            <DocumentChoices>
              <ComboboxItem value="">{m['content.filterAll']()}</ComboboxItem>
            </DocumentChoices>
          </ChoiceComboboxContent>
        </ChoiceCombobox>
        <CategoryFilter
          categoryId={filters.categoryId}
          onChange={value => change('categoryId', value)}
        />
        <PathFilter
          pathId={filters.path}
          onChange={value => change('path', value)}
        />
        <Input
          key={filters.subcategoryId ?? 'empty'}
          className="w-48"
          aria-label={m['aiWork.subcategoryId']()}
          placeholder={m['aiWork.subcategoryId']()}
          defaultValue={filters.subcategoryId}
          onBlur={changeSubcategory}
          pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"
        />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {keys.map(key => (
          <label
            key={key}
            className="flex min-w-0 flex-col gap-1 text-sm"
          >
            {m[`aiWork.${key}`]()}
            <select
              className="bg-background h-9 min-w-0 rounded-lg border px-2"
              value={String(filters[key] ?? (key === priorityKey ? 'oldest' : ''))}
              onChange={event => select(key, event.target.value)}
            >
              {key !== priorityKey && <option value="">{m['content.filterAll']()}</option>}
              {options[key].map(value => (
                <option
                  key={String(value)}
                  value={String(value)}
                >
                  {label(value)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </div>
  )
}
