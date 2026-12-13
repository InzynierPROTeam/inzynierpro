import type { CreateWrittenQuestionError } from '@inzpro/api-client/modules/written-content'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Button } from '@inzpro/ui/components/button'
import { FieldGroup } from '@inzpro/ui/components/field'
import { toast } from '@inzpro/ui/components/toast'
import { Match } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { emptyDraft, toDraftContent } from '~admin/features/writtenContent/utils/draft'
import { newQuestionForm } from '~admin/features/writtenContent/validation'
import { m } from '~admin/paraglide/messages.js'

import { useCreateQuestion } from '../hooks/useCreateQuestion'
import { useDraftForm } from '../hooks/useDraftForm'
import { DocumentPaths } from './DocumentPaths'
import { DocumentSelect } from './DocumentSelect'
import { DraftFields } from './DraftFields'

type NewQuestionFormProps = { onCreated: (questionId: WrittenQuestionId) => void }

export const NewQuestionForm: React.FC<NewQuestionFormProps> = ({ onCreated }) => {
  const mutation = useCreateQuestion(onCreated)

  const form = useDraftForm({
    values: emptyDraft(),
    schema: newQuestionForm(),
    onSubmit: submitted => {
      const payload = {
        documentId: ReferenceDocumentId.make(submitted.documentId),
        ...(submitted.pathIds && { pathIds: submitted.pathIds }),
        ...toDraftContent(submitted),
      }

      void toast.promise(mutation.mutateAsync({ payload }), {
        loading: { title: m['content.creating']() },
        success: { title: m['content.created']() },
        error: (error: CreateWrittenQuestionError) => ({
          title: Match.value(error).pipe(
            Match.tag('QuestionPathUnavailable', () => m['content.pathUnavailable']()),
            Match.tag('QuestionImageUnknown', () => m['content.imageUnknown']()),
            Match.tag('QuestionReferenceDocumentUnknown', () => m['content.referenceUnknown']()),
            Match.orElse(() => m['content.createFailed']()),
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
      className="flex w-full max-w-3xl min-w-0 flex-col gap-5"
      onSubmit={submitForm}
      noValidate
    >
      <FieldGroup>
        <DocumentSelect
          form={form}
          disabled={mutation.isPending}
        />
        <DocumentPaths
          form={form}
          disabled={mutation.isPending}
        />
        <DraftFields
          form={form}
          disabled={mutation.isPending}
        />
      </FieldGroup>
      <Button
        type="submit"
        className="self-start"
        disabled={mutation.isPending}
      >
        {mutation.isPending && <LoaderCircle className="animate-spin" />}
        {m['content.createDraft']()}
      </Button>
    </form>
  )
}
