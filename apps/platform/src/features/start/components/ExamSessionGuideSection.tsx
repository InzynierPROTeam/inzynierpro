import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'
import { ProcessGuide } from '~platform/features/processGuide/components/ProcessGuide'

export const ExamSessionGuideSection = () => (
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
            Etapy uzyskania uprawnień budowlanych i terminy dla Twojej sesji egzaminacyjnej.
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
    </div>
    <ProcessGuide />
  </section>
)
