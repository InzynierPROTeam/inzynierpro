import type { OralQuestionNoteItem as OralQuestionNote } from '@inzpro/api-contracts/modules/oral-study/responses'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { RichText } from '@inzpro/ui/components/rich-text'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { DeleteQuestionNoteDialog } from '~platform/features/questionNotes/components/DeleteQuestionNoteDialog'
import { QuestionDetailsNoteDialog } from '~platform/features/questionNotes/components/QuestionDetailsNoteDialog'
import { QuestionNoteExcerpt } from '~platform/features/questionNotes/components/QuestionNoteExcerpt'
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
                to="/ustny/pytanie/$questionId"
                params={{ questionId: question.questionId }}
                className="hover:underline"
              />
            )
          }
        >
          <RichText
            content={question.body.content}
            assets={question.body.assets}
          />
        </ItemTitle>
        <ItemDescription>{question.category.name}</ItemDescription>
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
