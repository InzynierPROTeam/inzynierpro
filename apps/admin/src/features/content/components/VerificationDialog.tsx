import type { RevisionReference } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { DraftVerification } from '@inzpro/api-contracts/modules/learning-content/requests'
import type { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  expertVerification,
  sourceVerification,
  maximumVerificationReasoningLength,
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
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { referenceTitle } from '../utils/labels'
import { requiredText } from '../validation'
import { ReferencePreview } from './ReferencePreview'

const verificationSchema = (essentialReferenceCount: number) => {
  const reasoning = () =>
    requiredText(maximumVerificationReasoningLength, m['content.reasoningRequired']())

  return Schema.Struct({
    expertReasoning: essentialReferenceCount === 0 ? reasoning() : Schema.String,
    reasonings: Schema.mutable(Schema.Array(reasoning())),
  })
}

type VerificationDialogProps = {
  children?: React.ReactNode
  references: ReadonlyArray<RevisionReference>
  version: QuestionDraftVersion
  disabled: boolean
  pending: boolean
  onVerify: (
    verification: DraftVerification,
    version: QuestionDraftVersion,
    close: VoidFunction,
  ) => void
}

export const VerificationDialog: React.FC<VerificationDialogProps> = ({
  children,
  references,
  version,
  disabled,
  pending,
  onVerify,
}) => {
  const [open, setOpen] = useState(false)

  const verify = (verification: DraftVerification, checkedVersion: QuestionDraftVersion) =>
    onVerify(verification, checkedVersion, () => setOpen(false))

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
          references={references}
          version={version}
          pending={pending}
          onSubmit={verify}
        >
          {children}
        </VerificationForm>
      </DialogContent>
    </Dialog>
  )
}

type VerificationFormProps = Pick<
  VerificationDialogProps,
  'references' | 'pending' | 'version' | 'children'
> & {
  onSubmit: (verification: DraftVerification, version: QuestionDraftVersion) => void
}

const VerificationForm: React.FC<VerificationFormProps> = ({
  children,
  references: latest,
  version: latestVersion,
  pending,
  onSubmit,
}) => {
  const [{ references, version }] = useState(() => ({ references: latest, version: latestVersion }))
  const essential = references.filter(reference => reference.isCritical)
  const withoutEdition = essential.find(reference => reference.currentEdition === null)

  const form = useForm({
    defaultValues: { expertReasoning: '', reasonings: essential.map(() => '') },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(Schema.toType(verificationSchema(essential.length))),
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

      onSubmit(verification, version)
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
                  disabled={pending}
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
                  disabled={pending}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>
      )}
      {children}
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
          disabled={pending || withoutEdition !== undefined}
        >
          {pending && <LoaderCircle className="animate-spin" />}
          {m['content.verify']()}
        </Button>
      </DialogFooter>
    </form>
  )
}
