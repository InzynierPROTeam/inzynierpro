import type { SaveWrittenDraftError } from '@inzpro/api-client/modules/learning-content'
import type { WrittenRevision } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { Alert, AlertAction, AlertDescription } from '@inzpro/ui/components/alert'
import { Button } from '@inzpro/ui/components/button'
import { FieldGroup } from '@inzpro/ui/components/field'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { toast } from '@inzpro/ui/components/toast'
import { Match } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { useDraftForm } from '../hooks/useDraftForm'
import { useSaveDraft } from '../hooks/useSaveDraft'
import { toDraft, toDraftContent } from '../utils/draft'
import { questionRouteApi } from '../utils/routes'
import { draftForm } from '../validation'
import { DiscardDraft } from './DiscardDraft'
import { DraftFields, DraftFieldsSkeleton } from './DraftFields'

type DraftEditorProps = {
  revision: WrittenRevision
  discardWarning: string
}

export const DraftEditor: React.FC<DraftEditorProps> = ({ revision, discardWarning }) => {
  const { questionId } = questionRouteApi.useParams()

  const [loaded, setLoaded] = useState(() => ({
    version: revision.version,
    draft: toDraft(revision),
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

      void toast.promise(mutation.mutateAsync(request), {
        loading: { title: m['content.saving']() },
        success: { title: m['content.saved']() },
        error: (error: SaveWrittenDraftError) => ({
          title: Match.value(error).pipe(
            Match.tag('WrittenDraftConflict', () => m['content.conflict']()),
            Match.tag('QuestionImageUnknown', () => m['content.imageUnknown']()),
            Match.orElse(() => m['content.saveFailed']()),
          ),
        }),
      })
    },
  })

  const loadLatest = () => {
    const latest = toDraft(revision)

    setLoaded({ version: revision.version, draft: latest })
    form.reset(latest)
  }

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
      <FieldGroup>
        <DraftFields
          form={form}
          assets={revision.explanation.assets}
          disabled={mutation.isPending}
        />
      </FieldGroup>
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          disabled={mutation.isPending}
        >
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          {m['content.save']()}
        </Button>
        <DiscardDraft
          draft={{ questionId, revisionId: revision.revisionId, version: loaded.version }}
          warning={discardWarning}
          disabled={mutation.isPending}
        />
      </div>
    </form>
  )
}

export const DraftEditorSkeleton = () => (
  <div className="flex w-full max-w-3xl min-w-0 flex-col gap-5">
    <FieldGroup>
      <DraftFieldsSkeleton />
    </FieldGroup>
    <div className="flex flex-wrap gap-2">
      <Skeleton className="h-9 w-44 rounded-4xl" />
      <Skeleton className="h-9 w-40 rounded-4xl" />
    </div>
  </div>
)
