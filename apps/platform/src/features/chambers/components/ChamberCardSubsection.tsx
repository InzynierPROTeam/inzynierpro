import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import type React from 'react'

type ChamberCardSubsectionProps = { title: React.ReactNode; children: React.ReactNode }

export const ChamberCardSubsection: React.FC<ChamberCardSubsectionProps> = ({
  title,
  children,
}) => (
  <div className="flex flex-col gap-4">
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h3 />}>{title}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    {children}
  </div>
)
