import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'

import { ChamberTile } from './ChamberTile'
import { LegalActsPackageTile } from './LegalActsPackageTile'
import { SourcesTile } from './SourcesTile'

export const StartShortcutsSection = () => (
  <section
    aria-labelledby="start-shortcuts-title"
    className="app-layout-section @container gap-8"
  >
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="start-shortcuts-title"
          render={<h2 />}
        >
          Wszystko pod ręką
        </SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <div className="flex flex-col gap-6 @3xl:flex-row">
      <ChamberTile />
      <SourcesTile />
      <LegalActsPackageTile />
    </div>
  </section>
)
