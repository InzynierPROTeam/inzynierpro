import type {
  ManagedChecklistItem,
  ManagedProcessStage,
} from '@inzpro/api-contracts/modules/admin-process/responses'
import {
  maxChecklistItemTextLength,
  maxProcessSortOrder,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Label } from '@inzpro/ui/components/label'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { SelectField } from '~admin/components/SelectField'
import { TextInputField } from '~admin/components/TextInputField'
import { recordOrder, recordUrl } from '~admin/features/chambers/validation'
import { requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

import { saveWithToast } from '../lib/save-with-toast'

const noStage = 'none'

export type ChecklistItemValues = {
  text: string
  stageId: string | null
  sortOrder: number
  carriesOver: boolean
  published: boolean
  sourceUrl: string
}

type ChecklistItemFormProps = {
  item?: ManagedChecklistItem
  stages: ReadonlyArray<ManagedProcessStage>
  defaultOrder?: number
  pending: boolean
  save: (entry: ChecklistItemValues) => Promise<object | void>
}

export const ChecklistItemForm = ({
  item,
  stages,
  defaultOrder = 0,
  pending,
  save,
}: ChecklistItemFormProps) => {
  const form = useForm({
    defaultValues: {
      text: item?.text ?? '',
      stageId: item?.stageId ?? noStage,
      sortOrder: String(item?.sortOrder ?? defaultOrder),
      sourceUrl: item?.sourceUrl ?? '',
      carriesOver: item?.carriesOver ?? false,
      published: item?.published ?? false,
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          text: requiredText(maxChecklistItemTextLength, m['records.required']()),
          stageId: Schema.String,
          sortOrder: recordOrder(maxProcessSortOrder),
          sourceUrl: recordUrl(),
          carriesOver: Schema.Boolean,
          published: Schema.Boolean,
        }),
      ),
    },
    onSubmit: ({ value }) =>
      saveWithToast(
        save({
          ...value,
          text: value.text.trim(),
          stageId: stages.find(({ id }) => id === value.stageId)?.id ?? null,
          sortOrder: Number(value.sortOrder),
          sourceUrl: value.sourceUrl.trim(),
        }),
      ),
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex w-full min-w-0 flex-col gap-4"
    >
      <form.Field name="stageId">
        {field => (
          <SelectField
            label={m['process.stage']()}
            value={field.state.value}
            items={[
              { value: noStage, label: m['process.noStage']() },
              ...stages.map(({ id, name }) => ({ value: id, label: name })),
            ]}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      {(
        [
          ['text', m['process.text']()],
          ['sortOrder', m['records.order']()],
          ['sourceUrl', m['records.sourceUrl']()],
        ] as const
      ).map(([name, label]) => (
        <form.Field
          key={name}
          name={name}
        >
          {field => (
            <TextInputField
              label={label}
              value={field.state.value}
              problem={field.state.meta.errors[0]?.message}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
      ))}
      {(
        [
          ['carriesOver', m['process.carriesOver']()],
          ['published', m['records.publish']()],
        ] as const
      ).map(([name, label]) => (
        <form.Field
          key={name}
          name={name}
        >
          {field => (
            <Label>
              <Checkbox
                checked={field.state.value}
                onCheckedChange={field.handleChange}
              />
              {label}
            </Label>
          )}
        </form.Field>
      ))}
      <Button
        type="submit"
        className="self-start"
        disabled={pending}
      >
        {m['records.save']()}
      </Button>
    </form>
  )
}
