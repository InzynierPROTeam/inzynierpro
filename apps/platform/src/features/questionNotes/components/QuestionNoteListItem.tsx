import type { QuestionNote } from '@inzpro/api-contracts/modules/learning/responses'
import type { QuestionNoteItem } from '@inzpro/api-contracts/modules/written-study/responses'
import { Button } from '@inzpro/ui/components/button'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import { Link } from '@tanstack/react-router'
import { Pencil, Trash2 } from 'lucide-react'
import type React from 'react'
import { QuestionDocumentLabel } from '~platform/components/QuestionDocumentLabel'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useSaveListedQuestionNote } from '../hooks/useSaveListedQuestionNote'
import { DeleteQuestionNoteDialog } from './DeleteQuestionNoteDialog'
import { QuestionDetailsNoteDialog } from './QuestionDetailsNoteDialog'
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
        variant="muted-soft"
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
        <ItemFooter className="bg-background/60 flex-col items-stretch gap-2 rounded-xl p-3">
          <p className="line-clamp-3 text-sm whitespace-pre-line">{question.note.text}</p>
          {question.note.refersToEarlierWording && (
            <p className="text-muted-foreground text-xs">
              Pytanie zmieniło się od ostatniej edycji. Notatka może dotyczyć wcześniejszego
              brzmienia.
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <LastChange note={question.note} />
            {question.isWithdrawn ? (
              <DeleteQuestionNoteDialog
                trigger={
                  <Button
                    variant="ghost"
                    size="xs"
                    className="relative z-10"
                  >
                    <Trash2 data-icon="inline-start" />
                    Usuń<span className="sr-only"> notatkę</span>
                  </Button>
                }
                isDeleting={note.isPending}
                onDelete={() => note.mutateAsync('')}
              />
            ) : (
              <QuestionDetailsNoteDialog
                trigger={
                  <Button
                    variant="ghost"
                    size="xs"
                    className="relative z-10"
                  >
                    <Pencil data-icon="inline-start" />
                    Edytuj<span className="sr-only"> notatkę</span>
                  </Button>
                }
                note={question.note}
                isSaving={note.isPending}
                onSave={note.mutateAsync}
              />
            )}
          </div>
        </ItemFooter>
      </Item>
    </li>
  )
}

type LastChangeProps = { note: QuestionNote }

const LastChange: React.FC<LastChangeProps> = ({ note }) => (
  <p className="text-muted-foreground text-xs">
    Ostatnia zmiana: <time dateTime={note.updatedAt}>{formatDate(note.updatedAt)}</time>
  </p>
)

export const QuestionNoteListItemSkeleton = () => (
  <li aria-hidden>
    <Item variant="muted-soft">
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
      <ItemFooter className="bg-background/60 flex-col items-stretch gap-2 rounded-xl p-3">
        <TextSkeleton
          size="sm"
          lines={2}
          className="max-w-md"
        />
        <div className="flex h-7 items-center justify-between gap-2">
          <TextSkeleton
            size="xs"
            className="w-40"
          />
          <TextSkeleton
            size="xs"
            className="w-16"
          />
        </div>
      </ItemFooter>
    </Item>
  </li>
)
