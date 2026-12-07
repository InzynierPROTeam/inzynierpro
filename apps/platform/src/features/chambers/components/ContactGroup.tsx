import { ItemGroup } from '@inzpro/ui/components/item'
import type React from 'react'
import { useId } from 'react'

type ContactGroupProps = { title: string; children: React.ReactNode }

export const ContactGroup: React.FC<ContactGroupProps> = ({ title, children }) => {
  const titleId = useId()

  return (
    <div className="flex flex-col gap-2">
      <ContactGroupTitle id={titleId}>{title}</ContactGroupTitle>
      <ItemGroup
        render={<ul />}
        aria-labelledby={titleId}
      >
        {children}
      </ItemGroup>
    </div>
  )
}

export const ContactGroupTitle: React.FC<React.ComponentProps<'p'>> = props => (
  <p
    className="text-muted-foreground text-xs font-semibold tracking-wide uppercase"
    {...props}
  />
)
