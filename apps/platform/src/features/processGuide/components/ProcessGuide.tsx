import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { DistrictChamberBanner } from './DistrictChamberBanner'
import { ProcessGuideTimelineTile } from './ProcessGuideTimelineTile'
import { QualificationChecklistTile } from './QualificationChecklistTile'

export const ProcessGuide = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <div className="flex flex-col gap-6">
      {selectedPath.districtChamber === null && <DistrictChamberBanner />}
      <div className="flex flex-col gap-6 @3xl:flex-row">
        <ProcessGuideTimelineTile />
        <QualificationChecklistTile />
      </div>
    </div>
  )
}
