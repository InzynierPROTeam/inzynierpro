import type { QuestionNoteItem } from '@inzpro/api-contracts/modules/written-study/responses'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { QuestionListItem } from '~platform/components/QuestionListItem'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useSaveListedQuestionNoteMutation } from '../hooks/useSaveListedQuestionNoteMutation'
import { QuestionNoteListItemFooter } from './QuestionNoteListItemFooter'
import { WithdrawnQuestionBadge } from './WithdrawnQuestionBadge'

type QuestionNoteListItemProps = { question: QuestionNoteItem; description?: React.ReactNode }

export const QuestionNoteListItem: React.FC<QuestionNoteListItemProps> = ({
  question,
  description,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const note = useSaveListedQuestionNoteMutation(user.id, {
    params: { qualificationPathId: selectedPath.id, questionId: question.questionId },
  })

  return (
    <QuestionListItem
      link={
        question.isWithdrawn ? undefined : (
          <Link
            to="/pisemny/pytanie/$questionId"
            params={{ questionId: question.questionId }}
          />
        )
      }
      isFavorite={question.isFavorite}
      hasNote
      badge={question.isWithdrawn && <WithdrawnQuestionBadge />}
      description={description}
      footer={
        <QuestionNoteListItemFooter
          note={question.note}
          isWithdrawn={question.isWithdrawn}
          isSaving={note.isPending}
          onSave={note.mutateAsync}
        />
      }
    >
      {question.body}
    </QuestionListItem>
  )
}
