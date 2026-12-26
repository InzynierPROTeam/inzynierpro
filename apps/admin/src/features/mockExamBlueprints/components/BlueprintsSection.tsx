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

import { BlueprintList } from './BlueprintList'
import { ManagedBlueprints } from './ManagedBlueprints'

export const BlueprintsSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['mockExamBlueprints.title']()}</SectionHeaderTitle>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button render={<Link to="/mock-exam-blueprints/add" />}>
          <Plus />
          {m['mockExamBlueprints.add']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <ManagedBlueprints>{data => <BlueprintList data={data} />}</ManagedBlueprints>
  </section>
)
