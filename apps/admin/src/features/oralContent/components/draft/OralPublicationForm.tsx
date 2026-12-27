import type { PublishOralDraftError } from '@inzpro/api-client/modules/oral-content'
import type { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  RevisionChangeKind,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { plainText } from '@inzpro/rich-content/rich-content'
import { Button } from '@inzpro/ui/components/button'
import { DialogClose, DialogFooter } from '@inzpro/ui/components/dialog'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { SubstantiveAfterWithdrawal } from '~admin/features/content/components/SubstantiveAfterWithdrawal'
import { m } from '~admin/paraglide/messages.js'

import { usePublishOralDraftMutation } from '../../hooks/usePublishOralDraftMutation'
import { oralQuestionRoute } from '../../utils/routes'
import { OralChangeKindField } from './OralChangeKindField'

const publicationSchema = (asksChangeKind: boolean) =>
  Schema.Struct({
    version: QuestionDraftVersion,
    changeKind: asksChangeKind
      ? Schema.String.check(
          Schema.makeFilter(Schema.is(RevisionChangeKind), {
            message: m['content.changeKindRequired'](),
          }),
        )
      : Schema.String,
  })

type OralPublicationFormProps = {
  draft: OralRevision
  published: OralRevision | null
  onPublished: VoidFunction
  children: React.ReactNode
}

export const OralPublicationForm: React.FC<OralPublicationFormProps> = ({
  draft,
  published,
  onPublished,
  children,
}) => {
  const { questionId } = oralQuestionRoute.useParams()
  const mutation = usePublishOralDraftMutation(onPublished)

  const replacesWithdrawn = Boolean(published?.withdrawnAt)

  const chosenChangeKind = (value: string) => {
    if (replacesWithdrawn) {
      return substantiveChange
    }

    return Schema.is(RevisionChangeKind)(value) ? value : null
  }

  const form = useForm({
    defaultValues: { version: draft.version, changeKind: '' },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.toType(publicationSchema(published !== null && !replacesWithdrawn)),
      ),
    },
    onSubmit: ({ value }) => {
      const request = {
        params: { questionId, revisionId: draft.revisionId },
        payload: {
          version: value.version,
          changeKind: chosenChangeKind(value.changeKind),
        },
      }

      void toast.promise(mutation.mutateAsync(request), {
        loading: { title: m['content.publishing']() },
        success: { title: m['content.publicationDone']() },
        error: (error: PublishOralDraftError) => ({
          title: Match.value(error).pipe(
            Match.tag('OralDraftConflict', 'OralQuestionNotFound', 'ChangeKindMismatch', () =>
              m['content.conflict'](),
            ),
            Match.tag('OralDraftNotVerified', () => m['content.publishNotVerified']()),
            Match.tag('DraftVerificationOutdated', () => m['content.verificationOutdated']()),
            Match.tag('OralDraftContentInvalid', () => m['oralContent.invalidDraftContent']()),
            Match.orElse(() => m['content.publishFailed']()),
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
      {children}
      {replacesWithdrawn && (
        <SubstantiveAfterWithdrawal effect={m['oralContent.substantiveEffect']()} />
      )}
      {published && !replacesWithdrawn && (
        <form.Field name="changeKind">
          {field => (
            <OralChangeKindField
              value={field.state.value}
              errors={field.state.meta.errors}
              invalid={!field.state.meta.isValid}
              disabled={mutation.isPending}
              suggestsSubstantive={
                plainText(published.answer.content) !== plainText(draft.answer.content)
              }
              onChange={field.handleChange}
            />
          )}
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
          disabled={mutation.isPending}
        >
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          {m['content.publish']()}
        </Button>
      </DialogFooter>
    </form>
  )
}
