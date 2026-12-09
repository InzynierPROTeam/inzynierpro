import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import { Badge } from '@inzpro/ui/components/badge'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { getExamAccessLabel } from '@inzpro/utils/exam-access'
import { joinWithDivider } from '@inzpro/utils/string'
import type React from 'react'

import { PathActions } from './PathActions'

type PathProps = {
  path: UserQualificationPath
  isSelected: boolean
}

export const Path: React.FC<PathProps> = ({ path, isSelected }) => (
  <Item
    role="listitem"
    variant={path.archived ? 'muted-soft' : 'background-soft'}
  >
    <ItemContent>
      {(isSelected || path.archived) && (
        <div className="-mb-1 flex items-center gap-2">
          {isSelected && (
            <Badge
              variant="outline-primary"
              size="sm"
            >
              Wybrana
            </Badge>
          )}
          {path.archived && (
            <Badge
              variant="outline-destructive"
              size="sm"
            >
              Nieaktywna
            </Badge>
          )}
        </div>
      )}
      <ItemTitle className="line-clamp-none">{path.specialization.name}</ItemTitle>
      <ItemDescription className="line-clamp-none text-xs">
        {joinWithDivider([
          path.qualificationKind.name,
          path.qualificationScope.name,
          getExamAccessLabel(path.accessScope),
        ])}
      </ItemDescription>
      <ItemDescription className="line-clamp-none text-xs">
        Izba okręgowa: {path.districtChamber?.name ?? 'nie wybrano'}
      </ItemDescription>
    </ItemContent>
    <ItemActions>
      <PathActions
        path={path}
        isSelected={isSelected}
      />
    </ItemActions>
  </Item>
)

export const PathSkeleton = () => (
  <Item
    role="listitem"
    aria-hidden
    variant="background-soft"
  >
    <ItemContent>
      <TextSkeleton
        size="sm"
        className="w-48"
      />
      <TextSkeleton
        size="xs"
        className="w-64 max-w-full"
      />
      <TextSkeleton
        size="xs"
        className="w-40"
      />
    </ItemContent>
  </Item>
)
