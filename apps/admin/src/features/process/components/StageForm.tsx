import type { ManagedProcessStage } from '@inzpro/api-contracts/modules/admin-process/responses'
import {
  formalitiesProcessStagePhase,
  maxProcessSortOrder,
  maxProcessStageNameLength,
  ProcessStageCode,
  ProcessStagePhase,
  processStagePhases,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Label } from '@inzpro/ui/components/label'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { SelectField } from '~admin/components/SelectField'
import { TextInputField } from '~admin/components/TextInputField'
import { recordOrder, recordUrl } from '~admin/features/chambers/validation'
import { RichContentField } from '~admin/features/content/components/RichContentField'
import { blankRichContent } from '~admin/features/content/utils/draft'
import { requiredText } from '~admin/features/content/validation'
import { m } from '~admin/paraglide/messages.js'

import { saveWithToast } from '../lib/save-with-toast'
import { stagePhaseLabel } from '../lib/stage-phase-label'

export type StageEntry = {
  code: string
  name: string
  phase: ProcessStagePhase
  description: RichContent
  sortOrder: number
  published: boolean
  sourceUrl: string
}

type StageFormProps = {
  stage?: ManagedProcessStage
  defaultOrder?: number
  pending: boolean
  save: (entry: StageEntry) => Promise<object | void>
}

const code = () =>
  Schema.String.check(
    Schema.makeFilter(value => Schema.is(ProcessStageCode)(value.trim()), {
      message: m['process.codeInvalid'](),
    }),
  )

export const StageForm = ({ stage, defaultOrder = 0, pending, save }: StageFormProps) => {
  const form = useForm({
    defaultValues: {
      code: stage?.code ?? '',
      name: stage?.name ?? '',
      phase: stage?.phase ?? formalitiesProcessStagePhase,
      description: stage
        ? Schema.decodeUnknownSync(RichContent)(stage.description.content)
        : blankRichContent(),
      sortOrder: String(stage?.sortOrder ?? defaultOrder),
      sourceUrl: stage?.sourceUrl ?? '',
      published: stage?.published ?? false,
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.toType(
          Schema.Struct({
            code: code(),
            name: requiredText(maxProcessStageNameLength, m['records.required']()),
            phase: ProcessStagePhase,
            description: RichContent,
            sortOrder: recordOrder(maxProcessSortOrder),
            sourceUrl: recordUrl(),
            published: Schema.Boolean,
          }),
        ),
      ),
    },
    onSubmit: ({ value }) =>
      saveWithToast(
        save({
          ...value,
          code: value.code.trim(),
          name: value.name.trim(),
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
      {stage === undefined && (
        <form.Field name="code">
          {field => (
            <div className="flex flex-col gap-1">
              <TextInputField
                label={m['process.code']()}
                value={field.state.value}
                problem={field.state.meta.errors[0]?.message}
                onBlur={field.handleBlur}
                onChange={field.handleChange}
              />
              <p className="text-muted-foreground text-xs">{m['process.codeHint']()}</p>
            </div>
          )}
        </form.Field>
      )}
      <form.Field name="phase">
        {field => (
          <SelectField
            label={m['process.phase']()}
            value={field.state.value}
            items={processStagePhases.map(value => ({ value, label: stagePhaseLabel(value) }))}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      {(
        [
          ['name', m['process.name']()],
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
      <form.Field name="description">
        {field => (
          <RichContentField
            label={m['process.description']()}
            value={field.state.value}
            errors={field.state.meta.errors}
            invalid={!field.state.meta.isValid}
            disabled={pending}
            assets={stage?.description.assets}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="published">
        {field => (
          <Label>
            <Checkbox
              checked={field.state.value}
              onCheckedChange={field.handleChange}
            />
            {m['records.publish']()}
          </Label>
        )}
      </form.Field>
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
