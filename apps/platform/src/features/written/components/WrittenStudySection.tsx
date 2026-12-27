import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
  SectionHeaderDescription,
} from '@inzpro/ui/components/section-header'
import { PathScopeNotice } from '~platform/features/sources/components/PathScopeNotice'

import { Documents } from './Documents'

export const WrittenStudySection = () => (
  <section className="app-layout-section @container gap-8">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h2 />}>Kategorie</SectionHeaderTitle>
        <SectionHeaderDescription>
          Poniżej znajdują się dokumenty dla Twojej specjalności wraz z postępem w każdym z nich.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <PathScopeNotice />
    <Documents />
  </section>
)
