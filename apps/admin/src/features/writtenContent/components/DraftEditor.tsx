import type { SaveWrittenDraftError } from '@inzpro/api-client/modules/written-content'
import type { WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Button } from '@inzpro/ui/components/button'
import { FieldGroup } from '@inzpro/ui/components/field'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { toast } from '@inzpro/ui/components/toast'
import { Match } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { useId } from 'react'
import { VerificationStatus } from '~admin/features/content/components/VerificationStatus'
import { toDraft, toDraftContent } from '~admin/features/writtenContent/utils/draft'
import { draftForm } from '~admin/features/writtenContent/validation'
import { m } from '~admin/paraglide/messages.js'

import { useDraftForm } from '../hooks/useDraftForm'
import { useSaveDraft } from '../hooks/useSaveDraft'
import { questionRouteApi } from '../utils/routes'
import { DiscardDraft } from './DiscardDraft'
import { DraftDecisions, DraftDecisionsSkeleton } from './DraftDecisions'
import { DraftFields, DraftFieldsSkeleton } from './DraftFields'
import { OutdatedDraftAlert } from './OutdatedDraftAlert'

type DraftEditorProps = {
  revision: WrittenRevision
  documentId: ReferenceDocumentId
  publishedRevisionId: QuestionRevisionId | null
  discardWarning: string
}

export const DraftEditor: React.FC<DraftEditorProps> = ({
  revision,
  documentId,
  publishedRevisionId,
  discardWarning,
}) => {
  const { questionId } = questionRouteApi.useParams()
  const formId = useId()

  const mutation = useSaveDraft()

  const form = useDraftForm({
    values: toDraft(revision, documentId),
    schema: draftForm(),
    onSubmit: submitted => {
      const request = {
        params: { questionId, revisionId: revision.revisionId },
        payload: { version: submitted.version, ...toDraftContent(submitted) },
      }

      const saved = mutation.mutateAsync(request, {
        onSuccess: ({ version }) => form.reset({ ...submitted, version }),
      })

      void toast.promise(saved, {
        loading: { title: m['content.saving']() },
        success: { title: m['content.saved']() },
        error: (error: SaveWrittenDraftError) => ({
          title: Match.value(error).pipe(
            Match.tag('WrittenDraftConflict', () => m['content.conflict']()),
            Match.tag('QuestionImageUnknown', () => m['content.imageUnknown']()),
            Match.tag('QuestionReferenceDocumentUnknown', () => m['content.referenceUnknown']()),
            Match.orElse(() => m['content.saveFailed']()),
          ),
        }),
      })
    },
  })

  const loadLatest = () => form.reset(toDraft(revision, documentId))

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    void form.handleSubmit()
  }

  return (
    <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
      <form.Subscribe selector={state => revision.version > state.values.version}>
        {isOutdated => isOutdated && <OutdatedDraftAlert onLoadLatest={loadLatest} />}
      </form.Subscribe>
      <VerificationStatus verification={revision.verification} />
      <form
        id={formId}
        onSubmit={submitForm}
        noValidate
      >
        <FieldGroup>
          <DraftFields
            form={form}
            assets={revision.explanation.assets}
            disabled={mutation.isPending}
          />
        </FieldGroup>
      </form>
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          form={formId}
          disabled={mutation.isPending}
        >
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          {m['content.save']()}
        </Button>
        <form.Subscribe
          selector={state => state.isDefaultValue && revision.version <= state.values.version}
        >
          {isSaved => (
            <DraftDecisions
              revision={revision}
              publishedRevisionId={publishedRevisionId}
              disabled={!isSaved || mutation.isPending}
            />
          )}
        </form.Subscribe>
        <form.Subscribe selector={state => state.values.version}>
          {version => (
            <DiscardDraft
              draft={{ questionId, revisionId: revision.revisionId, version }}
              warning={discardWarning}
              disabled={mutation.isPending}
            />
          )}
        </form.Subscribe>
      </div>
    </div>
  )
}

export const DraftEditorSkeleton = () => (
  <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
    <Skeleton className="h-5 w-32" />
    <FieldGroup>
      <DraftFieldsSkeleton />
    </FieldGroup>
    <div className="flex flex-wrap gap-2">
      <Skeleton className="h-9 w-44 rounded-4xl" />
      <DraftDecisionsSkeleton />
      <Skeleton className="h-9 w-40 rounded-4xl" />
    </div>
  </div>
)
