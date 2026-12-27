import { Button } from '@inzpro/ui/components/button'
import { formatDate } from '@inzpro/utils/date'
import { useState } from 'react'
import { PublicationBadge } from '~admin/features/chambers/components/PublicationBadge'
import { m } from '~admin/paraglide/messages.js'

type ContactCardProps = {
  title: string
  summary: string
  published: boolean
  checkedAt: string
  actions: React.ReactNode
  children: React.ReactNode
}

export const ContactCard = ({
  title,
  summary,
  published,
  checkedAt,
  actions,
  children,
}: ContactCardProps) => {
  const [editing, setEditing] = useState(false)

  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-medium wrap-anywhere">{title}</h3>
          <p className="text-muted-foreground text-sm wrap-anywhere">{summary}</p>
          <p className="text-muted-foreground text-sm">
            {m['contacts.checkedAt']({ date: formatDate(checkedAt) })}
          </p>
        </div>
        <PublicationBadge published={published} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          aria-expanded={editing}
          onClick={() => setEditing(open => !open)}
        >
          {editing ? m['contacts.close']() : m['contacts.edit']()}
        </Button>
        {actions}
      </div>
      {editing && children}
    </li>
  )
}
