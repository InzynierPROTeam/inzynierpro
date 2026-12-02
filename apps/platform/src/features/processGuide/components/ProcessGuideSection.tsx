import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'

import { ProcessGuide } from './ProcessGuide'

export const ProcessGuideSection = () => (
  <section className="app-layout-section gap-12">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>Przewodnik po uprawnieniach</SectionHeaderTitle>
        <SectionHeaderDescription>
          Etapy uzyskania uprawnień budowlanych i terminy dla Twojej sesji egzaminacyjnej.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <ProcessGuide />
  </section>
)
