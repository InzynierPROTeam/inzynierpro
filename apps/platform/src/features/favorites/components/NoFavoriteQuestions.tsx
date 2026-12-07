import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Star } from 'lucide-react'
import type React from 'react'

import { noFavoritesMessage } from '../utils'

type NoFavoriteQuestionsProps = { isCategory: boolean }

export const NoFavoriteQuestions: React.FC<NoFavoriteQuestionsProps> = ({ isCategory }) => (
  <li>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <Star />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Brak ulubionych pytań</EmptyTitle>
        <EmptyDescription>
          {isCategory ? 'W tej kategorii nie masz ulubionych pytań.' : noFavoritesMessage}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  </li>
)
