import type { ChecklistEntry } from '@inzpro/api-contracts/modules/qualification-process/responses'
import type { UserQualificationChecklistId } from '@inzpro/domain/modules/qualification-process/checklist'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import { useId } from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useTickChecklistItemMutation } from '../hooks/useTickChecklistItemMutation'
import { useUntickChecklistItemMutation } from '../hooks/useUntickChecklistItemMutation'

type ChecklistItemRowProps = {
  checklistId: UserQualificationChecklistId
  entry: ChecklistEntry
}

export const ChecklistItemRow = ({ checklistId, entry }: ChecklistItemRowProps) => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()
  const tick = useTickChecklistItemMutation(session.user.id)
  const untick = useUntickChecklistItemMutation(session.user.id)
  const labelId = useId()
  const isPending = tick.isPending || untick.isPending

  const changeMark = (checked: boolean) => {
    const req = {
      params: { qualificationPathId: selectedPath.id, checklistId, itemId: entry.id },
    }

    return checked ? tick.mutate(req) : untick.mutate(req)
  }

  return (
    <li className="flex items-start gap-3">
      <Checkbox
        className="mt-0.5"
        aria-labelledby={labelId}
        checked={entry.tickedAt !== null}
        disabled={isPending}
        onCheckedChange={changeMark}
      />
      <div className="flex flex-col gap-0.5">
        <span
          id={labelId}
          className="text-sm"
        >
          {entry.text}
        </span>
        {entry.tickedAt !== null && (
          <span className="text-muted-foreground text-xs">
            Zaznaczono <time dateTime={entry.tickedAt}>{formatDate(entry.tickedAt)}</time>
          </span>
        )}
      </div>
    </li>
  )
}

export const ChecklistItemRowSkeleton = () => (
  <li
    aria-hidden
    className="flex items-start gap-3"
  >
    <Skeleton className="mt-0.5 size-4 shrink-0 rounded" />
    <TextSkeleton
      size="sm"
      className="max-w-60"
    />
  </li>
)
