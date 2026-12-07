import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'

import { ExamSessionCard } from './ExamSessionCard'
import { ProcessGuideCard } from './ProcessGuideCard'

export const ExamSessionSection = () => (
  <section
    aria-labelledby="exam-session-title"
    className="app-layout-section @container gap-8"
  >
    <div className="flex flex-col gap-3">
      <BackLink fallback={{ to: '/start' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle
            id="exam-session-title"
            render={<h1 />}
          >
            Twoja sesja egzaminacyjna
          </SectionHeaderTitle>
          <SectionHeaderDescription>
            Terminy i miejsce Twoich egzaminów w sesji, do której się przygotowujesz.
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
    </div>
    <ExamSessionCard />
    <ProcessGuideCard />
  </section>
)
