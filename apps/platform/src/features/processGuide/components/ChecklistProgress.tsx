import type { ChecklistEntry } from '@inzpro/api-contracts/modules/qualification-process/responses'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'

type ChecklistProgressProps = { entries: ReadonlyArray<ChecklistEntry> }

export const ChecklistProgress = ({ entries }: ChecklistProgressProps) => (
  <p className="text-muted-foreground text-sm">
    Zrobione: {entries.filter(entry => entry.tickedAt !== null).length} z {entries.length}
  </p>
)

export const ChecklistProgressSkeleton = () => (
  <TextSkeleton
    size="sm"
    className="w-28"
  />
)
