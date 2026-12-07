import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { NotebookPen } from 'lucide-react'
import type React from 'react'

type NoQuestionNotesProps = { isCategory: boolean }

export const NoQuestionNotes: React.FC<NoQuestionNotesProps> = ({ isCategory }) => (
  <li>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <NotebookPen />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Brak notatek</EmptyTitle>
        <EmptyDescription>
          {isCategory
            ? 'W tej kategorii nie masz notatek.'
            : 'Nie masz jeszcze notatek. Dodaj notatkę do pytania podczas nauki, aby do niej wrócić.'}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  </li>
)
