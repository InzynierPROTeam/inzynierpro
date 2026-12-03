import type { QuestionNoteItem } from '@inzpro/api-contracts/modules/written-study/responses'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useSaveListedQuestionNote } from '../hooks/useSaveListedQuestionNote'
import { DeleteQuestionNoteDialog } from './DeleteQuestionNoteDialog'
import { QuestionDetailsNoteDialog } from './QuestionDetailsNoteDialog'
import { QuestionNoteExcerpt } from './QuestionNoteExcerpt'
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
    <Item
      render={<li />}
      variant="outline"
    >
      <ItemContent className="gap-2">
        {question.isWithdrawn && <WithdrawnQuestionBadge />}
        <ItemTitle
          className="line-clamp-2"
          render={
            question.isWithdrawn ? (
              <div />
            ) : (
              <Link
                to="/nauka/pytanie/$questionId"
                params={{ questionId: question.questionId }}
                className="hover:underline"
              />
            )
          }
        >
          {question.body}
        </ItemTitle>
        <ItemDescription>{question.document.title}</ItemDescription>
        <QuestionNoteExcerpt note={question.note} />
      </ItemContent>
      <ItemActions>
        {!question.isWithdrawn && (
          <QuestionDetailsNoteDialog
            note={question.note}
            isSaving={note.isPending}
            onSave={note.mutateAsync}
          />
        )}
        <DeleteQuestionNoteDialog
          isDeleting={note.isPending}
          onDelete={() => note.mutateAsync('')}
        />
      </ItemActions>
    </Item>
  )
}
