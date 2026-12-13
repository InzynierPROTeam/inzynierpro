import type { SaveWrittenDraftError } from '@inzpro/api-client/modules/learning-content'
import type { WrittenRevision } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Alert, AlertAction, AlertDescription } from '@inzpro/ui/components/alert'
import { Button } from '@inzpro/ui/components/button'
import { FieldGroup } from '@inzpro/ui/components/field'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { toast } from '@inzpro/ui/components/toast'
import { Match } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { useId, useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { useDraftForm } from '../hooks/useDraftForm'
import { useSaveDraft } from '../hooks/useSaveDraft'
import { toDraft, toDraftContent } from '../utils/draft'
import { questionRouteApi } from '../utils/routes'
import { draftForm } from '../validation'
import { DiscardDraft } from './DiscardDraft'
import { DraftDecisions, DraftDecisionsSkeleton } from './DraftDecisions'
import { DraftFields, DraftFieldsSkeleton } from './DraftFields'
import { VerificationStatus } from './VerificationStatus'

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

  const [loaded, setLoaded] = useState(() => ({
    version: revision.version,
    draft: toDraft(revision, documentId),
  }))

  const mutation = useSaveDraft(({ version }) => setLoaded(current => ({ ...current, version })))

  const isOutdated = revision.version > loaded.version

  const form = useDraftForm({
    values: loaded.draft,
    schema: draftForm(),
    onSubmit: submitted => {
      const request = {
        params: { questionId, revisionId: revision.revisionId },
        payload: { version: loaded.version, ...toDraftContent(submitted) },
      }

      const saved = mutation.mutateAsync(request, {
        onSuccess: () => {
          setLoaded(current => ({ ...current, draft: submitted }))
          form.reset(submitted)
        },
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

  const loadLatest = () => {
    const latest = toDraft(revision, documentId)

    setLoaded({ version: revision.version, draft: latest })
    form.reset(latest)
  }

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    void form.handleSubmit()
  }

  return (
    <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
      {isOutdated && (
        <Alert>
          <AlertDescription>{m['content.outdated']()}</AlertDescription>
          <AlertAction>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadLatest}
            >
              {m['content.loadLatest']()}
            </Button>
          </AlertAction>
        </Alert>
      )}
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
        <form.Subscribe selector={state => state.isDefaultValue}>
          {isSaved => (
            <DraftDecisions
              revision={revision}
              publishedRevisionId={publishedRevisionId}
              disabled={!isSaved || isOutdated || mutation.isPending}
            />
          )}
        </form.Subscribe>
        <DiscardDraft
          draft={{ questionId, revisionId: revision.revisionId, version: loaded.version }}
          warning={discardWarning}
          disabled={mutation.isPending}
        />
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
