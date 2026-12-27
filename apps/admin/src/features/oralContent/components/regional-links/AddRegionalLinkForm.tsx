import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  recollectionRegionalSource,
  RegionalSourceKind,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { Button } from '@inzpro/ui/components/button'
import { DialogClose, DialogFooter } from '@inzpro/ui/components/dialog'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { useAddRegionalLinkMutation } from '../../hooks/useAddRegionalLinkMutation'
import { oralQuestionRoute } from '../../utils/routes'
import { ChamberField } from './ChamberField'
import { RecalledSourceField } from './RecalledSourceField'
import { SourceKindField } from './SourceKindField'

const regionalLinkSchema = () =>
  Schema.Struct({
    districtChamberId: Schema.String.check(
      Schema.makeFilter(Schema.is(DistrictChamberId), {
        message: m['oralContent.chamberRequired'](),
      }),
    ),
    sourceKind: Schema.String,
    source: Schema.String.check(
      Schema.makeFilter(value => !value.trim() || Schema.is(RecalledQuestionSetId)(value.trim()), {
        message: m['oralContent.sourceInvalid'](),
      }),
    ),
  })

type AddRegionalLinkFormProps = { onAdded: VoidFunction }

export const AddRegionalLinkForm: React.FC<AddRegionalLinkFormProps> = ({ onAdded }) => {
  const { questionId } = oralQuestionRoute.useParams()
  const mutation = useAddRegionalLinkMutation(onAdded)

  const form = useForm({
    defaultValues: { districtChamberId: '', sourceKind: '', source: '' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(regionalLinkSchema()) },
    onSubmit: ({ value }) => {
      const source = value.source.trim()

      const request = {
        params: { questionId },
        payload: {
          districtChamberId: DistrictChamberId.make(value.districtChamberId),
          recalledSetId: source ? RecalledQuestionSetId.make(source) : null,
          sourceKind: Schema.is(RegionalSourceKind)(value.sourceKind) ? value.sourceKind : null,
        },
      }

      void toast.promise(mutation.mutateAsync(request), {
        loading: { title: m['content.saving']() },
        success: { title: m['oralContent.linkSaved']() },
        error: { title: m['oralContent.linkFailed']() },
      })
    },
  })

  const resetSource = () => form.setFieldValue('source', '')

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    void form.handleSubmit()
  }

  return (
    <form
      className="flex min-w-0 flex-col gap-5"
      noValidate
      onSubmit={submitForm}
    >
      <form.Field name="districtChamberId">
        {field => (
          <ChamberField
            value={field.state.value}
            errors={field.state.meta.errors}
            invalid={!field.state.meta.isValid}
            disabled={mutation.isPending}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field
        name="sourceKind"
        listeners={{ onChange: resetSource }}
      >
        {field => (
          <SourceKindField
            value={field.state.value}
            disabled={mutation.isPending}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Subscribe selector={state => state.values.sourceKind}>
        {sourceKind =>
          sourceKind === recollectionRegionalSource && (
            <form.Field name="source">
              {field => (
                <RecalledSourceField
                  value={field.state.value}
                  errors={field.state.meta.errors}
                  invalid={!field.state.meta.isValid}
                  disabled={mutation.isPending}
                  onChange={field.handleChange}
                />
              )}
            </form.Field>
          )
        }
      </form.Subscribe>
      <DialogFooter>
        <DialogClose
          render={
            <Button
              type="button"
              variant="outline"
            />
          }
        >
          {m['common.cancel']()}
        </DialogClose>
        <Button
          type="submit"
          disabled={mutation.isPending}
        >
          {m['oralContent.addLink']()}
        </Button>
      </DialogFooter>
    </form>
  )
}
