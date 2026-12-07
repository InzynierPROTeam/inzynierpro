import type { GetOralMaterialsRes } from '@inzpro/api-client/modules/oral-study'
import { ratioToPercent } from '@inzpro/domain/common/percent'
import { calculateCompletionRatio } from '@inzpro/domain/common/progress'
import { Item, ItemContent, ItemTitle } from '@inzpro/ui/components/item'
import { Progress, ProgressSkeleton } from '@inzpro/ui/components/progress'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import type React from 'react'

type OralCategoryItemProps = { category: GetOralMaterialsRes['data'][number] }

export const OralCategoryItem: React.FC<OralCategoryItemProps> = ({ category }) => (
  <li>
    <Item
      variant="background-soft"
      render={
        <Link
          to="/ustny/kategoria/$id"
          params={{ id: category.id }}
        />
      }
    >
      <ItemContent className="gap-1">
        <ItemTitle>
          <h2>{category.name}</h2>
        </ItemTitle>
        <div className="mt-1 flex items-center gap-3">
          <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
            <span className="sr-only">Ukończone: </span>
            {category.completedQuestionCount} / {category.availableQuestionCount}
            <span className="sr-only"> pytań</span>
          </span>
          <Progress
            variant="primary"
            size="xs"
            className="min-w-0 flex-1"
            aria-label={`Postęp nauki: ${category.name}`}
            value={ratioToPercent(
              calculateCompletionRatio(
                category.completedQuestionCount,
                category.availableQuestionCount,
              ),
            )}
          />
          <span className="text-muted-foreground flex shrink-0 items-center gap-1 text-xs">
            <span className="@max-sm:hidden">Zobacz szczegóły</span>
            <ChevronRight
              aria-hidden="true"
              className="size-4 transition-transform group-hover/item:translate-x-0.5"
            />
          </span>
        </div>
      </ItemContent>
    </Item>
  </li>
)

export const OralCategoryItemSkeleton = () => (
  <li aria-hidden>
    <Item variant="background-soft">
      <ItemContent className="gap-1">
        <TextSkeleton
          size="sm"
          leading="snug"
          className="max-w-lg"
        />
        <div className="mt-1 flex items-center gap-3">
          <TextSkeleton
            size="xs"
            className="w-10 shrink-0"
          />
          <ProgressSkeleton
            size="xs"
            className="min-w-0 flex-1"
          />
          <span className="text-muted-foreground flex shrink-0 items-center gap-1 text-xs">
            <TextSkeleton
              size="xs"
              className="w-28 @max-sm:hidden"
            />
            <ChevronRight className="size-4 animate-pulse" />
          </span>
        </div>
      </ItemContent>
    </Item>
  </li>
)
