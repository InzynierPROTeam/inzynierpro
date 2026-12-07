import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
  SectionHeaderDescription,
} from '@inzpro/ui/components/section-header'

import { OralMaterials } from './OralMaterials'

export const OralStudySection = () => (
  <section className="app-layout-section @container gap-8">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h2 />}>Kategorie</SectionHeaderTitle>
        <SectionHeaderDescription>
          Poniżej znajdują się kategorie pytań ustnych dla Twojej specjalności wraz z postępem w
          każdej z nich.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <OralMaterials />
  </section>
)
