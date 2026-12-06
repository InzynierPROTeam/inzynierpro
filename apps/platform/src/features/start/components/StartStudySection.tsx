import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link, type RegisteredRouter, type ValidateLinkOptions } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import type React from 'react'

type StartStudySectionProps = {
  id: string
  title: string
  description: string
  actionLabel: string
  children: React.ReactNode
} & Pick<ValidateLinkOptions<RegisteredRouter>, 'to'>

export const StartStudySection: React.FC<StartStudySectionProps> = ({
  id,
  title,
  description,
  actionLabel,
  children,
  to,
}) => (
  <section
    aria-labelledby={id}
    className="app-layout-section @container gap-8"
  >
    <SectionHeader
      size="sm"
      className="items-center"
    >
      <SectionHeaderContent>
        <SectionHeaderTitle
          id={id}
          render={<h2 />}
        >
          {title}
        </SectionHeaderTitle>
        <SectionHeaderDescription>{description}</SectionHeaderDescription>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button
          variant="outline"
          nativeButton={false}
          className="group/action"
          render={<Link to={to} />}
        >
          {actionLabel}
          <ChevronRight
            data-icon="inline-end"
            className="transition-transform group-hover/action:translate-x-0.5"
          />
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <div className="grid grid-cols-3 gap-6 @max-3xl:grid-cols-1 @max-sm:gap-x-4">{children}</div>
  </section>
)
