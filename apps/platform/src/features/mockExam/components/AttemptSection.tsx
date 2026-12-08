import { BackLink } from '~platform/components/BackLink'

import { AttemptActionsMenu } from './AttemptActionsMenu'
import { AttemptHeader } from './AttemptHeader'
import { AttemptQuestionCard } from './AttemptQuestionCard'

export const AttemptSection = () => (
  <section className="app-layout-section @container gap-8">
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <BackLink fallback={{ to: '/pisemny/egzamin' }} />
        <div className="max-lg:-mt-8">
          <AttemptActionsMenu />
        </div>
      </div>
      <AttemptHeader />
    </div>
    <AttemptQuestionCard />
  </section>
)
