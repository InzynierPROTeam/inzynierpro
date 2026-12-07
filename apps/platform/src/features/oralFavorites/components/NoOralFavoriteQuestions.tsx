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

import { noOralFavoritesMessage } from '../utils'

type NoOralFavoriteQuestionsProps = { isCategory: boolean }

export const NoOralFavoriteQuestions: React.FC<NoOralFavoriteQuestionsProps> = ({ isCategory }) => (
  <li>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <Star />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Brak ulubionych pytań ustnych</EmptyTitle>
        <EmptyDescription>
          {isCategory ? 'W tej kategorii nie masz ulubionych pytań.' : noOralFavoritesMessage}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  </li>
)
