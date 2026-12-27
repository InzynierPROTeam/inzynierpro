import type { OralQuestionNoteItem as OralQuestionNote } from '@inzpro/api-contracts/modules/oral-study/responses'
import { RichText } from '@inzpro/ui/components/rich-text'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { QuestionListItem } from '~platform/components/QuestionListItem'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { QuestionNoteListItemFooter } from '~platform/features/questionNotes/components/QuestionNoteListItemFooter'
import { WithdrawnQuestionBadge } from '~platform/features/questionNotes/components/WithdrawnQuestionBadge'

import { useSaveListedOralQuestionNoteMutation } from '../hooks/useSaveListedOralQuestionNoteMutation'

type OralQuestionNoteListItemProps = { question: OralQuestionNote; description?: React.ReactNode }

export const OralQuestionNoteListItem: React.FC<OralQuestionNoteListItemProps> = ({
  question,
  description,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const note = useSaveListedOralQuestionNoteMutation(user.id, {
    params: { qualificationPathId: selectedPath.id, questionId: question.questionId },
  })

  return (
    <QuestionListItem
      link={
        question.isWithdrawn ? undefined : (
          <Link
            to="/ustny/pytanie/$questionId"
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
      <RichText
        content={question.body.content}
        assets={question.body.assets}
      />
    </QuestionListItem>
  )
}
