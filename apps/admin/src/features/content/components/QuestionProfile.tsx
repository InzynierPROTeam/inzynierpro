import type { WrittenQuestionDetails } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { Button } from '@inzpro/ui/components/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { toast } from '@inzpro/ui/components/toast'
import { LoaderCircle, Pencil } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { useOpenDraft } from '../hooks/useOpenDraft'
import { questionRouteApi } from '../utils/routes'
import { QuestionStateBadges } from './QuestionStateBadges'

type QuestionProfileProps = { question: WrittenQuestionDetails }

export const QuestionProfile: React.FC<QuestionProfileProps> = ({ question }) => (
  <SectionHeader>
    <SectionHeaderContent>
      <SectionHeaderTitle render={<h1 />}>{m['content.questionTitle']()}</SectionHeaderTitle>
      <SectionHeaderDescription>
        {`${question.document.abbreviation} · ${question.document.title}`}
      </SectionHeaderDescription>
      <QuestionStateBadges
        state={question.state}
        hasDraft={question.draft !== null}
      />
    </SectionHeaderContent>
    {question.draft === null && (
      <SectionHeaderActions>
        <EditQuestionButton />
      </SectionHeaderActions>
    )}
  </SectionHeader>
)

const EditQuestionButton = () => {
  const { questionId } = questionRouteApi.useParams()
  const mutation = useOpenDraft()

  const openDraft = () =>
    void toast.promise(mutation.mutateAsync({ params: { questionId } }), {
      loading: { title: m['content.opening']() },
      success: { title: m['content.opened']() },
      error: { title: m['content.openFailed']() },
    })

  return (
    <Button
      onClick={openDraft}
      disabled={mutation.isPending}
    >
      {mutation.isPending ? <LoaderCircle className="animate-spin" /> : <Pencil />}
      {m['content.edit']()}
    </Button>
  )
}

export const QuestionProfileSkeleton = () => (
  <SectionHeader>
    <SectionHeaderContent>
      <Skeleton className="h-6 w-48 max-w-full" />
      <Skeleton className="h-6 w-80 max-w-full" />
      <Skeleton className="h-5 w-28 rounded-4xl" />
    </SectionHeaderContent>
    <SectionHeaderActions>
      <Skeleton className="h-9 w-24 rounded-4xl" />
    </SectionHeaderActions>
  </SectionHeader>
)

export const QuestionMissing = () => (
  <Empty role="alert">
    <EmptyHeader>
      <EmptyTitle>{m['content.missingTitle']()}</EmptyTitle>
      <EmptyDescription>{m['content.missingDescription']()}</EmptyDescription>
    </EmptyHeader>
  </Empty>
)
