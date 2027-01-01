import type { Uuid } from '@inzpro/domain/common/id'
import {
  type DecisionStatus,
  confirmedImage,
  rejectedImage,
  cancelledImage,
} from '@inzpro/domain/modules/learning-content/image-request'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useForm, revalidateLogic } from '@tanstack/react-form'
import { Schema } from 'effect'
import { TextInputField } from '~admin/components/TextInputField'
import { m } from '~admin/paraglide/messages.js'

import { useDecideImageRequestMutation } from '../hooks/useDecideImageRequestMutation'

type Status = typeof DecisionStatus.Type

type ImageDecisionFormProps = { id: Uuid; proposed: boolean }

const defaultStatus = (): Status => confirmedImage

export const ImageDecisionForm = ({ id, proposed }: ImageDecisionFormProps) => {
  const mutation = useDecideImageRequestMutation()

  const form = useForm({
    defaultValues: { reason: '' },
    onSubmitMeta: defaultStatus(),
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(Schema.Struct({ reason: VerificationReasoning })),
    },
    onSubmit: ({ value, meta }) => {
      void toast.promise(
        mutation.mutateAsync({ payload: { id, status: meta, reason: value.reason } }),
        {
          loading: { title: m['images.saving']() },
          success: { title: m['images.saved']() },
          error: { title: m['images.error']() },
        },
      )
    },
  })

  return (
    <div className="flex flex-col gap-3 border-t pt-4">
      <form.Field name="reason">
        {field => (
          <TextInputField
            label={m['images.reason']()}
            value={field.state.value}
            onChange={field.handleChange}
            onBlur={field.handleBlur}
            problem={field.state.meta.errors.length ? m['images.required']() : undefined}
          />
        )}
      </form.Field>
      <div className="flex flex-wrap gap-2">
        {proposed && (
          <>
            <Button
              disabled={mutation.isPending}
              onClick={() => void form.handleSubmit(confirmedImage)}
            >
              {m['images.confirm']()}
            </Button>
            <Button
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => void form.handleSubmit(rejectedImage)}
            >
              {m['images.reject']()}
            </Button>
          </>
        )}
        <Button
          variant="ghost"
          disabled={mutation.isPending}
          onClick={() => void form.handleSubmit(cancelledImage)}
        >
          {m['images.cancel']()}
        </Button>
      </div>
    </div>
  )
}
