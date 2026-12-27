import { type EditionPayload } from '@inzpro/api-contracts/modules/learning-content/requests'
import {
  type SourceEdition,
  UploadedPdf,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ExternalUrl } from '@inzpro/domain/common/external-url'
import {
  ContentAvailability,
  EditionTextKind,
  editionTextKindValues,
  metadataOnlyAvailability,
  originalText,
  pdfOnlyAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectItem,
  SelectContent,
} from '@inzpro/ui/components/select'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { formatWarsawIsoDate, pickedDayToUtcIsoDateTime } from '@inzpro/utils/date'
import { useForm, useSelector, revalidateLogic } from '@tanstack/react-form'
import { useIsMutating } from '@tanstack/react-query'
import { Schema } from 'effect'
import { useId } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { useInvalidateSources } from '../hooks/useInvalidateSources'
import { canDownload, pdfUploadKey, availabilityNames, textKindNames, sourceToast } from '../utils'
import { PdfField } from './PdfField'

const dayOf = (date?: UtcIsoDateTime | null) => (date ? formatWarsawIsoDate(date) : '')

const timestamp = (day: string, previous?: UtcIsoDateTime | null) =>
  previous && dayOf(previous) === day ? previous : pickedDayToUtcIsoDateTime(day)

const editionSchema = Schema.Struct({
  label: Schema.NonEmptyString.check(Schema.isTrimmed()),
  effectiveFrom: Schema.NonEmptyString,
  externalUrl: ExternalUrl,
  textKind: EditionTextKind,
  availability: ContentAvailability,
  downloadable: Schema.Boolean,
  baseText: Schema.String,
  stateDate: Schema.String,
  amendingProvisions: Schema.String,
  pdf: Schema.NullOr(UploadedPdf),
  originalEffectiveFrom: Schema.NullOr(UtcIsoDateTime),
  originalStateDate: Schema.NullOr(UtcIsoDateTime),
})

type EditionFormProps = {
  edition: typeof SourceEdition.Type | null
  availableModes: readonly ContentAvailability[]
  save: (payload: typeof EditionPayload.Type) => Promise<void>
  publishing?: boolean
  children: (state: { dirty: boolean; busy: boolean }) => React.ReactNode
}

export const EditionForm = ({
  edition,
  availableModes,
  save,
  publishing,
  children,
}: EditionFormProps) => {
  const id = useId()
  const invalidate = useInvalidateSources()
  const uploading = useIsMutating({ mutationKey: pdfUploadKey }) > 0

  const initialPdf: typeof UploadedPdf.Type | null =
    edition?.pdfAssetId && edition.pdf
      ? { id: edition.pdfAssetId, pageCount: edition.pdf.pageCount }
      : null

  const form = useForm({
    defaultValues: {
      label: edition?.label ?? '',
      textKind: edition?.textKind ?? originalText,
      effectiveFrom: dayOf(edition?.effectiveFrom),
      externalUrl: edition?.externalUrl ?? '',
      availability: edition?.availability ?? metadataOnlyAvailability,
      downloadable: edition?.downloadable ?? false,
      baseText: edition?.baseText ?? '',
      stateDate: dayOf(edition?.stateDate),
      amendingProvisions: edition?.amendingProvisions.join('\n') ?? '',
      pdf: initialPdf,
      originalEffectiveFrom: edition?.effectiveFrom ?? null,
      originalStateDate: edition?.stateDate ?? null,
    },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(Schema.toType(editionSchema)) },
    onSubmitInvalid: () => toast.error({ title: m['sources.invalidEdition']() }),
    onSubmit: async ({ value }) => {
      if (value.availability === pdfOnlyAvailability && !value.pdf) {
        toast.error({ title: m['sources.missingPdf']() })

        return
      }

      const saving = save({
        availability: value.availability,
        downloadable: canDownload(value.availability, value.pdf !== null) && value.downloadable,
        label: value.label,
        textKind: value.textKind,
        effectiveFrom: timestamp(value.effectiveFrom, value.originalEffectiveFrom),
        externalUrl: value.externalUrl,
        baseText: value.baseText.trim() || null,
        stateDate: value.stateDate ? timestamp(value.stateDate, value.originalStateDate) : null,
        amendingProvisions: value.amendingProvisions
          .split('\n')
          .map(line => line.trim())
          .filter(Boolean),
        pdfAssetId: value.pdf?.id ?? null,
      }).then(async () => {
        await invalidate()
        form.reset(value)
      })

      void toast.promise(saving, sourceToast())
      await saving.catch(() => undefined)
    },
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  const submitting = useSelector(form.store, state => state.isSubmitting)
  const busy = uploading || Boolean(publishing) || submitting

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex w-full max-w-2xl min-w-0 flex-col gap-5"
    >
      <fieldset
        disabled={busy}
        className="flex min-w-0 flex-col gap-5"
      >
        <form.Field name="label">
          {field => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={`${id}-label`}>{m['sources.label']()}</FieldLabel>
              <Input
                id={`${id}-label`}
                type="text"
                value={field.state.value}
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                onChange={event => field.handleChange(event.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="textKind">
          {field => (
            <Field>
              <FieldLabel htmlFor={field.name}>{m['sources.textKind']()}</FieldLabel>
              <Select
                value={field.state.value}
                onValueChange={item => field.handleChange(item ?? field.state.value)}
                items={editionTextKindValues.map(item => ({
                  value: item,
                  label: textKindNames[item](),
                }))}
              >
                <SelectTrigger
                  id={field.name}
                  className="w-full min-w-0"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {editionTextKindValues.map(item => (
                    <SelectItem
                      key={item}
                      value={item}
                    >
                      {textKindNames[item]()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        </form.Field>
        <form.Field name="effectiveFrom">
          {field => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={`${id}-effectiveFrom`}>
                {m['sources.effectiveFrom']()}
              </FieldLabel>
              <Input
                id={`${id}-effectiveFrom`}
                type="date"
                value={field.state.value}
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                onChange={event => field.handleChange(event.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="externalUrl">
          {field => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={`${id}-externalUrl`}>{m['sources.externalUrl']()}</FieldLabel>
              <Input
                id={`${id}-externalUrl`}
                type="url"
                value={field.state.value}
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                onChange={event => field.handleChange(event.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="baseText">
          {field => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={`${id}-baseText`}>{m['sources.baseText']()}</FieldLabel>
              <Input
                id={`${id}-baseText`}
                type="text"
                value={field.state.value}
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                onChange={event => field.handleChange(event.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="amendingProvisions">
          {field => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={`${id}-amendingProvisions`}>
                {m['sources.amendingProvisions']()}
              </FieldLabel>
              <Textarea
                id={`${id}-amendingProvisions`}
                value={field.state.value}
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                onChange={event => field.handleChange(event.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="stateDate">
          {field => (
            <Field data-invalid={!field.state.meta.isValid}>
              <FieldLabel htmlFor={`${id}-stateDate`}>{m['sources.stateDate']()}</FieldLabel>
              <Input
                id={`${id}-stateDate`}
                type="date"
                value={field.state.value}
                onBlur={field.handleBlur}
                aria-invalid={!field.state.meta.isValid}
                onChange={event => field.handleChange(event.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="pdf">
          {field => (
            <PdfField
              value={field.state.value}
              url={initialPdf?.id === field.state.value?.id ? (edition?.pdf?.url ?? null) : null}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
        <form.Field name="availability">
          {field => (
            <Field>
              <FieldLabel htmlFor={field.name}>{m['sources.availability']()}</FieldLabel>
              <Select
                value={field.state.value}
                onValueChange={item => field.handleChange(item ?? field.state.value)}
                items={availableModes.map(item => ({
                  value: item,
                  label: availabilityNames[item](),
                }))}
              >
                <SelectTrigger
                  id={field.name}
                  className="w-full min-w-0"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableModes.map(item => (
                    <SelectItem
                      key={item}
                      value={item}
                    >
                      {availabilityNames[item]()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        </form.Field>
        <form.Subscribe
          selector={state => canDownload(state.values.availability, state.values.pdf !== null)}
        >
          {allowed => (
            <form.Field name="downloadable">
              {field => (
                <Label>
                  <Checkbox
                    disabled={!allowed}
                    checked={allowed && field.state.value}
                    onCheckedChange={field.handleChange}
                  />
                  {m['sources.downloadable']()}
                </Label>
              )}
            </form.Field>
          )}
        </form.Subscribe>
      </fieldset>
      <form.Subscribe selector={state => state.isDirty}>
        {dirty => children({ dirty, busy })}
      </form.Subscribe>
    </form>
  )
}
