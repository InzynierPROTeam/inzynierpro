import type { WrittenQuestionDetails } from '@inzpro/api-contracts/modules/written-content/responses'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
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
import { joinWithDivider } from '@inzpro/utils/string'
import { LoaderCircle, Pencil } from 'lucide-react'
import {
  DraftBadge,
  QuestionStateBadges,
} from '~admin/features/content/components/QuestionStateBadges'
import { useOpenWrittenDraftMutation } from '~admin/features/content/hooks/useOpenWrittenDraftMutation'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { questionRouteApi } from '../utils/routes'

type QuestionProfileProps = { question: WrittenQuestionDetails }

export const QuestionProfile: React.FC<QuestionProfileProps> = ({ question }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>
          {m['writtenContent.questionTitle']()}
        </SectionHeaderTitle>
        <SectionHeaderDescription>
          {joinWithDivider([question.document.abbreviation, question.document.title], ' · ')}
        </SectionHeaderDescription>
        <QuestionStateBadges state={question.state}>
          {question.draft !== null && <DraftBadge />}
        </QuestionStateBadges>
      </SectionHeaderContent>
      {question.draft === null && hasPermission(session, contentEditPermission) && (
        <SectionHeaderActions>
          <EditQuestionButton />
        </SectionHeaderActions>
      )}
    </SectionHeader>
  )
}

const EditQuestionButton = () => {
  const { questionId } = questionRouteApi.useParams()
  const mutation = useOpenWrittenDraftMutation()

  const openDraft = () =>
    void toast.promise(mutation.mutateAsync({ params: { questionId }, query: {} }), {
      loading: { title: m['writtenContent.opening']() },
      success: { title: m['writtenContent.opened']() },
      error: { title: m['writtenContent.openFailed']() },
    })

  return (
    <Button
      onClick={openDraft}
      disabled={mutation.isPending}
    >
      {mutation.isPending ? <LoaderCircle className="animate-spin" /> : <Pencil />}
      {m['writtenContent.edit']()}
    </Button>
  )
}

export const QuestionProfileSkeleton = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SectionHeader>
      <SectionHeaderContent>
        <Skeleton className="h-6 w-48 max-w-full" />
        <Skeleton className="h-6 w-80 max-w-full" />
        <Skeleton className="h-5 w-28 rounded-4xl" />
      </SectionHeaderContent>
      {hasPermission(session, contentEditPermission) && (
        <SectionHeaderActions>
          <Skeleton className="h-9 w-24 rounded-4xl" />
        </SectionHeaderActions>
      )}
    </SectionHeader>
  )
}

export const QuestionMissing = () => (
  <Empty role="alert">
    <EmptyHeader>
      <EmptyTitle>{m['writtenContent.missingTitle']()}</EmptyTitle>
      <EmptyDescription>{m['writtenContent.missingDescription']()}</EmptyDescription>
    </EmptyHeader>
  </Empty>
)
