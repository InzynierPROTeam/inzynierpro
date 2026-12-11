import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { hasExamAccess } from '@inzpro/utils/exam-access'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { OralLearningTile } from './OralLearningTile'
import { OralReviewTile } from './OralReviewTile'
import { StartStudySection } from './StartStudySection'

export const OralStartSection = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  return hasExamAccess(selectedPath.accessScope, oralExamAccess) ? (
    <StartStudySection
      id="start-oral-title"
      title="Egzamin ustny"
      description="Wróć do pytań ustnych i powtórz kategorie, które sprawiają Ci trudność"
      actionLabel="Panel ustny"
      to="/ustny"
    >
      <div className="flex flex-col gap-6 @3xl:flex-row">
        <OralLearningTile />
        <OralReviewTile />
      </div>
    </StartStudySection>
  ) : null
}
