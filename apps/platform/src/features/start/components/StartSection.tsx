import { DailyGoalTile } from './DailyGoalTile'
import { ExamFeedbackTiles } from './ExamFeedbackTiles'
import { ExamSessionTile } from './ExamSessionTile'
import { MobileAppBanner } from './MobileAppBanner'
import { SelectedPathTile } from './SelectedPathTile'

export const StartSection = () => (
  <section className="app-layout-section @container gap-8">
    <h1 className="sr-only">Start</h1>
    <MobileAppBanner />
    <div className="grid grid-cols-12 place-content-stretch gap-6 @max-sm:gap-x-4">
      <ExamFeedbackTiles />
      <SelectedPathTile />
      <DailyGoalTile />
      <ExamSessionTile />
    </div>
  </section>
)
