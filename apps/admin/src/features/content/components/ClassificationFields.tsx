import type { QuestionPathAssignment } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import {
  type WrittenClassification,
  type OralClassification,
} from '@inzpro/api-contracts/modules/learning-content/requests'
import {
  difficultyValues,
  importanceValues,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Field, FieldSet, FieldLegend } from '@inzpro/ui/components/field'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@inzpro/ui/components/select'
import { joinWithDivider } from '@inzpro/utils/string'
import { createContext, use } from 'react'
import { m } from '~admin/paraglide/messages.js'

export const ClassificationPaths = createContext<ReadonlyArray<QuestionPathAssignment>>([])

type Path = { id: QualificationPathId; name: string }

type Props<T> = {
  value: T
  onChange: (next: T) => void
  disabled: boolean
  paths: ReadonlyArray<Path>
}

const importanceNames = {
  core: m['classification.core'],
  standard: m['classification.standard'],
  supplementary: m['classification.supplementary'],
}

const flags = {
  drawing: m['classification.drawing'],
  calculation: m['classification.calculation'],
  experience: m['classification.experience'],
}

const flagKeys = ['drawing', 'calculation', 'experience'] as const
const flagValues = [true, false] as const
const flagLabel = (value: boolean) => (value ? m['classification.yes']() : m['classification.no']())

type ChoiceProps<T> = {
  label: string
  value: T | null
  choices: ReadonlyArray<T>
  name: (item: T) => string
  onChange: (value: T | null) => void
  disabled: boolean
}

function Choice<T extends string | number | boolean>({
  label,
  value,
  choices,
  name,
  onChange,
  disabled,
}: ChoiceProps<T>) {
  return (
    <Field>
      <span className="text-sm font-medium">{label}</span>
      <Select
        disabled={disabled}
        value={value === null ? '' : String(value)}
        onValueChange={next => onChange(choices.find(item => String(item) === next) ?? null)}
      >
        <SelectTrigger
          aria-label={label}
          className="w-full"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">{m['classification.unknown']()}</SelectItem>
          {choices.map(item => (
            <SelectItem
              key={String(item)}
              value={String(item)}
            >
              {name(item)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

export const ClassificationFields = ({
  value,
  paths,
  onChange,
  disabled,
}: Props<WrittenClassification>) => {
  const changeImportance = (
    pathId: QualificationPathId,
    importance: (typeof importanceValues)[number] | null,
  ) => {
    const other = value.importance.filter(entry => entry.pathId !== pathId)
    onChange({
      ...value,
      importance: importance ? [...other, { pathId, importance }] : other,
    })
  }

  return (
    <FieldSet disabled={disabled}>
      <FieldLegend>{m['classification.title']()}</FieldLegend>
      <Choice
        label={m['classification.difficulty']()}
        choices={difficultyValues}
        name={String}
        value={value.difficulty}
        disabled={disabled}
        onChange={difficulty => onChange({ ...value, difficulty })}
      />
      {paths.length > 0 && (
        <div className="flex max-h-72 flex-col gap-4 overflow-y-auto p-1">
          {paths.map(({ id: pathId, name }) => (
            <Choice
              key={pathId}
              label={m['classification.importance']({ path: name })}
              choices={importanceValues}
              name={item => importanceNames[item]()}
              value={value.importance.find(entry => entry.pathId === pathId)?.importance ?? null}
              disabled={disabled}
              onChange={importance => changeImportance(pathId, importance)}
            />
          ))}
        </div>
      )}
    </FieldSet>
  )
}

export const OralClassificationFields = ({
  value,
  paths,
  onChange,
  disabled,
}: Props<OralClassification>) => (
  <>
    <ClassificationFields
      value={value}
      paths={paths}
      disabled={disabled}
      onChange={next => onChange({ ...value, ...next })}
    />
    {flagKeys.map(key => (
      <Choice
        key={key}
        label={flags[key]()}
        choices={flagValues}
        name={flagLabel}
        disabled={disabled}
        value={value[key]}
        onChange={next => onChange({ ...value, [key]: next })}
      />
    ))}
  </>
)

type ClassificationSummaryProps = { value: WrittenClassification | OralClassification }

export const ClassificationSummary = ({ value }: ClassificationSummaryProps) => {
  const paths = use(ClassificationPaths)

  return (
    <div className="flex flex-col gap-1 text-sm">
      <strong>{m['classification.title']()}</strong>
      <span>
        {joinWithDivider(
          [
            m['classification.difficulty'](),
            String(value.difficulty ?? m['classification.unknown']()),
          ],
          ' · ',
        )}
      </span>
      {value.importance.map(({ pathId, importance }) => (
        <span key={pathId}>
          {joinWithDivider(
            [paths.find(path => path.id === pathId)?.name ?? pathId, importanceNames[importance]()],
            ' · ',
          )}
        </span>
      ))}
      {'drawing' in value &&
        flagKeys.map(key => (
          <span key={key}>
            {joinWithDivider(
              [
                flags[key](),
                value[key] === null ? m['classification.unknown']() : flagLabel(value[key]),
              ],
              ' · ',
            )}
          </span>
        ))}
    </div>
  )
}
