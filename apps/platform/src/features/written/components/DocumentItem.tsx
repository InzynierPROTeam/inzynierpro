import type { GetDocumentsRes } from '@inzpro/api-client/modules/written-study'
import { ratioToPercent } from '@inzpro/domain/common/percent'
import { calculateCompletionRatio } from '@inzpro/domain/common/progress'
import { Item, ItemContent, ItemDescription, ItemTitle } from '@inzpro/ui/components/item'
import { Progress, ProgressSkeleton } from '@inzpro/ui/components/progress'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import type React from 'react'

type DocumentItemProps = { document: GetDocumentsRes['data'][number] }

export const DocumentItem: React.FC<DocumentItemProps> = ({ document }) => (
  <li>
    <Item
      variant="background-soft"
      render={
        <Link
          to="/pisemny/kategoria/$id"
          params={{ id: document.id }}
        />
      }
    >
      <ItemContent className="gap-1">
        <ItemTitle>
          <h2>{document.abbreviation}</h2>
        </ItemTitle>
        <ItemDescription className="line-clamp-1 text-xs">{document.title}</ItemDescription>
        <div className="mt-1 flex items-center gap-3">
          <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
            <span className="sr-only">Ukończone: </span>
            {document.completedQuestionCount} / {document.availableQuestionCount}
            <span className="sr-only"> pytań</span>
          </span>
          <Progress
            variant="primary"
            size="xs"
            className="min-w-0 flex-1"
            aria-label={`Postęp nauki: ${document.title}`}
            value={ratioToPercent(
              calculateCompletionRatio(
                document.completedQuestionCount,
                document.availableQuestionCount,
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

export const DocumentItemSkeleton = () => (
  <li aria-hidden>
    <Item variant="background-soft">
      <ItemContent className="gap-1">
        <TextSkeleton
          size="sm"
          leading="snug"
          className="w-24"
        />
        <TextSkeleton
          size="sm"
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
