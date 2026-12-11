import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { hasExamAccess } from '@inzpro/utils/exam-access'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { MockExamTile } from './MockExamTile'
import { ReviewTile } from './ReviewTile'
import { StartStudySection } from './StartStudySection'
import { WrittenLearningTile } from './WrittenLearningTile'

export const WrittenStartSection = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  return hasExamAccess(selectedPath.accessScope, writtenExamAccess) ? (
    <StartStudySection
      id="start-written-title"
      title="Egzamin pisemny"
      description="Wróć do pytań z testu i powtórz materiał z poprzednich sesji"
      actionLabel="Panel pisemny"
      to="/pisemny"
    >
      <div className="grid gap-6 @2xl:grid-cols-2 lg:@2xl:grid-cols-[2fr_1fr_1fr] @2xl:[&>:first-child]:col-span-2 lg:@2xl:[&>:first-child]:col-span-1">
        <WrittenLearningTile />
        <MockExamTile />
        <ReviewTile />
      </div>
    </StartStudySection>
  ) : null
}
