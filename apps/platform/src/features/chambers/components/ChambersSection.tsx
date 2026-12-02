import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
  SectionHeaderDescription,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'

import { ChamberContacts } from './ChamberContacts'

export const ChambersSection = () => (
  <section className="app-layout-section gap-12">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>Moja izba</SectionHeaderTitle>
        <SectionHeaderDescription>
          Dane kontaktowe izby okręgowej i krajowej dla Twojej ścieżki nauki.
        </SectionHeaderDescription>
        <Link
          to="/przewodnik"
          className="text-primary w-fit font-medium underline underline-offset-4"
        >
          Etapy i terminy uzyskania uprawnień
        </Link>
      </SectionHeaderContent>
    </SectionHeader>
    <ChamberContacts />
  </section>
)
