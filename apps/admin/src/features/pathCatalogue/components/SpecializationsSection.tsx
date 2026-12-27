import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { SpecializationsTable } from './SpecializationsTable'

export const SpecializationsSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>
          {m['pathCatalogue.specializations']()}
        </SectionHeaderTitle>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button render={<Link to="/specializations/add" />}>
          <Plus />
          {m['pathCatalogue.addSpecialization']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <SpecializationsTable />
  </section>
)
