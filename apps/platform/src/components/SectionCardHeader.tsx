import { CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import type React from 'react'

type SectionCardHeaderProps = {
  icon?: React.ReactNode
  title: string
}

export const SectionCardHeader: React.FC<SectionCardHeaderProps> = ({ icon, title }) => (
  <CardHeader className="flex items-center gap-2.5">
    {icon && (
      <IconWrapper
        size="sm"
        variant="muted"
      >
        {icon}
      </IconWrapper>
    )}
    <CardTitle className="font-semibold">
      <h2>{title}</h2>
    </CardTitle>
  </CardHeader>
)
