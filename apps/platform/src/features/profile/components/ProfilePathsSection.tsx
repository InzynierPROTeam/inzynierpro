import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
  SectionHeaderActions,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { BackLink } from '~platform/components/BackLink'

import { Paths } from './Paths'

export const ProfilePathsSection = () => (
  <section className="app-layout-section gap-8">
    <div className="flex flex-col gap-3">
      <BackLink fallback={{ to: '/profil' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>Twoje ścieżki nauki</SectionHeaderTitle>
        </SectionHeaderContent>
        <SectionHeaderActions>
          <Button
            variant="ghost"
            nativeButton={false}
            render={<Link to="/pierwsze-kroki" />}
          >
            <Plus />
            Dodaj ścieżkę
          </Button>
        </SectionHeaderActions>
      </SectionHeader>
    </div>
    <Paths />
  </section>
)
