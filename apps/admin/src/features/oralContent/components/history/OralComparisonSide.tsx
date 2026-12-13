import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'

import { OralRevisionSkeleton } from '../OralRevisionContent'
import { ComparedOralRevision } from './ComparedOralRevision'
import { OralHistoryEmpty } from './OralHistoryEmpty'

type OralComparisonSideProps = {
  title: string
  revisionId: OralRevisionId | undefined
}

export const OralComparisonSide: React.FC<OralComparisonSideProps> = ({ title, revisionId }) => (
  <section className="flex min-w-0 flex-col gap-3">
    <h3 className="font-medium">{title}</h3>
    {revisionId ? (
      <SuspenseQueryWrapper fallback={<OralRevisionSkeleton />}>
        <ComparedOralRevision revisionId={revisionId} />
      </SuspenseQueryWrapper>
    ) : (
      <OralHistoryEmpty />
    )}
  </section>
)
