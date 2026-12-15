import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
  SectionHeaderActions,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { documentRouteApi } from '../utils'
import { EditionsTable } from './EditionsTable'

export const EditionsSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle>{m['sources.editions']()}</SectionHeaderTitle>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button
          render={
            <Link
              to="/sources/$documentId/editions/add"
              params={documentRouteApi.useParams()}
            />
          }
        >
          <Plus />
          {m['sources.addEdition']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <EditionsTable />
  </section>
)
