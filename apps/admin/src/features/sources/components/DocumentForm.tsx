import { SourceConflict } from '@inzpro/api-contracts/modules/learning-content/errors'
import { type SourceDocumentPayload } from '@inzpro/api-contracts/modules/learning-content/requests'
import type { SourceDocument } from '@inzpro/api-contracts/modules/learning-content/responses'
import { statuteDocument } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ReferenceDocumentCode,
  ReferenceDocumentKind,
  referenceDocumentKindValues,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Field, FieldLabel, FieldError } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectItem,
  SelectContent,
} from '@inzpro/ui/components/select'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { useInvalidateSources } from '../hooks/useInvalidateSources'

const names = {
  statute: m['sources.statute'],
  regulation: m['sources.regulation'],
  standard: m['sources.standard'],
  code: m['sources.codeKind'],
  manual: m['sources.manual'],
  guideline: m['sources.guideline'],
}

const schema = Schema.Struct({
  kind: ReferenceDocumentKind,
  code: ReferenceDocumentCode,
  title: Schema.NonEmptyString.check(Schema.isTrimmed()),
  abbreviation: Schema.NonEmptyString.check(Schema.isTrimmed()),
  description: Schema.String,
  eliIdentifier: Schema.String,
})

type DocumentFormProps = {
  document: typeof SourceDocument.Type | null
  save: (payload: typeof SourceDocumentPayload.Type) => Promise<void>
  children: React.ReactNode
}

export const DocumentForm = ({ document: doc, save, children }: DocumentFormProps) => {
  const invalidate = useInvalidateSources()

  const mutation = useMutation({
    mutationFn: (value: typeof schema.Type) =>
      save({
        ...value,
        description: value.description.trim() || null,
        eliIdentifier: value.eliIdentifier.trim() || null,
      }),
    onSuccess: invalidate,
  })

  const form = useForm({
    defaultValues: {
      kind: doc?.kind ?? statuteDocument,
      code: doc?.code ?? '',
      title: doc?.title ?? '',
      abbreviation: doc?.abbreviation ?? '',
      description: doc?.description ?? '',
      eliIdentifier: doc?.eliIdentifier ?? '',
    },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(schema) },
    onSubmitInvalid: () => toast.error({ title: m['sources.invalid']() }),
    onSubmit: ({ value }) => {
      void toast.promise(
        mutation.mutateAsync({ ...value, code: ReferenceDocumentCode.make(value.code) }),
        {
          loading: { title: m['sources.saving']() },
          success: { title: m['sources.saved']() },
          error: error => ({
            title: Schema.is(SourceConflict)(error)
              ? m['sources.duplicate']()
              : m['sources.error'](),
          }),
        },
      )
    },
  })

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      noValidate
      className="flex w-full max-w-2xl min-w-0 flex-col gap-5"
      onSubmit={submitForm}
    >
      <fieldset
        disabled={mutation.isPending}
        className="flex min-w-0 flex-col gap-5"
      >
        <form.Field name="kind">
          {field => (
            <Field>
              <FieldLabel htmlFor={field.name}>{m['sources.kind']()}</FieldLabel>
              <Select
                value={field.state.value}
                onValueChange={item => field.handleChange(item ?? field.state.value)}
                items={referenceDocumentKindValues.map(item => ({
                  value: item,
                  label: names[item](),
                }))}
              >
                <SelectTrigger
                  id={field.name}
                  className="w-full min-w-0"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {referenceDocumentKindValues.map(item => (
                    <SelectItem
                      key={item}
                      value={item}
                    >
                      {names[item]()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        </form.Field>
        <form.Field name="code">
          {field => (
            <Label className="flex-col items-start">
              {m['sources.code']()}
              <Input
                aria-required="true"
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                value={field.state.value}
                onChange={event => field.handleChange(event.target.value)}
              />
              {!field.state.meta.isValid && <FieldError>{m['sources.invalid']()}</FieldError>}
            </Label>
          )}
        </form.Field>
        <form.Field name="abbreviation">
          {field => (
            <Label className="flex-col items-start">
              {m['sources.abbreviation']()}
              <Input
                aria-required="true"
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                value={field.state.value}
                onChange={event => field.handleChange(event.target.value)}
              />
              {!field.state.meta.isValid && <FieldError>{m['sources.required']()}</FieldError>}
            </Label>
          )}
        </form.Field>
        <form.Field name="title">
          {field => (
            <Label className="flex-col items-start">
              {m['sources.name']()}
              <Input
                aria-required="true"
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                value={field.state.value}
                onChange={event => field.handleChange(event.target.value)}
              />
              {!field.state.meta.isValid && <FieldError>{m['sources.required']()}</FieldError>}
            </Label>
          )}
        </form.Field>
        <form.Field name="description">
          {field => (
            <Label className="flex-col items-start">
              {m['sources.description']()}
              <Input
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                value={field.state.value}
                onChange={event => field.handleChange(event.target.value)}
              />
            </Label>
          )}
        </form.Field>
        <form.Field name="eliIdentifier">
          {field => (
            <Label className="flex-col items-start">
              {m['sources.eliIdentifier']()}
              <Input
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                value={field.state.value}
                onChange={event => field.handleChange(event.target.value)}
              />
            </Label>
          )}
        </form.Field>
        {children}
      </fieldset>
    </form>
  )
}
