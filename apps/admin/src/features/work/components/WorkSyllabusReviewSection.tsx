import { SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'

import { SyllabusReviewContent } from './SyllabusReviewContent'

export const WorkSyllabusReviewSection = () => (
  <SuspenseQueryWrapper
    fallback={null}
    errorFallback={() => null}
  >
    <SyllabusReviewContent />
  </SuspenseQueryWrapper>
)
