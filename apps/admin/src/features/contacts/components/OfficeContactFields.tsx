import { Button } from '@inzpro/ui/components/button'
import { Plus, Trash2 } from 'lucide-react'
import { TextInputField } from '~admin/components/TextInputField'
import { m } from '~admin/paraglide/messages.js'

export type OfficeContactValue = { value: string; label: string }

type OfficeContactFieldsProps = {
  label: string
  addLabel: string
  entries: ReadonlyArray<OfficeContactValue>
  problems: ReadonlyArray<string | undefined>
  onChange: (entries: Array<OfficeContactValue>) => void
}

export const OfficeContactFields = ({
  label,
  addLabel,
  entries,
  problems,
  onChange,
}: OfficeContactFieldsProps) => {
  const change = (index: number, changed: Partial<OfficeContactValue>) =>
    onChange(entries.map((entry, at) => (at === index ? { ...entry, ...changed } : entry)))

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      {entries.map((entry, index) => (
        <div
          key={index}
          className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end"
        >
          <TextInputField
            label={`${label} ${index + 1}`}
            value={entry.value}
            problem={problems[index]}
            onBlur={() => undefined}
            onChange={value => change(index, { value })}
          />
          <TextInputField
            label={m['contacts.label']()}
            optional
            value={entry.label}
            problem={undefined}
            onBlur={() => undefined}
            onChange={text => change(index, { label: text })}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-md"
            aria-label={`${m['contacts.remove']()}: ${label} ${index + 1}`}
            onClick={() => onChange(entries.filter((_, at) => at !== index))}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => onChange([...entries, { value: '', label: '' }])}
      >
        <Plus />
        {addLabel}
      </Button>
    </fieldset>
  )
}
