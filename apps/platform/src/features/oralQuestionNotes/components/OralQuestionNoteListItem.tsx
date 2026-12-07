import type { OralQuestionNoteItem as OralQuestionNote } from '@inzpro/api-contracts/modules/oral-study/responses'
import { Item, ItemContent, ItemDescription, ItemTitle } from '@inzpro/ui/components/item'
import { RichText } from '@inzpro/ui/components/rich-text'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import {
  QuestionNoteListItemFooter,
  QuestionNoteListItemFooterSkeleton,
} from '~platform/features/questionNotes/components/QuestionNoteListItemFooter'
import { WithdrawnQuestionBadge } from '~platform/features/questionNotes/components/WithdrawnQuestionBadge'

import { useSaveListedOralQuestionNote } from '../hooks/useSaveListedOralQuestionNote'

type OralQuestionNoteListItemProps = { question: OralQuestionNote }

export const OralQuestionNoteListItem: React.FC<OralQuestionNoteListItemProps> = ({ question }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const note = useSaveListedOralQuestionNote(user.id, {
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
                  to="/ustny/pytanie/$questionId"
                  params={{ questionId: question.questionId }}
                  className="outline-none after:absolute after:inset-0"
                />
              )
            }
          >
            <RichText
              content={question.body.content}
              assets={question.body.assets}
            />
          </ItemTitle>
          <ItemDescription className="line-clamp-2 text-xs">
            {question.category.name}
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

export const OralQuestionNoteListItemSkeleton = () => (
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
          className="max-w-48"
        />
      </ItemContent>
      <QuestionNoteListItemFooterSkeleton />
    </Item>
  </li>
)
