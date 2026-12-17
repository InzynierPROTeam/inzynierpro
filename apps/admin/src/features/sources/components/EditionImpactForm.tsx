import type { SourceEdition } from '@inzpro/api-contracts/modules/learning-content/responses'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { m } from '~admin/paraglide/messages.js'

import { analyzeEditionImpact } from '../actions'
import { useInvalidateSourceReviews } from '../hooks/useInvalidateSources'
import { sourceToast } from '../utils'

type Edition = typeof SourceEdition.Type

type ImpactFormProps = {
  edition: Edition
  editions: ReadonlyArray<Pick<Edition, 'id' | 'label'>>
  close: () => void
}

export const EditionImpactForm = ({ edition, editions, close }: ImpactFormProps) => {
  const invalidateWork = useInvalidateSourceReviews()

  const form = useForm({
    defaultValues: { fromEditionId: '' },
    validationLogic: revalidateLogic(),
    validators: {
      onSubmit: Schema.toStandardSchemaV1(Schema.Struct({ fromEditionId: DocumentEditionId })),
    },
    onSubmit: async ({ value }) => {
      await toast.promise(
        analyzeEditionImpact({
          payload: {
            fromEditionId: DocumentEditionId.make(value.fromEditionId),
            toEditionId: edition.id,
          },
        }).then(invalidateWork),
        {
          ...sourceToast(),
          success: { title: m['sources.impactSaved']() },
        },
      )
      close()
    },
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit().catch(constVoid)
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={submit}
    >
      <form.Field name="fromEditionId">
        {field => (
          <Field>
            <FieldLabel htmlFor={field.name}>{m['sources.impactFromEdition']()}</FieldLabel>
            <Select
              value={field.state.value}
              onValueChange={value => field.handleChange(value ?? '')}
            >
              <SelectTrigger
                id={field.name}
                className="w-full min-w-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {editions.map(item => (
                  <SelectItem
                    key={item.id}
                    value={item.id}
                  >
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      </form.Field>
      <form.Subscribe selector={state => !state.values.fromEditionId || state.isSubmitting}>
        {disabled => (
          <Button
            type="submit"
            disabled={disabled}
          >
            {m['sources.analyzeImpact']()}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
