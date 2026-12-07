import type { QuestionNoteItem } from '@inzpro/api-contracts/modules/written-study/responses'
import { Item, ItemContent, ItemDescription, ItemTitle } from '@inzpro/ui/components/item'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { QuestionDocumentLabel } from '~platform/components/QuestionDocumentLabel'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useSaveListedQuestionNote } from '../hooks/useSaveListedQuestionNote'
import {
  QuestionNoteListItemFooter,
  QuestionNoteListItemFooterSkeleton,
} from './QuestionNoteListItemFooter'
import { WithdrawnQuestionBadge } from './WithdrawnQuestionBadge'

type QuestionNoteListItemProps = { question: QuestionNoteItem }

export const QuestionNoteListItem: React.FC<QuestionNoteListItemProps> = ({ question }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const note = useSaveListedQuestionNote(user.id, {
    params: { qualificationPathId: selectedPath.id, questionId: question.questionId },
  })

  return (
    <li>
      <Item
        variant="background-soft"
        className="hover:bg-muted/70 has-[a:focus-visible]:border-ring has-[a:focus-visible]:ring-ring/50 relative has-[a:focus-visible]:ring-3"
      >
        <ItemContent className="gap-1">
          {question.isWithdrawn && <WithdrawnQuestionBadge />}
          <ItemTitle
            className="line-clamp-2 block"
            render={
              question.isWithdrawn ? (
                <div />
              ) : (
                <Link
                  to="/nauka/pytanie/$questionId"
                  params={{ questionId: question.questionId }}
                  className="outline-none after:absolute after:inset-0"
                />
              )
            }
          >
            {question.body}
          </ItemTitle>
          <ItemDescription className="line-clamp-2 text-xs">
            <QuestionDocumentLabel document={question.document} />
          </ItemDescription>
        </ItemContent>
        <QuestionNoteListItemFooter
          note={question.note}
          isWithdrawn={question.isWithdrawn}
          isSaving={note.isPending}
          onSave={note.mutateAsync}
        />
      </Item>
    </li>
  )
}

export const QuestionNoteListItemSkeleton = () => (
  <li aria-hidden>
    <Item variant="background-soft">
      <ItemContent className="gap-1">
        <TextSkeleton
          size="sm"
          leading="snug"
          lines={2}
          className="max-w-xl"
        />
        <TextSkeleton
          size="xs"
          className="max-w-xs"
        />
      </ItemContent>
      <QuestionNoteListItemFooterSkeleton />
    </Item>
  </li>
)
