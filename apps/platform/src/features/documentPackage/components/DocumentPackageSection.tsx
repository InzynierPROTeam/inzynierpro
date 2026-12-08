import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'

import { DocumentPackage } from './DocumentPackage'

export const DocumentPackageSection = () => (
  <section className="app-layout-section @container gap-8">
    <div className="flex flex-col gap-3">
      <BackLink fallback={{ to: '/zrodla' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>Ujednolicone akty prawne</SectionHeaderTitle>
          <SectionHeaderDescription>
            Pobierz ujednolicone teksty aktów prawnych ze swojej ścieżki w jednym pliku PDF, gotowym
            do wygodnego wydruku.
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
    </div>
    <DocumentPackage />
  </section>
)
