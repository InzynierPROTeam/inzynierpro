import type { VerifyWrittenDraftError } from '@inzpro/api-client/modules/learning-content'
import type { WrittenRevision } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { DraftVerification } from '@inzpro/api-contracts/modules/learning-content/requests'
import {
  expertVerification,
  maximumVerificationReasoningLength,
  sourceVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { Field, FieldDescription, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Textarea } from '@inzpro/ui/components/textarea'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { useVerifyDraft } from '../hooks/useVerifyDraft'
import { referenceTitle } from '../utils/labels'
import { questionRouteApi } from '../utils/routes'
import { verificationForm } from '../validation'
import { ReferencePreview } from './ReferencePreview'

type VerifyDraftProps = {
  revision: WrittenRevision
  disabled: boolean
}

export const VerifyDraft: React.FC<VerifyDraftProps> = ({ revision, disabled }) => {
  const [open, setOpen] = useState(false)

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
          />
        }
      >
        {m['content.verify']()}
      </DialogTrigger>
      <DialogContent closeLabel={m['common.close']()}>
        <DialogHeader>
          <DialogTitle>{m['content.verifyTitle']()}</DialogTitle>
          <DialogDescription>{m['content.verifyDescription']()}</DialogDescription>
        </DialogHeader>
        <VerificationForm
          revision={revision}
          onVerified={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

type VerificationFormProps = {
  revision: WrittenRevision
  onVerified: VoidFunction
}

const VerificationForm: React.FC<VerificationFormProps> = ({ revision: latest, onVerified }) => {
  const [revision] = useState(latest)
  const { questionId } = questionRouteApi.useParams()
  const mutation = useVerifyDraft(onVerified)
  const essential = revision.references.filter(reference => reference.isCritical)
  const withoutEdition = essential.find(reference => reference.currentEdition === null)

  const form = useForm({
    defaultValues: { expertReasoning: '', reasonings: essential.map(() => '') },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(Schema.toType(verificationForm(essential.length))),
    },
    onSubmit: ({ value }) => {
      const verification: DraftVerification =
        essential.length === 0
          ? { kind: expertVerification, reasoning: value.expertReasoning.trim() }
          : {
              kind: sourceVerification,
              references: essential.flatMap(({ position, currentEdition }, index) =>
                currentEdition
                  ? [
                      {
                        position,
                        editionId: currentEdition.id,
                        reasoning: value.reasonings[index]?.trim() ?? '',
                      },
                    ]
                  : [],
              ),
            }

      const request = {
        params: { questionId, revisionId: revision.revisionId },
        payload: { version: revision.version, verification },
      }

      void toast.promise(mutation.mutateAsync(request), {
        loading: { title: m['content.verifying']() },
        success: { title: m['content.verified']() },
        error: (error: VerifyWrittenDraftError) => ({
          title: Match.value(error).pipe(
            Match.tag('WrittenDraftConflict', () => m['content.conflict']()),
            Match.tag('WrittenDraftVerificationMismatch', () => m['content.conflict']()),
            Match.tag('QuestionReferenceUnavailable', () => m['content.referenceUnavailable']()),
            Match.tag('QuestionReferenceUnlocated', () => m['content.referenceUnlocated']()),
            Match.orElse(() => m['content.verifyFailed']()),
          ),
        }),
      })
    },
  })

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    void form.handleSubmit()
  }

  return (
    <form
      className="flex min-w-0 flex-col gap-5"
      onSubmit={submitForm}
      noValidate
    >
      {essential.map((reference, index) => (
        <form.Field
          key={reference.position}
          name={`reasonings[${index}]`}
        >
          {field => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>{referenceTitle(reference)}</FieldLabel>
                <FieldDescription>
                  {reference.currentEdition
                    ? m['content.verifiedEdition']({ edition: reference.currentEdition.label })
                    : m['content.noEdition']()}
                </FieldDescription>
                <ReferencePreview
                  documentId={reference.document.id}
                  address={reference.address}
                  page={reference.page}
                />
                <Textarea
                  id={field.name}
                  name={field.name}
                  placeholder={m['content.reasoning']()}
                  value={field.state.value}
                  maxLength={maximumVerificationReasoningLength}
                  onBlur={field.handleBlur}
                  onChange={event => field.handleChange(event.target.value)}
                  aria-invalid={isInvalid}
                  disabled={mutation.isPending}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>
      ))}
      {essential.length === 0 && (
        <form.Field name="expertReasoning">
          {field => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>{m['content.expertReasoning']()}</FieldLabel>
                <Textarea
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  maxLength={maximumVerificationReasoningLength}
                  onBlur={field.handleBlur}
                  onChange={event => field.handleChange(event.target.value)}
                  aria-invalid={isInvalid}
                  disabled={mutation.isPending}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>
      )}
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
          disabled={mutation.isPending || withoutEdition !== undefined}
        >
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          {m['content.verify']()}
        </Button>
      </DialogFooter>
    </form>
  )
}
