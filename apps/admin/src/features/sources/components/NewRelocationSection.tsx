import { Skeleton } from '@inzpro/ui/components/skeleton'
import { m } from '~admin/paraglide/messages.js'

import { DraftStructureSection } from './DraftStructureSection'
import { RelocationForm } from './RelocationForm'

export const NewRelocationSection = () => (
  <DraftStructureSection
    fallback={<RelocationSkeleton />}
    title={m['sources.recordMove']()}
  >
    <RelocationForm />
  </DraftStructureSection>
)

const RelocationSkeleton = () => (
  <div className="flex w-full max-w-2xl flex-col gap-4">
    <Skeleton className="h-4 w-2/3" />
    <Skeleton className="h-14.5 w-full" />
    <Skeleton className="h-14.5 w-full" />
    <Skeleton className="h-14.5 w-full" />
    <Skeleton className="h-9 w-32" />
  </div>
)
