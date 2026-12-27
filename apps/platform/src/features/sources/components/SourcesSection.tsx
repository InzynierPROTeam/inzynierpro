import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'

import { PathScopeNotice } from './PathScopeNotice'
import { ReferenceDocuments } from './ReferenceDocuments'

export const SourcesSection = () => (
  <section className="app-layout-section @container gap-8">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>Źródła</SectionHeaderTitle>
        <SectionHeaderDescription>
          Akty prawne, normy i inne dokumenty, na których opiera się materiał Twojej ścieżki.
        </SectionHeaderDescription>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button
          variant="outline"
          render={<Link to="/zrodla/pakiet" />}
        >
          Ujednolicone akty prawne
          <ChevronRight
            aria-hidden="true"
            data-icon="inline-end"
          />
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <PathScopeNotice />
    <ReferenceDocuments />
  </section>
)
