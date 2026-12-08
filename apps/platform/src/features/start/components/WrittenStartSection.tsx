import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { hasExamAccess } from '@inzpro/utils/exam-access'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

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
      <WrittenLearningTile />
      <ReviewTile />
    </StartStudySection>
  ) : null
}
