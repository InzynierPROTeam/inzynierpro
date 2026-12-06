import { DailyGoalTile } from './DailyGoalTile'
import { ExamFeedbackPrompt } from './ExamFeedbackPrompt'
import { ExamSessionTile } from './ExamSessionTile'
import { MobileAppBanner } from './MobileAppBanner'
import { SelectedPathTile } from './SelectedPathTile'

export const StartSection = () => (
  <section className="app-layout-section @container gap-8">
    <MobileAppBanner />
    <ExamFeedbackPrompt />
    <div className="grid grid-cols-12 place-content-stretch gap-6 @max-sm:gap-x-4">
      <SelectedPathTile />
      <DailyGoalTile />
      <ExamSessionTile />
    </div>
  </section>
)
