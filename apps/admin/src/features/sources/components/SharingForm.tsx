import { EditionSharingPayload } from '@inzpro/api-contracts/modules/learning-content/requests'
import type { SourceEdition } from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  contentAvailabilityValues,
  pdfOnlyAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import { Label } from '@inzpro/ui/components/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectItem,
  SelectContent,
} from '@inzpro/ui/components/select'
import { toast } from '@inzpro/ui/components/toast'
import { useForm, revalidateLogic } from '@tanstack/react-form'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { changeEditionSharing } from '../actions'
import { useInvalidateSources } from '../hooks/useInvalidateSources'
import { canDownload } from '../utils'
import { availabilityNames, sharingToast } from '../utils'

type SharingFormProps = { edition: typeof SourceEdition.Type }

export const SharingForm = ({ edition }: SharingFormProps) => {
  const invalidate = useInvalidateSources()

  const form = useForm({
    defaultValues: { availability: edition.availability, downloadable: edition.downloadable },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(EditionSharingPayload) },
    onSubmit: async ({ value }) => {
      if (value.availability === pdfOnlyAvailability && !edition.pdf) {
        toast.error({ title: m['sources.missingPdf']() })

        return
      }

      const saving = changeEditionSharing({
        params: { editionId: edition.id },
        payload: {
          ...value,
          downloadable: canDownload(value.availability, edition.pdf !== null) && value.downloadable,
        },
      }).then(async () => {
        await invalidate()
        form.reset(value)
      })

      void toast.promise(saving, sharingToast())
      await saving.catch(() => undefined)
    },
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      onSubmit={submit}
      className="flex w-full max-w-2xl min-w-0 flex-col gap-5"
    >
      <form.Subscribe selector={state => state.isSubmitting}>
        {submitting => (
          <fieldset
            className="flex min-w-0 flex-col gap-5"
            disabled={submitting}
          >
            <form.Field name="availability">
              {field => (
                <Field>
                  <FieldLabel htmlFor={field.name}>{m['sources.availability']()}</FieldLabel>
                  <Select
                    value={field.state.value}
                    onValueChange={item => field.handleChange(item ?? field.state.value)}
                    items={contentAvailabilityValues.map(item => ({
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
                      {contentAvailabilityValues.map(item => (
                        <SelectItem
                          disabled={item === pdfOnlyAvailability && !edition.pdf}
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
              selector={state => canDownload(state.values.availability, edition.pdf !== null)}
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

            <form.Subscribe selector={state => state.isDirty}>
              {dirty => (
                <Button
                  className="self-start"
                  type="submit"
                  disabled={!dirty || submitting}
                >
                  {m['sources.share']()}
                </Button>
              )}
            </form.Subscribe>
          </fieldset>
        )}
      </form.Subscribe>
    </form>
  )
}
